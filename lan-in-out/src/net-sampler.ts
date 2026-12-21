import { spawn, type ChildProcessByStdio } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import type { Readable } from "node:stream";
import readline from "node:readline";
import streamDeck from "@elgato/streamdeck";
import {
  computeRates,
  parseTrafficSample,
  selectStream,
  type TrafficReading,
  type TrafficSample,
} from "./traffic.ts";

/**
 * Фоновый сборщик статистики сетевых адаптеров.
 *
 * Запускает powershell.exe со скриптом bin/netstats.ps1, который каждые 500 мс
 * печатает JSON-строку с байтовыми счётчиками всех адаптеров. Плагин хранит
 * последние снимки, считает по ним скорости (байт/с) и выбирает LAN или Wi-Fi.
 * При аварийном завершении PowerShell процесс перезапускается с паузой.
 */

const SAMPLE_INTERVAL_MS = 500;
/** Насколько свежим должен быть последний снимок, чтобы показывать данные. */
const STALE_MS = 8000;
/** Сколько секунд истории хранить (нужно для окна расчёта скорости). */
const HISTORY_MS = 6000;
const RATE_WINDOW_MS = 1000;
const RESTART_MIN_MS = 1000;
const RESTART_MAX_MS = 10000;

type SamplerProcess = ChildProcessByStdio<null, Readable, Readable>;

export class NetSampler {
  private child: SamplerProcess | null = null;
  private reader: readline.Interface | null = null;
  private restartTimer: ReturnType<typeof setTimeout> | null = null;
  private samples: TrafficSample[] = [];
  private wanted = false;
  private restartDelay = RESTART_MIN_MS;
  private lastErrorLogAt = 0;
  private readonly scriptPath: string;

  constructor(scriptPath = path.join(__dirname, "netstats.ps1")) {
    this.scriptPath = scriptPath;
  }

  /** Запускает сборщик, если он ещё не запущен. */
  ensureStarted(): void {
    this.wanted = true;
    if (this.child || this.restartTimer) {
      return;
    }
    this.spawnProcess();
  }

  /** Останавливает сборщик (клавиш нет или плагин завершается). */
  stop(): void {
    this.wanted = false;
    if (this.restartTimer) {
      clearTimeout(this.restartTimer);
      this.restartTimer = null;
    }
    this.killChild();
    this.samples = [];
  }

  /**
   * Текущее показание для клавиши: режим (lan / wifi) и скорости.
   * null — данных ещё нет или они устарели.
   */
  getReading(thresholdKbps: number): TrafficReading | null {
    if (this.samples.length === 0) {
      return null;
    }
    const latest = this.samples[this.samples.length - 1];
    if (Date.now() - latest.t > STALE_MS) {
      return null;
    }
    const rates = computeRates(this.samples, RATE_WINDOW_MS);
    if (!rates) {
      return null;
    }
    return selectStream(rates, thresholdKbps);
  }

  private spawnProcess(): void {
    if (!existsSync(this.scriptPath)) {
      this.warnLimited(`Statistics script not found: ${this.scriptPath}`);
      this.scheduleRestart();
      return;
    }

    const exe = findPowerShell();
    const args = [
      "-NoProfile",
      "-NonInteractive",
      "-ExecutionPolicy",
      "Bypass",
      "-File",
      this.scriptPath,
      "-IntervalMs",
      String(SAMPLE_INTERVAL_MS),
      "-ParentPid",
      String(process.pid),
    ];

    let child: SamplerProcess;
    try {
      child = spawn(exe, args, { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
    } catch (error) {
      this.warnLimited(`Failed to start PowerShell: ${String(error)}`);
      this.scheduleRestart();
      return;
    }

    this.child = child;
    streamDeck.logger.debug(`netstats started (pid ${child.pid ?? "?"}): ${exe}`);

    const reader = readline.createInterface({ input: child.stdout });
    this.reader = reader;
    reader.on("line", (line) => this.handleLine(line));

    child.stderr.on("data", (chunk: Buffer | string) => {
      const text = String(chunk).trim();
      if (text) {
        streamDeck.logger.debug(`netstats stderr: ${text.slice(0, 300)}`);
      }
    });

    child.on("error", (error) => {
      this.warnLimited(`Statistics process error: ${String(error)}`);
      this.handleTermination(child);
    });

    child.on("close", (code) => {
      if (this.child === child) {
        streamDeck.logger.debug(`netstats exited (code ${code ?? "?"})`);
      }
      this.handleTermination(child);
    });
  }

  private handleTermination(child: SamplerProcess): void {
    if (this.child !== child) {
      return; // уже обработан (error + close)
    }
    this.killChild();
    this.samples = [];
    if (this.wanted) {
      this.scheduleRestart();
    }
  }

  private scheduleRestart(): void {
    if (!this.wanted || this.restartTimer) {
      return;
    }
    const delay = this.restartDelay;
    this.restartDelay = Math.min(RESTART_MAX_MS, this.restartDelay * 2);
    this.restartTimer = setTimeout(() => {
      this.restartTimer = null;
      if (this.wanted) {
        this.spawnProcess();
      }
    }, delay);
  }

  private killChild(): void {
    const child = this.child;
    this.child = null;
    if (this.reader) {
      try {
        this.reader.close();
      } catch {
        // reader уже закрыт
      }
      this.reader = null;
    }
    if (child) {
      try {
        child.kill();
      } catch {
        // процесс уже завершился
      }
    }
  }

  private handleLine(line: string): void {
    const trimmed = line.trim();
    if (!trimmed.startsWith("{")) {
      return;
    }
    const sample = parseTrafficSample(trimmed);
    if (!sample) {
      return;
    }
    // После успешных данных сбрасываем задержку перезапуска
    this.restartDelay = RESTART_MIN_MS;

    this.samples.push(sample);
    // История ограничена последними секундами (по времени самих снимков)
    const newest = sample.t;
    while (this.samples.length > 0 && this.samples[0].t < newest - HISTORY_MS) {
      this.samples.shift();
    }
  }

  private warnLimited(message: string): void {
    const now = Date.now();
    if (now - this.lastErrorLogAt > 30000) {
      this.lastErrorLogAt = now;
      streamDeck.logger.warn(`LanInOut: ${message}`);
    }
  }
}

/** Путь к Windows PowerShell; если его нет — полагаемся на PATH. */
function findPowerShell(): string {
  const root = process.env.SystemRoot || process.env.windir || "C:\\Windows";
  const full = path.join(root, "System32", "WindowsPowerShell", "v1.0", "powershell.exe");
  return existsSync(full) ? full : "powershell.exe";
}
