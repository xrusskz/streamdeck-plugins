// Генератор изображений для GitHub-страницы плагина LanInOut и Marketplace.
// Рендерит HTML-макеты с настоящими SVG-клавишами плагина через headless Chrome.
//
// Запуск: node --experimental-strip-types tools/make-github-assets.mjs [output-dir]
//
// Создаёт (output-dir по умолчанию — images/):
//   thumbnail.png, gallery-1.png, gallery-2.png, gallery-3.png (1920x960 PNG, текст на английском)
//   icon-288.png (288x288 PNG — иконка продукта Marketplace)
//   hero.png (2040x1240), image.png (484x290), screenshot-1.png (снимок property inspector @2x),
//   stream-deck-profile.png (2640x1680 — окно Stream Deck для страницы профиля xrusskz).
import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { deflateSync } from "node:zlib";
import { withChromePage } from "./chrome.mjs";
import { appIconHtml } from "./icon-art.mjs";
import { DEFAULT_SETTINGS } from "../src/settings.ts";
import { renderSvg } from "../src/svg-renderer.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, "..");
const OUT_DIR = path.resolve(process.argv[2] ?? path.join(ROOT, "images"));
mkdirSync(OUT_DIR, { recursive: true });

/* ------------------------------------------------------------------ */
/* Варианты клавиш (настройки по умолчанию + переопределения)          */
/* ------------------------------------------------------------------ */
const reading = (mode, rxBps, txBps) => ({
  mode,
  rxBps,
  txBps,
  lanTotalBps: mode === "lan" ? rxBps + txBps : 0,
  wifiTotalBps: mode === "wifi" ? rxBps + txBps : 0,
});
const KB = 1024;
const MB = 1024 * 1024;

const R = {
  lanDefault: reading("lan", 245 * KB, 48 * KB),
  lanFast: reading("lan", 864 * KB, 120 * KB),
  lanHigh: reading("lan", 980 * KB, 420 * KB),
  lanMB: reading("lan", 12.34 * MB, 2.56 * MB),
  wifiMB: reading("wifi", 1.5 * MB, 0.25 * MB),
  wifiKB: reading("wifi", 820 * KB, 96 * KB),
  wifiZero: reading("wifi", 0, 0),
};

const key = (r, overrides = {}) => renderSvg(r, { ...DEFAULT_SETTINGS, ...overrides });

