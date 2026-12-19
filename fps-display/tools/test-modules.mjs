// Тесты SVG-рендера клавиши (три строки).
// Запуск: node --experimental-strip-types tools/test-modules.mjs
import { renderSvg, alignToY, fitFontSize, textWidthFactor } from "../src/svg-renderer.ts";

let failures = 0;
const check = (name, actual, expected) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  console.log(`${ok ? "PASS" : "FAIL"}  ${name} → ${JSON.stringify(actual)}${ok ? "" : ` (ожидалось ${JSON.stringify(expected)})`}`);
  if (!ok) failures++;
};

const base = {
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

const texts = (svg) => [...svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]);
const ys = (svg) => [...svg.matchAll(/<text[^>]*\by="([^"]+)"/g)].map((m) => m[1]);
const fills = (svg) => [...svg.matchAll(/<text[^>]*\bfill="([^"]+)"/g)].map((m) => m[1]);
const fonts = (svg) => [...svg.matchAll(/<text[^>]*\bfont-family="([^"]+)"/g)].map((m) => m[1]);
/** Базовая линия: центр от верха + 0.35 размера (как в рендерере). */
const ey = (fromTop, size) => String(Math.round((fromTop + size * 0.35) * 100) / 100);

// --- три строки ---
const svg = renderSvg(144.5, base);
check("три строки: значение и единицы раздельно", texts(svg), ["FPS", "145", "ms"]);

// --- целое значение FPS ---
check("144.5 округляется до 145", texts(svg)[1], "145");
check("245.48 → 245", texts(renderSvg(245.48, base))[1], "245");
check("0.4 → 0", texts(renderSvg(0.4, base))[1], "0");
check("нет точки в значении", texts(renderSvg(59.9, base))[1].includes("."), false);

// --- структура ---
check("валидный svg", svg.startsWith("<svg") && svg.endsWith("</svg>"), true);
check("одна строка без переносов", svg.includes("\n"), false);
check("панель фона (StatusWoT)", svg.includes('<rect x="3" y="3" width="138" height="138" rx="16" fill="#0e1319" stroke="#2b3542" stroke-width="2"/>'), true);

// --- положение по вертикали: px от верха клавиши (0 — верх, 144 — низ) ---
check("строка 1: y = 16 от верха → базовая 24.4", ys(svg)[0], "24.4");
check("строка 2: y = 72 → базовая 84.6", ys(svg)[1], "84.6");
check("строка 3: y = 132, 24px → базовая 140.4", ys(svg)[2], ey(132, 24));

const custom = renderSvg(100, { ...base, line1Y: 100, line2Y: 40, line3Y: 10 });
check("произвольная позиция строки 1 (100)", ys(custom)[0], ey(100, 24));
check("произвольная позиция строки 2 (40)", ys(custom)[1], ey(40, 36));
check("произвольная позиция строки 3 (10)", ys(custom)[2], ey(10, 24));

// --- увеличение числа опускает строку (базовая линия увеличивается) ---
const low = renderSvg(100, { ...base, line2Y: 20 });
const high = renderSvg(100, { ...base, line2Y: 120 });
check("больше число → ниже строка", Number(ys(high)[1]) > Number(ys(low)[1]), true);

// --- ограничение диапазона 0–144 ---
const outOfRange = renderSvg(100, { ...base, line1Y: -50, line2Y: 500 });
check("отрицательная Y ограничена 0 (верх)", ys(outOfRange)[0], ey(0, 24));
check("Y > 144 ограничена 144 (низ)", ys(outOfRange)[1], ey(144, 36));

// --- третья строка: настройки отображения как у других строк ---
const line3 = renderSvg(60, {
  ...base,
  line3Text: "fps",
  line3Color: "#FF0000",
  line3Font: "Consolas",
  line3FontSize: 18,
  line3Y: 120,
});
check("строка 3: свой текст", texts(line3)[2], "fps");
check("строка 3: свой цвет", fills(line3)[2], "#FF0000");
check("строка 3: свой шрифт", fonts(line3)[2], "Consolas, Segoe UI, Arial, sans-serif");
check("строка 3: своя позиция", ys(line3)[2], ey(120, 18));

// --- показ/скрытие строк ---
const noMs = renderSvg(245.48, { ...base, showMs: false });
check("showMs=false скрывает третью строку", texts(noMs), ["FPS", "245"]);

const emptyLine3 = renderSvg(100, { ...base, line3Text: "" });
check("пустой текст третьей строки → не рисуется", texts(emptyLine3), ["FPS", "100"]);

const hideLine1 = renderSvg(245.48, { ...base, showLine1: false });
check("showLine1=false скрывает первую строку", texts(hideLine1), ["245", "ms"]);

const showLine1 = renderSvg(245.48, { ...base, showLine1: true });
check("showLine1=true показывает все строки", texts(showLine1), ["FPS", "245", "ms"]);

