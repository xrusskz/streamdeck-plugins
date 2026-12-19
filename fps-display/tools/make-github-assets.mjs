// Генератор изображений для GitHub-страницы плагина FPS Display.
// Рендерит HTML-макеты с настоящими SVG-клавишами плагина через headless Chrome (CDP).
//
// Запуск:
//   node --experimental-strip-types tools/make-github-assets.mjs [output-dir]
//
// Создаёт:
//   gallery-1.png (1920x960), gallery-2.png (1920x960), gallery-3.png (1920x960),
//   hero.png (2040x1240), icon-288.png (288x288), image.png (484x290),
//   screenshot-1.png (снимок property inspector, 640px ширина @2x),
//   stream-deck-profile.png (2640x1680 — окно Stream Deck для первой страницы профиля).
import { spawn } from "node:child_process";
import { deflateSync } from "node:zlib";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { renderSvg } from "../src/svg-renderer.ts";

const ROOT = process.cwd();
const OUT_DIR = path.resolve(process.argv[2] ?? path.join(ROOT, "github-assets"));
const CHROME_CANDIDATES = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
];

const chromePath = CHROME_CANDIDATES.find((p) => existsSync(p));
if (!chromePath) {
  console.error("Chrome/Edge не найден");
  process.exit(1);
}
mkdirSync(OUT_DIR, { recursive: true });

/* ------------------------------------------------------------------ */
/* Настройки плагина по умолчанию и варианты клавиш                    */
/* ------------------------------------------------------------------ */
const BASE = {
  showLine1: true,
  line1Text: "FPS",
  line1Color: "#FFFFFF",
  line1Font: "Segoe UI",
  line1FontSize: 24,
  line1Y: 16,
  line2Text: "",
  line2Color: "#00E5FF",
  line2Font: "Segoe UI",
  line2FontSize: 36,
  line2Y: 72,
  showMs: true,
  line3Text: "ms",
  line3Color: "#00E5FF",
  line3Font: "Segoe UI",
  line3FontSize: 24,
  line3Y: 132,
  background: "",
};

/** Ключ: значение FPS + переопределения настроек. */
const key = (value, overrides = {}) => renderSvg(value, { ...BASE, ...overrides });

const VARIANTS = {
  consolas: {
    line1Font: "Consolas",
    line2Font: "Consolas",
    line3Font: "Consolas",
    line1Color: "#e6edf5",
    line2Color: "#3ddc67",
    line3Color: "#93a1b5",
  },
  noMs: { showMs: false },
  prefix: { line2Text: "FPS:", showMs: false },
  noLabel: { showLine1: false },
};

/* ------------------------------------------------------------------ */
/* Минимальный PNG-кодер (для градиента фона клавиши)                  */
/* ------------------------------------------------------------------ */
function crc32(buf) {
  let c;
  const table = [];
  for (let n = 0; n < 256; n++) {
    c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) crc = table[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}
function encodePng(width, height, rgba) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0;
    rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }
  return Buffer.concat([sig, chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}

/** Диагональный градиент 144x144 для демонстрации фона клавиши. */
function gradientPngDataUri() {
  const w = 144;
  const h = 144;
  const buf = Buffer.alloc(w * h * 4);
  const from = [16, 42, 72];
  const to = [78, 42, 112];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const t = (x + y) / (w + h - 2);
      const i = (y * w + x) * 4;
      for (let c = 0; c < 3; c++) {
        buf[i + c] = Math.round(from[c] + (to[c] - from[c]) * t);
      }
      buf[i + 3] = 255;
    }
  }
  return "data:image/png;base64," + encodePng(w, h, buf).toString("base64");
}
const GRADIENT = gradientPngDataUri();

