// Минимальный клиент headless Chrome/Edge через CDP (без внешних зависимостей).
// Используется для снимков property inspector и генерации изображений Marketplace.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

export function findChromePath() {
  const candidates = [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  ];
  return candidates.find((p) => existsSync(p)) ?? null;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Запускает headless Chrome, открывает одну страницу и передаёт API в fn:
 *   api.capture({ html | fileUrl, width, height, scale, bg, fullPage, outPath }) -> { height }
 *   api.evaluate(expression) -> значение
 *   api.navigate(url) -> дождаться загрузки
 */
export async function withChromePage(fn) {
  const chromePath = findChromePath();
  if (!chromePath) {
    throw new Error("Chrome/Edge не найден");
  }

  const profileDir = path.join(os.tmpdir(), `laninout-chrome-${process.pid}`);
  rmSync(profileDir, { recursive: true, force: true });
  mkdirSync(profileDir, { recursive: true });

  const chrome = spawn(
    chromePath,
    [
      "--headless=new",
      "--disable-gpu",
      "--hide-scrollbars",
      "--no-first-run",
      "--no-default-browser-check",
      "--remote-debugging-port=0",
      `--user-data-dir=${profileDir}`,
      "about:blank",
    ],
    { stdio: "ignore" },
  );

  try {
    // Ждём DevToolsActivePort
    const portFile = path.join(profileDir, "DevToolsActivePort");
    for (let i = 0; i < 150 && !existsSync(portFile); i++) await sleep(100);
    if (!existsSync(portFile)) throw new Error("Chrome не запустился (нет DevToolsActivePort)");
    const port = readFileSync(portFile, "utf8").split(/\r?\n/)[0].trim();

    let targets = [];
    for (let i = 0; i < 60; i++) {
      try {
        targets = await fetch(`http://127.0.0.1:${port}/json/list`).then((r) => r.json());
        if (targets.some((t) => t.type === "page")) break;
      } catch {
        // ещё не готов
      }
      await sleep(100);
    }
    const target = targets.find((t) => t.type === "page");
    if (!target) throw new Error("Нет страницы в Chrome");

    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      ws.addEventListener("open", resolve, { once: true });
      ws.addEventListener("error", reject, { once: true });
    });

    let nextId = 0;
    const pending = new Map();
    const listeners = new Set();
    ws.addEventListener("message", (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && pending.has(msg.id)) {
        const { resolve, reject } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      } else if (msg.method) {
        for (const l of [...listeners]) l(msg);
      }
    });
    const send = (method, params = {}) =>
      new Promise((resolve, reject) => {
        const id = ++nextId;
        pending.set(id, { resolve, reject });
        ws.send(JSON.stringify({ id, method, params }));
      });
    const waitEvent = (method, timeoutMs = 10000) =>
      new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          listeners.delete(onMsg);
          reject(new Error("timeout " + method));
        }, timeoutMs);
        const onMsg = (msg) => {
          if (msg.method === method) {
            clearTimeout(timer);
            listeners.delete(onMsg);
            resolve(msg.params);
          }
        };
        listeners.add(onMsg);
      });

    await send("Page.enable");
    await send("Runtime.enable");

    const api = {
      async navigate(url) {
        const loaded = waitEvent("Page.loadEventFired");
        await send("Page.navigate", { url });
        await loaded;
        await sleep(150);
      },
      async evaluate(expression) {
        const res = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
        if (res.exceptionDetails) {
          throw new Error(res.exceptionDetails.exception?.description ?? res.exceptionDetails.text ?? "evaluate error");
        }
        return res.result?.value;
      },
      async capture({ html, fileUrl, width, height, scale = 1, bg = { r: 0, g: 0, b: 0, a: 0 }, fullPage = false, outPath }) {
        await send("Emulation.setDefaultBackgroundColorOverride", { color: bg });
        await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: scale, mobile: false });

        let url = fileUrl;
        if (html !== undefined) {
          const tmp = path.join(os.tmpdir(), `laninout-page-${Date.now()}-${Math.random().toString(36).slice(2)}.html`);
          writeFileSync(tmp, html, "utf8");
          url = "file:///" + tmp.replace(/\\/g, "/");
        }

        await api.navigate(url);

        let shotHeight = height;
        if (fullPage) {
          const measure = await send("Runtime.evaluate", {
            expression:
              "Math.ceil(Math.max(document.documentElement.scrollHeight, document.body.scrollHeight, document.body.offsetHeight))",
            returnByValue: true,
          });
          shotHeight = Math.max(10, Number(measure.result.value) || height);
          await send("Emulation.setDeviceMetricsOverride", { width, height: shotHeight, deviceScaleFactor: scale, mobile: false });
          await sleep(150);
        }

        const shot = await send("Page.captureScreenshot", {
          format: "png",
          fromSurface: true,
          captureBeyondViewport: false,
        });
        writeFileSync(outPath, Buffer.from(shot.data, "base64"));
        return { height: shotHeight, width };
      },
    };

    await fn(api);
    ws.close();
  } finally {
    chrome.kill();
    await sleep(300);
    try {
      rmSync(profileDir, { recursive: true, force: true });
    } catch {
      // профиль может остаться занят — не критично
    }
  }
}
