// Тесты фона клавиши и чтения файла изображения.
// Запуск: node --experimental-strip-types tools/test-background.mjs
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { normalizeBackground, sniffImageMime, readBackgroundFile } from "../src/background.ts";

let failures = 0;
const check = (name, actual, expected) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  console.log(`${ok ? "PASS" : "FAIL"}  ${name} -> ${JSON.stringify(actual)}${ok ? "" : ` (ожидалось ${JSON.stringify(expected)})`}`);
  if (!ok) failures++;
};

const PNG_TINY = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
check("normalize: пустое -> ''", normalizeBackground(""), "");
check("normalize: не строка -> ''", normalizeBackground(42), "");
check("normalize: PNG data-URI", normalizeBackground(PNG_TINY), PNG_TINY);
check("normalize: JPEG data-URI", normalizeBackground("data:image/jpeg;base64,/9j/4AAQ"), "data:image/jpeg;base64,/9j/4AAQ");
check("normalize: WEBP data-URI", normalizeBackground("data:image/webp;base64,UklGRg=="), "data:image/webp;base64,UklGRg==");
check("normalize: не картинка", normalizeBackground("data:text/html;base64,PHNjcmlwdD4="), "");
check("normalize: слишком длинный", normalizeBackground("data:image/png;base64," + "A".repeat(400001)), "");

check("mime: PNG", sniffImageMime(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0])), "image/png");
check("mime: JPEG", sniffImageMime(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0])), "image/jpeg");
check("mime: GIF", sniffImageMime(Buffer.from("GIF89a....")), "image/gif");
check("mime: BMP", sniffImageMime(Buffer.from("BM......")), "image/bmp");
check("mime: WEBP", sniffImageMime(Buffer.from("RIFF____WEBPVP8 ")), "image/webp");
check("mime: SVG", sniffImageMime(Buffer.from('<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg"></svg>')), "image/svg+xml");
check("mime: текст не картинка", sniffImageMime(Buffer.from("hello world")), "");

const tmp = mkdtempSync(path.join(os.tmpdir(), "laninout-bg-"));
try {
  const pngFile = path.join(tmp, "test.png");
  writeFileSync(pngFile, Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64"));
  const ok = await readBackgroundFile(pngFile);
  check("readBackgroundFile: PNG прочитан", ok.mime, "image/png");
  check("readBackgroundFile: data-URI начинается с image/png", ok.dataUri?.startsWith("data:image/png;base64,"), true);

  const svgFile = path.join(tmp, "icon.svg");
  writeFileSync(svgFile, '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"></svg>');
  check("readBackgroundFile: SVG прочитан", (await readBackgroundFile(svgFile)).mime, "image/svg+xml");

  const txtFile = path.join(tmp, "note.txt");
  writeFileSync(txtFile, "not an image");
  check("readBackgroundFile: текст -> ошибка", (await readBackgroundFile(txtFile)).error, "not an image");

  check("readBackgroundFile: пустой путь", (await readBackgroundFile("")).error, "empty path");
  check("readBackgroundFile: не строка", (await readBackgroundFile(null)).error, "empty path");
  check("readBackgroundFile: не найден", (await readBackgroundFile(path.join(tmp, "missing.png"))).error, "not found");
  check("readBackgroundFile: папка", (await readBackgroundFile(tmp)).error, "not a file");
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

console.log(failures === 0 ? "\nВсе тесты фона прошли" : `\nОшибок: ${failures}`);
process.exit(failures === 0 ? 0 : 1);
