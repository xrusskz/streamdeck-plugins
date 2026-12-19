// PresentMonAgent — мост между PresentMon (требует прав администратора)
// и плагином Stream Deck (работает без прав).
//
// Агент запускает PresentMon с потоковым CSV-выводом, агрегирует кадры
// по процессам и раз в интервал пишет маленький JSON со списком процессов
// и их FPS. Плагин читает этот JSON.
//
// Сборка (C# 4.8 / csc):
//   csc /target:exe /out:PresentMonAgent.exe /platform:anycpu PresentMonAgent.cs
//
// Запуск:
//   PresentMonAgent.exe --presentmon "C:\path\PresentMon-x64.exe" --out "C:\path\fps.json" [--interval 1000]
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;

public static class PresentMonAgent
{
    [DllImport("user32.dll")]
    private static extern IntPtr GetForegroundWindow();

    [DllImport("user32.dll")]
    private static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint processId);

    private static int GetForegroundPid()
    {
        try
        {
            IntPtr h = GetForegroundWindow();
            if (h == IntPtr.Zero)
            {
                return 0;
            }
            uint pid;
            GetWindowThreadProcessId(h, out pid);
            return (int)pid;
        }
        catch
        {
            return 0;
        }
    }

    private sealed class AppStat
    {
        public string Name;
        public int Frames;
        public double LastMsBetween = 0;
    }

    private static readonly object Sync = new object();
    private static readonly Dictionary<int, AppStat> Stats = new Dictionary<int, AppStat>();

    private static int _colApp = -1;
    private static int _colPid = -1;
    private static int _colMsBetween = -1;

    private static volatile Process _presentMon;
    private static Timer _timer; // статическое поле: иначе таймер соберёт GC
    private static string _outPath;
    private static string _logPath;
    private static int _intervalMs = 1000;

    /// <summary>Пишет строку в лог (если он задан) — для диагностики фоновой работы.</summary>
    private static void Log(string message)
    {
        try
        {
            if (!string.IsNullOrEmpty(_logPath))
            {
                File.AppendAllText(_logPath,
                    DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss", CultureInfo.InvariantCulture) + "  " + message + Environment.NewLine,
                    new UTF8Encoding(false));
            }
        }
        catch
        {
            // логирование не должно ронять агент
        }
    }

    public static int Main(string[] args)
    {
        string presentMonPath = null;
        _outPath = null;

        for (int i = 0; i < args.Length; i++)
        {
            switch (args[i])
            {
                case "--presentmon":
                    presentMonPath = args[++i];
                    break;
                case "--out":
                    _outPath = args[++i];
                    break;
                case "--interval":
                    _intervalMs = int.Parse(args[++i], CultureInfo.InvariantCulture);
                    break;
                case "--log":
                    _logPath = args[++i];
                    break;
            }
        }

        if (presentMonPath == null || _outPath == null)
        {
            Console.Error.WriteLine("usage: PresentMonAgent --presentmon <exe> --out <json> [--interval ms] [--log file]");
            return 2;
        }

        if (!File.Exists(presentMonPath))
        {
            Log("PresentMon not found: " + presentMonPath);
            Console.Error.WriteLine("PresentMon not found: " + presentMonPath);
            return 3;
        }

        Log("agent started, presentmon=" + presentMonPath + ", out=" + _outPath);

        _intervalMs = Math.Max(200, Math.Min(10000, _intervalMs));

        _timer = new Timer(OnTick, null, _intervalMs, _intervalMs);

        while (true)
        {
            try
            {
                RunPresentMon(presentMonPath);
            }
            catch (Exception ex)
            {
                Log("PresentMon run failed: " + ex.Message);
                Console.Error.WriteLine("PresentMon run failed: " + ex.Message);
            }

            // PresentMon завершился (конфликт ETW, ошибка) — перезапуск через 2 с
            Log("PresentMon exited, restarting in 2 s");
            Thread.Sleep(2000);
        }
    }

    private static void RunPresentMon(string exePath)
    {
        var psi = new ProcessStartInfo(exePath,
            "--output_stdout --stop_existing_session --no_console_stats")
        {
            UseShellExecute = false,
            CreateNoWindow = true,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            StandardOutputEncoding = Encoding.UTF8,
        };

        Process p = new Process();
        p.StartInfo = psi;
        p.OutputDataReceived += OnLine;
        p.ErrorDataReceived += OnError;
        p.Start();
        _presentMon = p;

        p.BeginOutputReadLine();
        p.BeginErrorReadLine();
        p.WaitForExit();

        _presentMon = null;
    }

    private static void OnError(object sender, DataReceivedEventArgs e)
    {
        if (!string.IsNullOrEmpty(e.Data))
        {
            Console.Error.WriteLine(e.Data);
        }
    }

    /// <summary>Разбор одной строки CSV-потока PresentMon.</summary>
    private static void OnLine(object sender, DataReceivedEventArgs e)
    {
        string line = e.Data;
        if (string.IsNullOrEmpty(line))
        {
            return;
        }

        string[] cells = line.Split(',');
        if (cells.Length < 4)
        {
            return;
        }

        // Заголовок определяем один раз
        if (_colPid < 0)
        {
            int appIdx = Array.IndexOf(cells, "Application");
            int pidIdx = Array.IndexOf(cells, "ProcessID");
            int msIdx = Array.IndexOf(cells, "MsBetweenPresents");
            if (appIdx >= 0 && pidIdx >= 0)
            {
                _colApp = appIdx;
                _colPid = pidIdx;
                _colMsBetween = msIdx;
            }
            return; // строка заголовка — не данные
        }

        if (cells.Length <= _colPid)
        {
            return;
        }

        int pid;
        if (!int.TryParse(cells[_colPid], NumberStyles.Integer, CultureInfo.InvariantCulture, out pid) || pid <= 0)
        {
            return;
        }

        string app = _colApp >= 0 && cells.Length > _colApp ? cells[_colApp] : "";

        double ms = 0;
        if (_colMsBetween >= 0 && cells.Length > _colMsBetween)
        {
            double.TryParse(cells[_colMsBetween], NumberStyles.Float, CultureInfo.InvariantCulture, out ms);
        }

        lock (Sync)
        {
            AppStat stat;
            if (!Stats.TryGetValue(pid, out stat))
            {
                stat = new AppStat();
                stat.Name = app;
                Stats[pid] = stat;
            }
            stat.Frames++;
            if (ms > 0)
            {
                stat.LastMsBetween = ms;
            }
            if (stat.Name.Length == 0 && app.Length > 0)
            {
                stat.Name = app;
            }
        }
    }

    /// <summary>Раз в интервал: считаем FPS и пишем JSON.</summary>
    private static void OnTick(object state)
    {
        try
        {
            var list = new List<KeyValuePair<int, AppStat>>();
            double seconds = _intervalMs / 1000.0;

            lock (Sync)
            {
                foreach (var kv in Stats)
                {
                    list.Add(kv);
                }
            }

            var json = new StringBuilder();
            json.Append('{');
            json.Append("\"foregroundPid\":").Append(GetForegroundPid()).Append(',');
            json.Append("\"apps\":[");

            // Сортируем по количеству кадров — самые активные первыми
            list.Sort(delegate(KeyValuePair<int, AppStat> a, KeyValuePair<int, AppStat> b)
            {
                return b.Value.Frames.CompareTo(a.Value.Frames);
            });

            int written = 0;
            for (int i = 0; i < list.Count && written < 12; i++)
            {
                int pid = list[i].Key;
                AppStat stat = list[i].Value;
                if (stat.Frames <= 0)
                {
                    continue;
                }

                double fps = stat.Frames / seconds;
                // Уточнение по мгновенному frame time, если он есть
                if (stat.LastMsBetween > 0)
                {
                    double inst = 1000.0 / stat.LastMsBetween;
                    if (inst > 0 && inst < 10000)
                    {
                        fps = inst;
                    }
                }

                if (written > 0)
                {
                    json.Append(',');
                }
                json.Append('{');
                json.Append("\"app\":\"").Append(Escape(stat.Name)).Append("\",");
                json.Append("\"pid\":").Append(pid).Append(',');
                json.Append("\"fps\":").Append(fps.ToString("F2", CultureInfo.InvariantCulture));
                json.Append('}');
                written++;
            }

            json.Append(']');
            json.Append("}\n");

            WriteAtomic(_outPath, json.ToString());

            lock (Sync)
            {
                Stats.Clear();
            }
        }
        catch (Exception ex)
        {
            Log("tick failed: " + ex.Message);
            Console.Error.WriteLine("tick failed: " + ex.Message);
        }
    }

    private static string Escape(string s)
    {
        if (string.IsNullOrEmpty(s))
        {
            return "";
        }
        return s.Replace("\\", "\\\\").Replace("\"", "\\\"");
    }

    /// <summary>
    /// Атомарная запись: сначала пишем временный файл, затем подменяем целевой.
    /// File.Replace на одном томе — атомарная операция: читатель видит либо старый,
    /// либо новый файл целиком, но никогда не недописанный.
    /// </summary>
    private static void WriteAtomic(string path, string content)
    {
        string tmp = path + ".tmp";
        File.WriteAllText(tmp, content, new UTF8Encoding(false));

        try
        {
            if (File.Exists(path))
            {
                File.Replace(tmp, path, null);
            }
            else
            {
                File.Move(tmp, path);
            }
        }
        catch (IOException)
        {
            // Файл занят читателем (редкий случай) — оставляем tmp, следующий тик перезапишет.
            // Читатель при этом видит прежний целый файл.
        }
        catch (UnauthorizedAccessException)
        {
            // Аналогично: не роняем агент
        }
    }
}