/* ------------------------------------------------------------------ */
/* Общие HTML-фрагменты                                                */
/* ------------------------------------------------------------------ */
const COMMON_CSS = `
  * { box-sizing: border-box; }
  .cyan { color: #00b8d4; }
  .gray { color: #748295; }
  .title { position: absolute; font-weight: 800; color: #00b8d4; letter-spacing: -0.01em; }
  .subtitle { position: absolute; color: #748295; }
  .deck {
    position: absolute;
    display: grid;
    grid-template-columns: repeat(5, var(--key));
    gap: var(--gap);
    padding: var(--pad);
    background: #171b22;
    border-radius: calc(var(--key) * 0.26);
    box-shadow: 0 0 0 1px #232a34, 0 40px 90px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.06);
  }
  .key {
    width: var(--key);
    height: var(--key);
    border-radius: calc(var(--key) * 0.11);
    overflow: hidden;
    background: #0e1319;
    box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.04);
  }
  .key svg { display: block; width: 100%; height: 100%; }
`;

const page = (w, h, css, body, bg = "transparent") => `<!DOCTYPE html>
<html><head><meta charset="utf-8"><style>
html, body { margin: 0; padding: 0; width: ${w}px; height: ${h}px; overflow: hidden; background: ${bg};
  font-family: 'Segoe UI', Arial, sans-serif; position: relative; }
${COMMON_CSS}
${css}
</style></head><body>${body}</body></html>`;

const deck = (svgKeys, keyPx, gapPx, padPx) =>
  `<div class="deck" style="--key:${keyPx}px;--gap:${gapPx}px;--pad:${padPx}px">` +
  svgKeys.map((s) => `<div class="key">${s}</div>`).join("") +
  `</div>`;

/* ------------------------------------------------------------------ */
/* Страницы-макеты                                                     */
/* ------------------------------------------------------------------ */

// gallery-1: обзор устройства
const g1Keys = [
  key(240),
  key(165),
  key(144),
  key(120),
  key(100),
  key(90),
  key(75),
  key(60),
  key(48),
  key(30),
  key(60, VARIANTS.noLabel),
  key(120, VARIANTS.noMs),
  key(165, VARIANTS.prefix),
  key(75, VARIANTS.consolas),
  key(144, { background: GRADIENT, line2Color: "#FFD166", line3Color: "#FFFFFF" }),
];
const gallery1 = page(
  1920,
  960,
  `.title { left: 80px; top: 46px; font-size: 56px; }
   .subtitle { left: 84px; top: 120px; font-size: 24px; }
   .deck { left: 530px; top: 190px; }
   .chips { position: absolute; left: 0; right: 0; top: 836px; display: flex; justify-content: center; gap: 16px; }
   .chips span { border: 1px solid #2b3542; color: #748295; font-size: 19px; padding: 10px 22px; border-radius: 999px; background: rgba(14,19,25,0.65); }`,
  `<div class="title">FPS Display</div>
   <div class="subtitle">Текущий FPS игры на клавише Elgato Stream Deck</div>
   ${deck(g1Keys, 144, 18, 34)}
   <div class="chips"><span>PresentMon (ETW)</span><span>Три строки</span><span>Шрифт и цвет</span><span>Фон клавиши</span><span>Интервал 1–99 с</span></div>`,
);

