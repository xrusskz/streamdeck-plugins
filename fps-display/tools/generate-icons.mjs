/**
 * Генератор простых PNG-иконок для плагина.
 * Не требует внешних зависимостей: использует встроенный zlib.
 *
 * Запуск: node tools/generate-icons.mjs
 * Создаёт файлы:
 *   com.bubuka.fpsdisplay.sdPlugin/imgs/plugin.png            (144x144)
 *   com.bubuka.fpsdisplay.sdPlugin/imgs/actions/fps/action.png (72x72)
 *   com.bubuka.fpsdisplay.sdPlugin/imgs/actions/fps/key.png    (144x144)
 */
import { deflateSync } from "node:zlib";
import { writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve("com.bubuka.fpsdisplay.sdPlugin/imgs");

/* -------------------- минимальный PNG-кодер -------------------- */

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
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  // Сканлайны с фильтром 0 (None) перед каждой строкой
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0;
    rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }

  const idat = deflateSync(raw, { level: 9 });

  return Buffer.concat([
    sig,
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

/* -------------------- рисование -------------------- */

function createCanvas(w, h) {
  return Buffer.alloc(w * h * 4); // RGBA, прозрачный
}

function setPx(canvas, w, x, y, [r, g, b, a]) {
  if (x < 0 || y < 0 || x >= w || y >= canvas.length / 4 / w) return;
  const i = (y * w + x) * 4;
  canvas[i] = r;
  canvas[i + 1] = g;
  canvas[i + 2] = b;
  canvas[i + 3] = a;
}

function fillRect(canvas, w, x0, y0, x1, y1, color) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) setPx(canvas, w, x, y, color);
}

/** Иконка «монитор с гистограммой»: тёмный фон + бирюзовая рамка + белые столбики. */
function drawMonitorIcon(size) {
  const canvas = createCanvas(size, size);
  const bg = [26, 30, 40, 255];
  const accent = [0, 229, 255, 255];
  const bar = [235, 240, 245, 255];
  const margin = Math.round(size * 0.16);
  const barW = Math.max(2, Math.round(size * 0.08));
  const gap = Math.max(1, Math.round(size * 0.06));

  fillRect(canvas, size, 0, 0, size - 1, size - 1, bg);

  // Рамка «монитора»
  fillRect(canvas, size, margin, margin, size - 1 - margin, size - 1 - margin, accent);
  fillRect(canvas, size, margin + 1, margin + 1, size - 1 - margin - 1, size - 1 - margin - 1, bg);

  // Три столбика гистограммы (нижние края на рамке)
  const innerBottom = size - 1 - margin - 1;
  const heights = [0.25, 0.45, 0.3].map((h) => Math.round((innerBottom - margin) * h));
  for (let i = 0; i < 3; i++) {
    const x0 = margin + 2 + i * (barW + gap);
    const y0 = innerBottom - heights[i];
    fillRect(canvas, size, x0, y0, x0 + barW - 1, innerBottom, bar);
  }

  return canvas;
}

function drawKeyBackground(size) {
  const canvas = createCanvas(size, size);
  fillRect(canvas, size, 0, 0, size - 1, size - 1, [26, 30, 40, 255]);
  return canvas;
}

/* -------------------- запись файлов -------------------- */

function writePng(relPath, canvas, size) {
  const full = path.join(ROOT, relPath);
  mkdirSync(path.dirname(full), { recursive: true });
  writeFileSync(full, encodePng(size, size, canvas));
  console.log(`OK ${relPath} (${size}x${size})`);
}

writePng("plugin.png", drawMonitorIcon(144), 144);
writePng("plugin@2x.png", drawMonitorIcon(288), 288);
writePng("actions/fps/action.png", drawMonitorIcon(72), 72);
writePng("actions/fps/action@2x.png", drawMonitorIcon(144), 144);
writePng("actions/fps/key.png", drawKeyBackground(144), 144);
writePng("actions/fps/key@2x.png", drawKeyBackground(288), 288);