const V = {
  defaultKey: key(R.lanDefault),
  mb: key(R.lanMB, { speedMB: true }),
  wifi: key(R.wifiMB, { speedMB: true }),
  wifiKB: key(R.wifiKB),
  labels: key(R.lanFast, { line2Arrow: false, line3Arrow: false }),
  consolas: key(R.lanHigh, {
    line1Font: "Consolas",
    line2Font: "Consolas",
    line3Font: "Consolas",
    line4Font: "Consolas",
    line1Text: "NET",
    line1Color: "#E6EDF5",
    line2Color: "#3DDC67",
    line3Color: "#FF7B72",
    line4Color: "#93A1B5",
  }),
  noUnit: key(R.lanDefault, { showLine4: false }),
  customUnit: key(R.lanDefault, { line4Text: "Speed", line4Color: "#FFFFFF" }),
  noLabel: key(R.wifiKB, { showLine1: false }),
  wifiZero: key(R.wifiZero, { speedMB: false }),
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

// Вариант с фоном строится после инициализации GRADIENT
V.bg = key(R.lanMB, {
  speedMB: true,
  background: GRADIENT,
  line1Color: "#FFFFFF",
  line2Color: "#A8F7FF",
  line3Color: "#FFE08A",
  line4Color: "#FFFFFF",
});

/* ------------------------------------------------------------------ */
/* Общие HTML-фрагменты                                                */
/* ------------------------------------------------------------------ */
const COMMON_CSS = `
  * { box-sizing: border-box; }
  .cyan { color: #00b8d4; }
  .gray { color: #8fa1b6; }
  .title { position: absolute; font-weight: 800; color: #ffffff; letter-spacing: -0.02em; }
  .subtitle { position: absolute; color: #9fb0c3; }
  .deck {
    position: absolute;
    display: grid;
    grid-template-columns: repeat(var(--cols, 5), var(--key));
    gap: var(--gap);
    padding: var(--pad);
    background: #171f2a;
    border-radius: calc(var(--key) * 0.26);
    box-shadow: 0 0 0 1px #263242, 0 40px 90px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.06);
  }
  .key {
    width: var(--key);
    height: var(--key);
    border-radius: calc(var(--key) * 0.11);
    overflow: hidden;
    background: transparent;
  }
  .key svg { display: block; width: 100%; height: 100%; }
`;

const DARK_BODY_BG = `background: radial-gradient(circle at 78% 38%, #1a2a3d 0%, #0d141d 45%, #080c12 100%);`;

const page = (w, h, css, body, bodyBg = DARK_BODY_BG) => `<!DOCTYPE html>
<html><head><meta charset="utf-8"><style>
html, body { margin: 0; padding: 0; width: ${w}px; height: ${h}px; overflow: hidden; ${bodyBg}
  font-family: 'Segoe UI', Arial, sans-serif; position: relative; color: #fff; }
${COMMON_CSS}
${css}
</style></head><body>${body}</body></html>`;

const deck = (keys, { keyPx, gapPx, padPx, cols = 3, captions = null, left = null, top = null }) => {
  const pos = `${left !== null ? `left:${left}px;` : ""}${top !== null ? `top:${top}px;` : ""}`;
  return (
    `<div class="deck" style="--key:${keyPx}px;--gap:${gapPx}px;--pad:${padPx}px;--cols:${cols};${pos}">` +
    keys
      .map((s, i) =>
        captions
          ? `<div class="cell"><div class="key">${s}</div><div class="cap">${captions[i] ?? ""}</div></div>`
          : `<div class="key">${s}</div>`,
      )
      .join("") +
    `</div>`
  );
};

/* ------------------------------------------------------------------ */
/* Макеты страниц                                                      */
/* ------------------------------------------------------------------ */

// --- gallery-1 / thumbnail: обзор ---
const g1Keys = [V.defaultKey, V.mb, V.wifi, V.labels, V.consolas, V.bg];
const g1Captions = [
  "LAN: KB/s by default",
  "LAN: MB/s traffic",
  "Wi-Fi fallback (LAN idle)",
  "In / Out labels",
  "Custom font & colors",
  "Own key background",
];
const gallery1 = page(
  1920,
  960,
  `.title { left: 88px; top: 92px; font-size: 100px; }
   .title .accent { color: #00e5ff; }
   .subtitle { left: 96px; top: 236px; width: 920px; font-size: 34px; line-height: 1.3; }
   .list { position: absolute; left: 96px; top: 390px; width: 900px; color: #b9c7d6; font-size: 27px; line-height: 1.7; }
   .list b { color: #ffffff; font-weight: 600; }
   .list div { display: flex; gap: 14px; margin-bottom: 8px; }
   .list .dot { color: #00e5ff; font-weight: 700; }
   .badge { position: absolute; left: 96px; top: 830px; color: #7f93a8; font-size: 22px; border: 1px solid #2b3a4b; border-radius: 999px; padding: 10px 22px; background: rgba(14, 20, 29, 0.7); }
   .deck { left: 1090px; top: 172px; }
   .cell { display: flex; flex-direction: column; align-items: center; gap: 12px; }
   .cell .key { width: 196px; height: 196px; }
   .cap { color: #8fa1b6; font-size: 18px; text-align: center; height: 24px; }`,
  `<div class="title">Lan<span class="accent">InOut</span></div>
   <div class="subtitle">Incoming and outgoing internet traffic for wired LAN and Wi-Fi on your Elgato Stream Deck key</div>
   <div class="list">
     <div><span class="dot">•</span><span><b>Wired LAN first</b> — switches to <b>Wi-Fi</b> automatically below the threshold</span></div>
     <div><span class="dot">•</span><span><b>Four styled lines</b> — text, font, size, color and vertical position</span></div>
     <div><span class="dot">•</span><span><b>KB/s or MB/s</b>, In/Out labels or arrows, custom background</span></div>
     <div><span class="dot">•</span><span><b>Update interval 1–100 s</b> · English / Russian settings</span></div>
   </div>
   <div class="badge">Windows 10+ · Stream Deck 7.1+ · no administrator rights</div>
   ${deck(g1Keys, { keyPx: 196, gapPx: 26, padPx: 38, cols: 3, captions: g1Captions })}`,
);

// --- gallery-2: оформление ---
const g2Variants = [
  { svg: V.defaultKey, cap: "Default: Lan, arrows, KB/s" },
  { svg: V.mb, cap: "MB/s units (12.34, 2.56)" },
  { svg: V.labels, cap: "In / Out labels" },
  { svg: V.consolas, cap: "Consolas, custom colors, NET" },
  { svg: V.bg, cap: "Custom key background" },
  { svg: V.wifi, cap: "Wi-Fi fallback: WiFi + MB/s" },
];
const gallery2 = page(
  1920,
  960,
  `.title { left: 80px; top: 46px; font-size: 64px; }
   .subtitle { left: 84px; top: 126px; font-size: 26px; }
   .bigkey { position: absolute; left: 120px; top: 206px; width: 300px; height: 300px; border-radius: 34px; overflow: hidden; box-shadow: 0 24px 60px rgba(0,0,0,.55); }
   .bigkey svg { display: block; width: 100%; height: 100%; }
   .lines { position: absolute; left: 90px; top: 560px; width: 590px; color: #9fb0c3; font-size: 22px; line-height: 1.55; }
   .lines b { color: #e6edf5; font-weight: 600; }
   .grid { position: absolute; left: 720px; top: 186px; display: grid; grid-template-columns: repeat(3, 330px); gap: 30px 40px; }
   .card { display: flex; flex-direction: column; align-items: center; gap: 14px; }
   .card .key { width: 150px; height: 150px; border-radius: 18px; }
   .card .cap { color: #8fa1b6; font-size: 19px; text-align: center; }`,
  `<div class="title">Make it <span style="color:#00e5ff">yours</span></div>
   <div class="subtitle">Every line has its own text, font, size, color and vertical position (0–144 px)</div>
   <div class="bigkey">${V.defaultKey}</div>
   <div class="lines">
     <b>Line 1</b> — LAN / WiFi label, can be hidden.<br>
     <b>Line 2</b> — incoming speed: down arrow or the In label.<br>
     <b>Line 3</b> — outgoing speed: up arrow or the Out label.<br>
     <b>Line 4</b> — KB/s or MB/s unit, or your own text.<br>
     <b>Background</b> — PNG, JPEG, WEBP, BMP, GIF or SVG.
   </div>
   <div class="grid">${g2Variants
     .map((v) => `<div class="card"><div class="key">${v.svg}</div><div class="cap">${v.cap}</div></div>`)
     .join("")}</div>`,
);

/* ------------------------------------------------------------------ */
/* Главный сценарий                                                    */
/* ------------------------------------------------------------------ */
await withChromePage(async (api) => {
  // 1. Снимок property inspector (английский по умолчанию, ширина 320 @2x)
  const piPath = path.join(ROOT, "com.bubuka.laninout.sdPlugin", "ui", "settings.html");
  const piUrl = pathToFileURL(piPath).href;
  const shot = await api.capture({
    fileUrl: piUrl,
    width: 320,
    height: 900,
    scale: 2,
    bg: { r: 45, g: 45, b: 45, a: 1 },
    fullPage: true,
    outPath: path.join(OUT_DIR, "screenshot-1.png"),
  });
  console.log(`OK screenshot-1.png (${shot.width * 2}x${shot.height * 2})`);
  const screenshotDataUri = "data:image/png;base64," + readFileSync(path.join(OUT_DIR, "screenshot-1.png")).toString("base64");

  // 2. gallery-1 + thumbnail
  await api.capture({ html: gallery1, width: 1920, height: 960, outPath: path.join(OUT_DIR, "gallery-1.png") });
  copyFileSync(path.join(OUT_DIR, "gallery-1.png"), path.join(OUT_DIR, "thumbnail.png"));
  console.log("OK gallery-1.png, thumbnail.png (1920x960)");

  // 3. gallery-2
  await api.capture({ html: gallery2, width: 1920, height: 960, outPath: path.join(OUT_DIR, "gallery-2.png") });
  console.log("OK gallery-2.png (1920x960)");

  // 4. gallery-3: настройки (две панели PI + возможности + примеры клавиш)
  const paneH = 730;
  const paneW = 390;
  const displayedH = paneW * (shot.height / 320);
  const bottomOffset = Math.max(0, displayedH - paneH);
  const gallery3 = page(
    1920,
    960,
    `.title { left: 80px; top: 46px; font-size: 64px; }
     .subtitle { left: 84px; top: 126px; font-size: 26px; }
     .pane { position: absolute; top: 180px; width: ${paneW}px; height: ${paneH}px; border-radius: 18px; overflow: hidden;
       box-shadow: 0 0 0 1px #2b3542, 0 30px 70px rgba(0,0,0,.5); background: #2d2d2d; }
     .pane img { position: absolute; left: 0; width: ${paneW}px; height: auto; display: block; }
     .pane.top { left: 110px; }
     .pane.top img { top: 0; }
     .pane.bottom { left: 530px; }
     .pane.bottom img { top: -${Math.round(bottomOffset)}px; }
     .features { position: absolute; left: 980px; top: 186px; width: 840px; color: #9fb0c3; font-size: 24px; line-height: 1.4; }
     .features b { color: #e6edf5; font-weight: 600; }
     .features div { margin-bottom: 16px; display: flex; gap: 14px; }
     .features .dot { color: #00e5ff; font-weight: 700; }
     .samples { position: absolute; left: 980px; top: 710px; display: flex; gap: 26px; align-items: flex-start; }
     .samples .key { width: 144px; height: 144px; border-radius: 16px; }
     .samples .cap { color: #8fa1b6; font-size: 18px; margin-top: 10px; text-align: center; }
     .sample { display: flex; flex-direction: column; align-items: center; }`,
    `<div class="title">Settings</div>
     <div class="subtitle">Property inspector: English / Russian, hints under each section and collapsible help</div>
     <div class="pane top"><img src="${screenshotDataUri}"></div>
     <div class="pane bottom"><img src="${screenshotDataUri}"></div>
     <div class="features">
       <div><span class="dot">•</span><span><b>Language</b> — English or Russian, applied instantly</span></div>
       <div><span class="dot">•</span><span><b>Lines 1–4</b> — hide, text, font, size, color, vertical position 0–144 px with ▲/▼</span></div>
       <div><span class="dot">•</span><span><b>Arrows or labels</b> — switch the arrow to In/Out text with one checkbox</span></div>
       <div><span class="dot">•</span><span><b>Units</b> — KB/s (default) or MB/s; unit line can be hidden or replaced</span></div>
       <div><span class="dot">•</span><span><b>Key background</b> — PNG, JPEG, WEBP, BMP, GIF, SVG, or drop a file onto the preview</span></div>
       <div><span class="dot">•</span><span><b>LAN → Wi-Fi threshold</b> — 10 KB/s by default, adjustable from 0 KB/s</span></div>
     </div>
     <div class="samples">
       <div class="sample"><div class="key">${V.defaultKey}</div><div class="cap">Default</div></div>
       <div class="sample"><div class="key">${V.mb}</div><div class="cap">MB/s</div></div>
       <div class="sample"><div class="key">${V.labels}</div><div class="cap">In / Out</div></div>
       <div class="sample"><div class="key">${V.wifi}</div><div class="cap">Wi-Fi fallback</div></div>
     </div>`,
  );
  await api.capture({ html: gallery3, width: 1920, height: 960, outPath: path.join(OUT_DIR, "gallery-3.png") });
  console.log("OK gallery-3.png (1920x960)");

  // 5. hero.png (2040x1240, в README показывается как 1020x620)
  const hero = page(
    2040,
    1240,
    `.title { left: 110px; top: 300px; font-size: 132px; }
     .title .accent { color: #00e5ff; }
     .subtitle { left: 118px; top: 470px; width: 820px; font-size: 40px; line-height: 1.28; }
     .list { position: absolute; left: 118px; top: 660px; width: 840px; color: #b9c7d6; font-size: 31px; line-height: 1.75; }
     .list b { color: #ffffff; font-weight: 600; }
     .deck { left: 1040px; top: 360px; }
     .cell { display: flex; flex-direction: column; align-items: center; gap: 14px; }
     .cell .key { width: 214px; height: 214px; }
     .cap { color: #8fa1b6; font-size: 20px; text-align: center; }`,
    `<div class="title">Lan<span class="accent">InOut</span></div>
     <div class="subtitle">Incoming and outgoing internet traffic for wired LAN and Wi-Fi on your Elgato Stream Deck key</div>
     <div class="list">
       <b>LAN first, Wi-Fi fallback</b> — threshold 10 KB/s<br>
       <b>Four lines</b> — text, font, size, color, position<br>
       <b>KB/s or MB/s</b> · In/Out labels or arrows<br>
       <b>Custom background</b> · update interval 1–100 s<br>
       <b>English / Russian</b> settings interface
     </div>
     ${deck(g1Keys, { keyPx: 214, gapPx: 26, padPx: 40, cols: 3, captions: g1Captions, left: 1090, top: 300 })}`,
  );
  await api.capture({ html: hero, width: 2040, height: 1240, outPath: path.join(OUT_DIR, "hero.png") });
  console.log("OK hero.png (2040x1240)");

  // 6. icon-288.png — иконка продукта Marketplace
  await api.capture({
    html: appIconHtml(288),
    width: 288,
    height: 288,
    outPath: path.join(OUT_DIR, "icon-288.png"),
  });
  console.log("OK icon-288.png (288x288)");

  // 7. image.png (484x290 — компактное изображение для корневого README)
  const smallKeys = [V.defaultKey, V.mb, V.wifi, V.labels, V.consolas, V.bg];
  const imagePage = page(
    484,
    290,
    `body { display: flex; align-items: center; justify-content: center; }
     .deck { position: static; }
     .key { border-radius: 8px; }`,
    `${deck(smallKeys, { keyPx: 64, gapPx: 10, padPx: 16, cols: 3 })}`,
    "background: #141a22;",
  );
  await api.capture({ html: imagePage, width: 484, height: 290, bg: { r: 20, g: 26, b: 34, a: 1 }, outPath: path.join(OUT_DIR, "image.png") });
  console.log("OK image.png (484x290)");

  // 8. stream-deck-profile.png (2640x1680 — окно Stream Deck для страницы профиля xrusskz)
  const profileKeys = [
    V.defaultKey,
    V.wifi,
    V.mb,
    V.labels,
    V.consolas,
    key(R.lanFast),
    V.noUnit,
    V.wifiKB,
    V.bg,
    V.customUnit,
    key(R.lanHigh),
    V.noLabel,
    V.wifiZero,
    V.defaultKey,
    V.mb,
  ];
  const profilePage = page(
    2640,
    1680,
    `body { display: flex; align-items: center; justify-content: center; }
     .deck { position: static; }`,
    deck(profileKeys, { keyPx: 300, gapPx: 28, padPx: 60, cols: 5 }),
  );
  await api.capture({ html: profilePage, width: 2640, height: 1680, outPath: path.join(OUT_DIR, "stream-deck-profile.png") });
  console.log("OK stream-deck-profile.png (2640x1680)");
});

console.log("Готово:", OUT_DIR);