// gallery-2: оформление и варианты
const g2Variants = [
  { svg: key(240), cap: "Segoe UI — по умолчанию" },
  { svg: key(120), cap: "Без строки «ms»", capNote: "" },
  { svg: key(75, VARIANTS.consolas), cap: "Consolas, свой цвет" },
  { svg: key(60, VARIANTS.noLabel), cap: "Без подписи" },
  { svg: key(165, VARIANTS.prefix), cap: "Префикс «FPS:»" },
  { svg: key(144, { background: GRADIENT, line2Color: "#FFD166", line3Color: "#FFFFFF" }), cap: "Свой фон клавиши" },
];
// для «Без строки ms» — соответствующий ключ
g2Variants[1].svg = key(120, VARIANTS.noMs);
const gallery2 = page(
  1920,
  960,
  `.title { left: 80px; top: 46px; font-size: 56px; }
   .subtitle { left: 84px; top: 120px; font-size: 24px; }
   .bigkey { position: absolute; left: 130px; top: 205px; width: 288px; height: 288px; border-radius: 32px; overflow: hidden; box-shadow: 0 24px 60px rgba(0,0,0,.5); background:#0e1319; }
   .bigkey svg { display:block; width:100%; height:100%; }
   .lines { position: absolute; left: 90px; top: 540px; width: 560px; color: #748295; font-size: 21px; line-height: 1.55; }
   .lines b { color: #c9d2de; font-weight: 600; }
   .grid { position: absolute; left: 700px; top: 190px; display: grid; grid-template-columns: repeat(3, 320px); gap: 34px 44px; }
   .card { display: flex; flex-direction: column; align-items: center; gap: 14px; }
   .card .key { width: 144px; height: 144px; border-radius: 16px; }
   .card .cap { color: #748295; font-size: 19px; text-align: center; }`,
  `<div class="title">Оформление</div>
   <div class="subtitle">У каждой строки — свой текст, цвет, шрифт, размер и положение</div>
   <div class="bigkey">${key(240)}</div>
   <div class="lines">
     <b>Первая строка</b> — подпись (по умолчанию «FPS»), можно скрыть.<br>
     <b>Вторая строка</b> — значение целым числом; можно добавить префикс.<br>
     <b>Третья строка</b> — «ms»: отдельная строка, можно скрыть или заменить текст.<br>
     <b>Положение по вертикали</b> — 0–144 px (0 — верх, 144 — низ).<br>
     <b>Шрифт</b> — Segoe UI, Arial, Consolas и др.; размер подгоняется под ширину.
   </div>
   <div class="grid">${g2Variants
     .map((v) => `<div class="card"><div class="key">${v.svg}</div><div class="cap">${v.cap}</div></div>`)
     .join("")}</div>`,
);

