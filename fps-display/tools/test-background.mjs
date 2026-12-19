// Тесты модуля фона клавиши: нормализация и чтение файла по пути.
// Запуск: node --experimental-strip-types tools/test-background.mjs
import { normalizeBackground, sniffImageMime, readBackgroundFile } from "../src/background.ts";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

let failures = 0;
const check = (name, actual, expected) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  console.log(`${ok ? "PASS" : "FAIL"}  ${name} → ${JSON.stringify(actual)}${ok ? "" : ` (ожидалось ${JSON.stringify(expected)})`}`);
  if (!ok) failures++;
};

// --- normalizeBackground ---
const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
check("валидный PNG data-URI", normalizeBackground(PNG), PNG);
check("валидный JPEG data-URI", normalizeBackground("data:image/jpeg;base64,AAAA"), "data:image/jpeg;base64,AAAA");
check("пустая строка", normalizeBackground(""), "");
check("null", normalizeBackground(null), "");
check("javascript: отклонён", normalizeBackground("javascript:alert(1)"), "");
check("слишком длинный отклонён", normalizeBackground("data:image/png;base64," + "A".repeat(400001)), "");
check("не-base64 отклонён", normalizeBackground("data:image/png,abc"), "");

// --- sniffImageMime ---
check("сигнатура PNG", sniffImageMime(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0])), "image/png");
check("сигнатура JPEG", sniffImageMime(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0])), "image/jpeg");
check("сигнатура GIF", sniffImageMime(Buffer.from("GIF89a", "latin1")), "image/gif");
check("сигнатура BMP", sniffImageMime(Buffer.from("BM......", "latin1")), "image/bmp");
check("сигнатура SVG", sniffImageMime(Buffer.from('  <svg xmlns="http://www.w3.org/2000/svg"></svg>', "utf8")), "image/svg+xml");
check("текст не картинка", sniffImageMime(Buffer.from("hello world", "utf8")), "");

// --- readBackgroundFile ---
const dir = mkdtempSync(join(tmpdir(), "fps-bg-"));
try {
  const pngPath = join(dir, "tiny.png");
  writeFileSync(pngPath, Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4]));
  const r1 = await readBackgroundFile(pngPath);
  check("чтение PNG: mime", r1.mime, "image/png");
  check("чтение PNG: dataUri начинается с data:image/png;base64,", (r1.dataUri || "").startsWith("data:image/png;base64,"), true);

  const txtPath = join(dir, "note.txt");
  writeFileSync(txtPath, "not an image");
  check("текстовый файл → ошибка not an image", (await readBackgroundFile(txtPath)).error, "not an image");

  check("несуществующий файл", (await readBackgroundFile(join(dir, "none.png"))).error, "not found");
  check("пустой путь", (await readBackgroundFile("")).error, "empty path");
  check("не строка", (await readBackgroundFile(42)).error, "empty path");
} finally {
  rmSync(dir, { recursive: true, force: true });
}

console.log(failures === 0 ? "\nВсе тесты прошли" : `\nОшибок: ${failures}`);
process.exit(failures === 0 ? 0 : 1);
