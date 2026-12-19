// Тесты нормализации настроек (обёртка { settings: {...} }).
// Запуск: node --experimental-strip-types tools/test-settings.mjs
import { unwrapSettings } from "../src/settings.ts";

let failures = 0;
const check = (name, actual, expected) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  console.log(`${ok ? "PASS" : "FAIL"}  ${name} → ${JSON.stringify(actual)}`);
  if (!ok) failures++;
};

// 1. Обычные (плоские) настройки
check(
  "плоские настройки",
  unwrapSettings({ showMs: false, line1Text: "FPS" }),
  { showMs: false, line1Text: "FPS" },
);

// 2. Старый формат с обёрткой
check(
  "обёртка { settings }",
  unwrapSettings({ settings: { showMs: false, line1Text: "FPS" } }),
  { showMs: false, line1Text: "FPS" },
);

// 3. Пустые значения
check("null", unwrapSettings(null), {});
check("undefined", unwrapSettings(undefined), {});
check("пустой объект", unwrapSettings({}), {});

// 4. Странные типы
check("строка", unwrapSettings("abc"), {});
check("число", unwrapSettings(42), {});

// 5. settings не объект — не разворачиваем
check("settings: строка", unwrapSettings({ settings: "x", a: 1 }), { settings: "x", a: 1 });

console.log(failures === 0 ? "\nВсе тесты прошли" : `\nОшибок: ${failures}`);
process.exit(failures === 0 ? 0 : 1);
