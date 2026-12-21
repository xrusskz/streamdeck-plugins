// Сквозной тест собранного плагина (bin/plugin.js) с имитацией Stream Deck:
// поднимаем локальный WebSocket-сервер, запускаем плагин с параметрами
// регистрации, шлём willAppear / didReceiveSettings / willDisappear и
// проверяем, что плагин присылает setImage с корректным SVG клавиши.
// Запуск: node --experimental-strip-types tools/test-e2e.mjs
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { WebSocketServer } from "ws";
import { DEFAULT_SETTINGS } from "../src/settings.ts";

let failures = 0;
const check = (name, actual, expected) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  console.log(`${ok ? "PASS" : "FAIL"}  ${name} -> ${JSON.stringify(actual)}${ok ? "" : ` (ожидалось ${JSON.stringify(expected)})`}`);
  if (!ok) failures++;
};
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const waitFor = async (predicate, timeoutMs = 10000, step = 100) => {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const value = predicate();
    if (value) return value;
    await sleep(step);
  }
  return null;
};

const here = path.dirname(fileURLToPath(import.meta.url));
const pluginPath = path.resolve(here, "..", "com.bubuka.laninout.sdPlugin", "bin", "plugin.js");

const wss = new WebSocketServer({ port: 0, host: "127.0.0.1" });
await new Promise((resolve) => wss.once("listening", resolve));
const port = wss.address().port;

const messages = [];
let socket = null;
let registered = false;

wss.on("connection", (ws) => {
  socket = ws;
  ws.on("message", (data) => {
    let msg;
    try {
      msg = JSON.parse(String(data));
    } catch {
      return;
    }
    messages.push(msg);
    if (msg.event === "registerPlugin" && msg.uuid === "test-plugin-uuid") {
      registered = true;
    }
  });
});

const info = {
  application: {
    version: "7.1.0",
    platform: "windows",
    platformVersion: "10.0.19045",
    font: "Segoe UI",
    language: "en",
    launching: false,
  },
  plugin: { uuid: "com.bubuka.laninout", version: "1.0.0.0" },
  devices: [
    { id: "dev1", name: "Stream Deck", size: { columns: 5, rows: 3 }, type: 0 },
  ],
  colors: {},
  devicePixelRatio: 1,
};

const plugin = spawn(
  process.execPath,
  [
    pluginPath,
    "-port",
    String(port),
    "-pluginUUID",
    "test-plugin-uuid",
    "-registerEvent",
    "registerPlugin",
    "-info",
    JSON.stringify(info),
  ],
  { stdio: ["ignore", "pipe", "pipe"], cwd: path.resolve(here, "..", "com.bubuka.laninout.sdPlugin") },
);
let stdout = "";
let stderr = "";
plugin.stdout.on("data", (d) => (stdout += String(d)));
plugin.stderr.on("data", (d) => (stderr += String(d)));
plugin.on("exit", (code, signal) => {
  if (!registered) console.log(`INFO  plugin exited early: code=${code} signal=${signal} stderr=${stderr.trim()}`);
});
plugin.on("error", (err) => console.log(`INFO  plugin spawn error: ${String(err)}`));

try {
  check("плагин подключился и зарегистрировался", await waitFor(() => registered, 8000), true);
  check("сокет есть", Boolean(socket), true);

  const context = "test-context-1";
  const action = "com.bubuka.laninout.traffic";
  const sendEvent = (event, payload) => {
    socket.send(
      JSON.stringify({
        event,
        action,
        context,
        device: "dev1",
        payload,
      }),
    );
  };

  check("отправлен willAppear", (() => {
    sendEvent("willAppear", {
      settings: { ...DEFAULT_SETTINGS },
      coordinates: { column: 1, row: 1 },
      controller: "Keypad",
      isInMultiAction: false,
    });
    return true;
  })(), true);

  const setImages = () => messages.filter((m) => m.event === "setImage" && m.context === context);
  const decodeSvg = (msg) => {
    const image = String(msg.payload?.image ?? "");
    const match = image.match(/^data:image\/svg\+xml;base64,(.+)$/);
    return match ? Buffer.from(match[1], "base64").toString("utf8") : "";
  };
  const textsOf = (svg) => [...svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]);

  const first = await waitFor(() => setImages()[0], 8000);
  check("получен первый setImage", Boolean(first), true);
  if (first) {
    const svg = decodeSvg(first);
    check("первый SVG корректен", svg.startsWith("<svg") && svg.endsWith("</svg>"), true);
    const lines = textsOf(svg);
    check("в первом SVG 4 строки", lines.length >= 4, true);
    check("метка — Lan или WiFi", ["Lan", "WiFi"].includes(lines[0]), true);
    check("единица по умолчанию KB/s", lines[3], "KB/s");
    console.log(`INFO  первый кадр: ${JSON.stringify(lines)}`);

    // Ждём обновление по таймеру (интервал 1 с) с реальными данными
    const updated = await waitFor(() => setImages().length >= 3, 9000);
    check("плагин присылает обновления по таймеру (>= 3 setImage)", Boolean(updated), true);
    const lastSvg = decodeSvg(setImages()[setImages().length - 1]);
    const lastLines = textsOf(lastSvg);
    console.log(`INFO  последний кадр: ${JSON.stringify(lastLines)}`);
    check("в обновлении 4 строки", lastLines.length >= 4, true);
    check("скорость входящая — число", /^\d+(\.\d+)?$/.test(lastLines[1]), true);
    check("скорость исходящая — число", /^\d+(\.\d+)?$/.test(lastLines[2]), true);
  }

  // --- didReceiveSettings: MB/s и своя 4-я строка ---
  sendEvent("didReceiveSettings", {
    settings: { ...DEFAULT_SETTINGS, speedMB: true, line4Text: "Speed", showLine1: true },
  });
  const afterSettings = await waitFor(() => {
    const all = setImages();
    for (let i = all.length - 1; i >= 0; i--) {
      const svg = decodeSvg(all[i]);
      if (svg.includes(">Speed<")) return all[i];
    }
    return null;
  }, 6000);
  check("didReceiveSettings применился: своя 4-я строка Speed", Boolean(afterSettings), true);
  if (afterSettings) {
    const lines = textsOf(decodeSvg(afterSettings));
    check("MB/s: числа с двумя знаками после запятой", /^\d+\.\d{2}$/.test(lines[1]) && /^\d+\.\d{2}$/.test(lines[2]), true);
  }

  // --- willDisappear: плагин перестаёт слать setImage ---
  sendEvent("willDisappear", { settings: {}, isInMultiAction: false });
  await sleep(1500);
  const countAfterHide = setImages().length;
  await sleep(2200);
  check("после willDisappear обновления прекратились", setImages().length, countAfterHide);
} catch (error) {
  failures++;
  console.error("Ошибка теста:", error);
} finally {
  try {
    plugin.kill();
  } catch {
    // уже завершён
  }
  await sleep(400);
  wss.close();
}

if (stderr.trim()) {
  console.log("INFO  stderr плагина:\n" + stderr.trim().split(/\r?\n/).slice(-8).join("\n"));
}
if (stdout.trim()) {
  console.log("INFO  stdout плагина:\n" + stdout.trim().split(/\r?\n/).slice(-8).join("\n"));
}

console.log(failures === 0 ? "\nСквозной тест плагина прошёл" : `\nОшибок: ${failures}`);
process.exit(failures === 0 ? 0 : 1);
