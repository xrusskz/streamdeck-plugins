// Тесты нормализации настроек LanInOut.
// Запуск: node --experimental-strip-types tools/test-settings.mjs
import { DEFAULT_SETTINGS, normalizeSettings, unwrapSettings } from "../src/settings.ts";

let failures = 0;
const check = (name, actual, expected) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  console.log(`${ok ? "PASS" : "FAIL"}  ${name} -> ${JSON.stringify(actual)}${ok ? "" : ` (ожидалось ${JSON.stringify(expected)})`}`);
  if (!ok) failures++;
};

// --- unwrapSettings ---
check("плоские настройки", unwrapSettings({ showLine1: false, line1Text: "Net" }), { showLine1: false, line1Text: "Net" });
check("обёртка { settings }", unwrapSettings({ settings: { showLine1: false } }), { showLine1: false });
check("null", unwrapSettings(null), {});
check("undefined", unwrapSettings(undefined), {});
check("пустой объект", unwrapSettings({}), {});
check("строка", unwrapSettings("abc"), {});
check("число", unwrapSettings(42), {});
check("settings не объект", unwrapSettings({ settings: "x", a: 1 }), { settings: "x", a: 1 });

// --- Значения по умолчанию ---
const d = normalizeSettings({});
check("пустые настройки = DEFAULT_SETTINGS", d, DEFAULT_SETTINGS);
check("язык по умолчанию английский", d.language, "en");
check("1 строка: Lan, видна", [d.showLine1, d.line1Text, d.line1Color, d.line1Font, d.line1FontSize, d.line1Y], [true, "Lan", "#FFFFFF", "Segoe UI", 20, 18]);
check("2 строка: In + стрелка вниз", [d.line2Text, d.line2Arrow, d.line2Color, d.line2FontSize, d.line2Y], ["In", true, "#00E5FF", 28, 56]);
check("3 строка: Out + стрелка вверх", [d.line3Text, d.line3Arrow, d.line3Color, d.line3FontSize, d.line3Y], ["Out", true, "#FFD166", 28, 90]);
check("4 строка: единица KB/s (пустой свой текст)", [d.showLine4, d.line4Text, d.line4Color, d.line4FontSize, d.line4Y], [true, "", "#93A1B5", 18, 126]);
check("скорость по умолчанию KB/s", d.speedMB, false);
check("порог по умолчанию 10 КБ/с", d.thresholdKbps, 10);
check("интервал по умолчанию 1 с", d.updateInterval, 1);
check("фон пустой", d.background, "");

// --- Нормализация ---
check("обёртка { settings } разворачивается", normalizeSettings({ settings: { line1Text: "Ethernet", thresholdKbps: 25 } }).line1Text, "Ethernet");
check("порог из обёртки", normalizeSettings({ settings: { thresholdKbps: 25 } }).thresholdKbps, 25);
check("язык ru", normalizeSettings({ language: "ru" }).language, "ru");
check("неизвестный язык -> en", normalizeSettings({ language: "de" }).language, "en");

check("размер шрифта: минимальный 6", normalizeSettings({ line1FontSize: 1 }).line1FontSize, 6);
check("размер шрифта: максимальный 64", normalizeSettings({ line2FontSize: 100 }).line2FontSize, 64);
check("размер шрифта: строка -> число", normalizeSettings({ line3FontSize: "18" }).line3FontSize, 18);
check("размер шрифта: мусор -> по умолчанию", normalizeSettings({ line4FontSize: "abc" }).line4FontSize, 18);
check("Y: минимум 0", normalizeSettings({ line1Y: -5 }).line1Y, 0);
check("Y: максимум 144", normalizeSettings({ line2Y: 200 }).line2Y, 144);
check("Y: дробное округляется", normalizeSettings({ line3Y: 56.7 }).line3Y, 57);
check("Y: мусор -> по умолчанию", normalizeSettings({ line1Y: "abc" }).line1Y, 18);

check("интервал: минимум 1", normalizeSettings({ updateInterval: 0 }).updateInterval, 1);
check("интервал: максимум 100", normalizeSettings({ updateInterval: 500 }).updateInterval, 100);
check("интервал: 100 допустим", normalizeSettings({ updateInterval: 100 }).updateInterval, 100);
check("интервал: мусор -> 1", normalizeSettings({ updateInterval: "abc" }).updateInterval, 1);

check("порог: отрицательный -> 0", normalizeSettings({ thresholdKbps: -1 }).thresholdKbps, 0);
check("порог: максимум", normalizeSettings({ thresholdKbps: 99999999 }).thresholdKbps, 1048576);
check("порог: 0 допустим", normalizeSettings({ thresholdKbps: 0 }).thresholdKbps, 0);
check("порог: дробный округляется", normalizeSettings({ thresholdKbps: 10.6 }).thresholdKbps, 11);

check("чекбоксы: false сохраняются", (() => { const s = normalizeSettings({ showLine1: false, line2Arrow: false, line3Arrow: false, showLine4: false }); return [s.showLine1, s.line2Arrow, s.line3Arrow, s.showLine4]; })(), [false, false, false, false]);
check("чекбоксы: true", (() => { const s = normalizeSettings({ showLine1: true, line2Arrow: true, line3Arrow: true, showLine4: true, speedMB: true }); return [s.showLine1, s.line2Arrow, s.line3Arrow, s.showLine4, s.speedMB]; })(), [true, true, true, true, true]);
check("speedMB: строка 'true' не булево -> false", normalizeSettings({ speedMB: "true" }).speedMB, false);

check("пустая 1-я надпись допустима", normalizeSettings({ line1Text: "" }).line1Text, "");
check("надписи обрезаются по пробелам", [normalizeSettings({ line2Text: "  IN  " }).line2Text, normalizeSettings({ line3Text: "  OUT  " }).line3Text, normalizeSettings({ line4Text: "  net  " }).line4Text], ["IN", "OUT", "net"]);
check("line1Text: ограничение длины 32", normalizeSettings({ line1Text: "x".repeat(100) }).line1Text.length, 32);
check("line2Text: ограничение длины 16", normalizeSettings({ line2Text: "x".repeat(100) }).line2Text.length, 16);
check("line4Text: ограничение длины 24", normalizeSettings({ line4Text: "x".repeat(100) }).line4Text.length, 24);

check("цвет: валидный сохраняется", normalizeSettings({ line2Color: "#12abEF" }).line2Color, "#12ABEF");
check("цвет: невалидный -> по умолчанию", normalizeSettings({ line3Color: "red" }).line3Color, "#FFD166");
check("цвет: инъекция -> по умолчанию", normalizeSettings({ line1Color: '#fff"/><script>' }).line1Color, "#FFFFFF");
check("шрифт: пустой -> Segoe UI", normalizeSettings({ line1Font: "  " }).line1Font, "Segoe UI");
check("шрифт: готовый стек сохраняется", normalizeSettings({ line2Font: "Tahoma, Verdana, sans-serif" }).line2Font, "Tahoma, Verdana, sans-serif");

const PNG_TINY = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
check("фон: валидный data-URI сохраняется", normalizeSettings({ background: PNG_TINY }).background, PNG_TINY);
check("фон: javascript: отклоняется", normalizeSettings({ background: "javascript:alert(1)" }).background, "");
check("фон: data:image/svg+xml отклоняется", normalizeSettings({ background: "data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=" }).background, "");

console.log(failures === 0 ? "\nВсе тесты настроек прошли" : `\nОшибок: ${failures}`);
process.exit(failures === 0 ? 0 : 1);