// --- префикс второй строки и null ---
const prefix = renderSvg(60, { ...base, line1Text: "", line2Text: "FPS:", showMs: false });
check("префикс второй строки", texts(prefix), ["FPS: 60"]);

const noData = renderSvg(null, base);
check("null показывает —", texts(noData)[1], "—");
check("null: третья строка остаётся", texts(noData)[2], "ms");

// --- экранирование ---
const escaped = renderSvg(10, { ...base, line1Text: "<&\"'", line3Text: "<&>" });
check("экранирование XML", escaped.includes("&lt;&amp;&quot;&apos;") && escaped.includes("&lt;&amp;&gt;"), true);

// --- шрифты (стек как в StatusWoT) ---
check("шрифт по умолчанию Segoe UI + запасные", fonts(svg)[0], "Segoe UI, Arial, sans-serif");
const georgia = renderSvg(100, { ...base, line1Font: "Georgia", line2Font: "Consolas" });
check("шрифт строки 1: Georgia", fonts(georgia)[0], "Georgia, Segoe UI, Arial, sans-serif");
check("шрифт строки 2: Consolas", fonts(georgia)[1], "Consolas, Segoe UI, Arial, sans-serif");
const emptyFont = renderSvg(100, { ...base, line1Font: "", line2Font: "", line3Font: "" });
check(
  "пустой шрифт → Segoe UI",
  fonts(emptyFont),
  ["Segoe UI, Arial, sans-serif", "Segoe UI, Arial, sans-serif", "Segoe UI, Arial, sans-serif"],
);
const stack = renderSvg(100, { ...base, line1Font: "Tahoma, Verdana, sans-serif" });
check("готовый список шрифтов не дублируется", fonts(stack)[0], "Tahoma, Verdana, sans-serif");
check("жирность 700", svg.includes('font-weight="700"'), true);

// --- фон клавиши ---
const PNG_TINY = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
const withBg = renderSvg(245.48, { ...base, background: PNG_TINY });
check("фон: <image> с href и xlink:href", withBg.includes(`<image x="0" y="0" width="144" height="144" preserveAspectRatio="xMidYMid slice" href="${PNG_TINY}" xlink:href="${PNG_TINY}"/>`), true);
check("фон: xmlns:xlink в svg", withBg.startsWith('<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"'), true);
check("фон: нет панели-подложки", withBg.includes("<rect"), false);
check("фон: текст с тенью-обводкой (по 2 на строку)", texts(withBg), ["FPS", "FPS", "245", "245", "ms", "ms"]);
check("фон: тень под основным текстом", withBg.indexOf('fill="#0b0f14"') < withBg.indexOf('fill="#FFFFFF"'), true);

const noBg = renderSvg(245.48, { ...base, background: "" });
check("без фона: нет <image>", noBg.includes("<image"), false);
check("без фона: панель со скруглением и рамкой", noBg.includes('<rect x="3" y="3" width="138" height="138" rx="16" fill="#0e1319" stroke="#2b3542" stroke-width="2"/>'), true);
check("без фона: текст без тени", texts(noBg), ["FPS", "245", "ms"]);

const badBg = renderSvg(245.48, { ...base, background: "javascript:alert(1)" });
check("некорректный фон игнорируется", badBg.includes("<image"), false);

// --- автоподгонка размера шрифта под ширину клавиши (как в StatusWoT) ---
check("fitFontSize: короткий текст не ужимается", fitFontSize("1234", 36), 36);
check("fitFontSize: 20 цифр → 11", fitFontSize("1".repeat(20), 36), 11);
check("fitFontSize: очень длинный → минимум 10", fitFontSize("1".repeat(60), 36), 10);
check("fitFontSize: пустой текст", fitFontSize("", 36), 36);
check("fitFontSize: заданный размер 6 сохраняется", fitFontSize("1".repeat(60), 6), 6);
check("textWidthFactor: 'FPS' = 1.98", Math.round(textWidthFactor("FPS") * 100) / 100, 1.98);

const longPrefix = renderSvg(60, { ...base, line2Text: "FPS FPS FPS FPS FPS FPS FPS FPS", showMs: false });
const sizes = (s) => [...s.matchAll(/font-size="(\d+)"/g)].map((m) => Number(m[1]));
check("длинная строка 2 автоматически уменьшена", sizes(longPrefix)[1] < 36, true);

// --- миграция старого выравнивания в px от верха ---
check("alignToY top (24px) → 16", alignToY("top", 24), 16);
check("alignToY middle → 72", alignToY("middle", 36), 72);
check("alignToY bottom (36px) → 121", alignToY("bottom", 36), 121);

console.log(failures === 0 ? "\nВсе тесты прошли" : `\nОшибок: ${failures}`);
process.exit(failures === 0 ? 0 : 1);