/* ------------------------------------------------------------------ */
/* CDP: headless Chrome                                                */
/* ------------------------------------------------------------------ */
function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function withChromePage(fn) {
  const profileDir = path.join(os.tmpdir(), `fpsdisplay-chrome-${process.pid}`);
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
    for (let i = 0; i < 100 && !existsSync(portFile); i++) await sleep(100);
    if (!existsSync(portFile)) throw new Error("Chrome не запустился (нет DevToolsActivePort)");
    const port = readFileSync(portFile, "utf8").split(/\r?\n/)[0].trim();

    let targets = [];
    for (let i = 0; i < 50; i++) {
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
        if (msg.error) reject(new Error(msg.error.message)); else resolve(msg.result);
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
    const waitEvent = (method, timeoutMs = 8000) =>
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
      async capture({ html, fileUrl, width, height, scale = 1, bg = { r: 0, g: 0, b: 0, a: 0 }, fullPage = false, outPath }) {
        await send("Emulation.setDefaultBackgroundColorOverride", { color: bg });
        await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: scale, mobile: false });

        let url = fileUrl;
        if (html !== undefined) {
          const tmp = path.join(os.tmpdir(), `fpsdisplay-page-${Date.now()}-${Math.random().toString(36).slice(2)}.html`);
          writeFileSync(tmp, html, "utf8");
          url = "file:///" + tmp.replace(/\\/g, "/");
        }

        const loaded = waitEvent("Page.loadEventFired");
        await send("Page.navigate", { url });
        await loaded;
        await sleep(250);

        let shotHeight = height;
        if (fullPage) {
          const res = await send("Runtime.evaluate", {
            expression: "Math.ceil(Math.max(document.documentElement.scrollHeight, document.body.scrollHeight, document.body.offsetHeight))",
            returnByValue: true,
          });
          shotHeight = Math.max(10, Number(res.result.value) || height);
          await send("Emulation.setDeviceMetricsOverride", { width, height: shotHeight, deviceScaleFactor: scale, mobile: false });
          await sleep(150);
        }

        const shot = await send("Page.captureScreenshot", {
          format: "png",
          fromSurface: true,
          captureBeyondViewport: false,
        });
        writeFileSync(outPath, Buffer.from(shot.data, "base64"));
        console.log(`OK ${path.basename(outPath)} (${width * scale}x${shotHeight * scale})`);
        return shotHeight;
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

/* ------------------------------------------------------------------ */
/* Главный сценарий                                                    */
/* ------------------------------------------------------------------ */
await withChromePage(async (api) => {
  // 1. Снимок property inspector (страница настроек, английский по умолчанию)
  const piPath = path.join(ROOT, "com.bubuka.fpsdisplay.sdPlugin", "ui", "settings.html");
  const piUrl = "file:///" + piPath.replace(/\\/g, "/");
  await api.capture({
    fileUrl: piUrl,
    width: 320,
    height: 1800,
    scale: 2,
    bg: { r: 45, g: 45, b: 45, a: 1 },
    fullPage: true,
    outPath: path.join(OUT_DIR, "screenshot-1.png"),
  });
  const screenshot = readFileSync(path.join(OUT_DIR, "screenshot-1.png"));
  const screenshotDataUri = "data:image/png;base64," + screenshot.toString("base64");

  // 2. gallery-1
  await api.capture({
    html: gallery1,
    width: 1920,
    height: 960,
    outPath: path.join(OUT_DIR, "gallery-1.png"),
  });

  // 3. gallery-2
  await api.capture({
    html: gallery2,
    width: 1920,
    height: 960,
    outPath: path.join(OUT_DIR, "gallery-2.png"),
  });

  // 4. gallery-3: настройки (PI-скриншот двумя панелями + список возможностей)
  // Скриншот PI: 640×3600. Показываем шириной 380px: высота 380*3600/640 = 2137.5px.
  // Панель 380×760: первая — верх (начало), вторая — низ (фон и помощь).
  const gallery3 = page(
    1920,
    960,
    `.title { left: 80px; top: 46px; font-size: 56px; }
     .subtitle { left: 84px; top: 120px; font-size: 24px; }
     .pane { position: absolute; top: 170px; width: 380px; height: 760px; border-radius: 18px; overflow: hidden;
       box-shadow: 0 0 0 1px #2b3542, 0 30px 70px rgba(0,0,0,.5); background: #2d2d2d; }
     .pane img { position: absolute; left: 0; width: 380px; height: auto; display: block; }
     .pane.top { left: 120px; }
     .pane.top img { top: 0; }
     .pane.bottom { left: 524px; }
     .pane.bottom img { top: -1377px; }
     .features { position: absolute; left: 980px; top: 185px; width: 840px; color: #748295; font-size: 25px; line-height: 1.45; }
     .features b { color: #c9d2de; font-weight: 600; }
     .features div { margin-bottom: 22px; display: flex; gap: 14px; }
     .features .dot { color: #00b8d4; font-weight: 700; }
     .samples { position: absolute; left: 980px; top: 640px; display: flex; gap: 22px; align-items: flex-start; }
     .samples .key { width: 144px; height: 144px; border-radius: 16px; }
     .samples .cap { color: #748295; font-size: 18px; margin-top: 10px; text-align: center; }
     .sample { display: flex; flex-direction: column; align-items: center; }`,
    `<div class="title">Настройки</div>
     <div class="subtitle">Property inspector: разделы, подсказки внизу разделов, сворачиваемая справка</div>
     <div class="pane top"><img src="${screenshotDataUri}"></div>
     <div class="pane bottom"><img src="${screenshotDataUri}"></div>
     <div class="features">
       <div><span class="dot">•</span><span><b>Разделы</b> — язык, Line 1, Line 2, Line 3, Update, Data source, Key background, Help</span></div>
       <div><span class="dot">•</span><span><b>Кнопки ▲/▼</b> у числовых полей; скрытые строки отключают свои поля</span></div>
       <div><span class="dot">•</span><span><b>Фон клавиши</b> — PNG, JPEG, WEBP, BMP, GIF, SVG: выбор файла или перетаскивание</span></div>
       <div><span class="dot">•</span><span><b>Язык интерфейса</b> — русский / английский; справка сворачивается</span></div>
     </div>
     <div class="samples">
       <div class="sample"><div class="key">${key(240)}</div><div class="cap">по умолчанию</div></div>
       <div class="sample"><div class="key">${key(75, VARIANTS.consolas)}</div><div class="cap">Consolas</div></div>
       <div class="sample"><div class="key">${key(120, VARIANTS.noMs)}</div><div class="cap">без «ms»</div></div>
       <div class="sample"><div class="key">${key(144, { background: GRADIENT, line2Color: "#FFD166", line3Color: "#FFFFFF" })}</div><div class="cap">с фоном</div></div>
     </div>`,
  );
  await api.capture({
    html: gallery3,
    width: 1920,
    height: 960,
    outPath: path.join(OUT_DIR, "gallery-3.png"),
  });

  // 5. hero.png (2040x1240, показывается как 1020x620)
  const hero = page(
    2040,
    1240,
    `.title { left: 110px; top: 330px; font-size: 118px; }
     .subtitle { left: 116px; top: 490px; font-size: 42px; width: 760px; line-height: 1.25; }
     .list { position: absolute; left: 116px; top: 660px; width: 780px; color: #748295; font-size: 32px; line-height: 1.75; }
     .list b { color: #c9d2de; font-weight: 600; }
     .deck { left: 1010px; top: 360px; }`,
    `<div class="title">FPS Display</div>
     <div class="subtitle">Текущий FPS игры на клавише Elgato Stream Deck</div>
     <div class="list">
       <b>Три строки</b> — подпись, значение, «ms»<br>
       <b>Шрифт, цвет, размер</b> и положение 0–144 px<br>
       <b>PresentMon (ETW)</b>, интервал 1–99 с<br>
       <b>Фон клавиши</b> и сворачиваемая справка
     </div>
     ${deck(g1Keys, 144, 18, 34)}`,
  );
  await api.capture({
    html: hero,
    width: 2040,
    height: 1240,
    outPath: path.join(OUT_DIR, "hero.png"),
  });

  // 6. icon-288.png (иконка карточки Marketplace)
  const iconPage = page(
    288,
    288,
    `.ic { width: 288px; height: 288px; border-radius: 64px; border: 10px solid #00b8d4; box-sizing: border-box;
        background: linear-gradient(145deg, #1b2634 0%, #0e1319 70%); display: flex; align-items: center; justify-content: center;
        color: #00e5ff; font-size: 104px; font-weight: 800; letter-spacing: -2px;
        text-shadow: 0 0 28px rgba(0,229,255,0.4); }`,
    `<div class="ic">FPS</div>`,
  );
  await api.capture({
    html: iconPage,
    width: 288,
    height: 288,
    outPath: path.join(OUT_DIR, "icon-288.png"),
  });

  // 7. image.png (484x290 — компактное изображение для корневого README)
  const smallKeys = [key(240), key(165), key(144), key(120), key(100), key(90), key(75), key(60), key(48), key(30), key(60, VARIANTS.noLabel), key(120, VARIANTS.noMs), key(165, VARIANTS.prefix), key(75, VARIANTS.consolas), key(144, { background: GRADIENT, line2Color: "#FFD166", line3Color: "#FFFFFF" })];
  const imagePage = page(
    484,
    290,
    `body { display: flex; align-items: center; justify-content: center; }
     .deck { position: static; }`,
    `${deck(smallKeys, 50, 7, 14)}`,
    "#2d2d2d",
  );
  await api.capture({
    html: imagePage,
    width: 484,
    height: 290,
    bg: { r: 45, g: 45, b: 45, a: 1 },
    outPath: path.join(OUT_DIR, "image.png"),
  });

  // 8. stream-deck-profile.png (2640x1680 — окно Stream Deck с клавишами для профиля)
  const profileKeys = [240, 165, 144, 120, 100, 90, 75, 60, 48, 30, 165, 120, 75, 60, 45].map((v) => key(v));
  const profilePage = page(
    2640,
    1680,
    `body { display: flex; align-items: center; justify-content: center; }`,
    deck(profileKeys, 360, 30, 70),
  );
  await api.capture({
    html: profilePage,
    width: 2640,
    height: 1680,
    outPath: path.join(OUT_DIR, "stream-deck-profile.png"),
  });
});

console.log("Готово:", OUT_DIR);
