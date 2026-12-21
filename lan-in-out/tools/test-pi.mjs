// Тесты property inspector в реальном headless Chrome: значения по умолчанию,
// переключение языка RU/EN, чекбоксы, стрелки ▲/▼, границы диапазонов.
// Запуск: node --experimental-strip-types tools/test-pi.mjs
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { findChromePath, withChromePage } from "./chrome.mjs";

let failures = 0;
const check = (name, actual, expected) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  console.log(`${ok ? "PASS" : "FAIL"}  ${name} -> ${JSON.stringify(actual)}${ok ? "" : ` (ожидалось ${JSON.stringify(expected)})`}`);
  if (!ok) failures++;
};

if (!findChromePath()) {
  console.log("SKIP: Chrome/Edge не найден");
  process.exit(0);
}

const here = path.dirname(fileURLToPath(import.meta.url));
const piPath = path.resolve(here, "..", "com.bubuka.laninout.sdPlugin", "ui", "settings.html");
const piUrl = pathToFileURL(piPath).href;

await withChromePage(async (api) => {
  await api.navigate(piUrl);

  // --- Начальное состояние (английский по умолчанию) ---
  check("заголовок вкладки EN", await api.evaluate("document.title"), "LanInOut Settings");
  check("язык страницы en", await api.evaluate("document.documentElement.lang"), "en");
  check(
    "все ключевые контролы на месте",
    await api.evaluate(
      `["language","showLine1","line1Text","line1Font","line1FontSize","line1Y","line1Color",
        "line2Arrow","line2Text","line2Font","line2FontSize","line2Y","line2Color",
        "line3Arrow","line3Text","line3Font","line3FontSize","line3Y","line3Color",
        "showLine4","line4Text","line4Font","line4FontSize","line4Y","line4Color","speedMB",
        "updateInterval","thresholdKbps","bgPreview","bgFile","bgClear","helpDetails"]
        .every((id) => document.getElementById(id) !== null)`,
    ),
    true,
  );
  check(
    "значения по умолчанию",
    await api.evaluate(`({
      lang: byId("language").value,
      showLine1: byId("showLine1").checked,
      line1Text: byId("line1Text").value,
      line1Font: byId("line1Font").value,
      line1FontSize: byId("line1FontSize").value,
      line1Y: byId("line1Y").value,
      line1Color: byId("line1Color").value,
      line2Arrow: byId("line2Arrow").checked,
      line2Text: byId("line2Text").value,
      line2Color: byId("line2Color").value,
      line2FontSize: byId("line2FontSize").value,
      line2Y: byId("line2Y").value,
      line3Arrow: byId("line3Arrow").checked,
      line3Text: byId("line3Text").value,
      line3Color: byId("line3Color").value,
      line3FontSize: byId("line3FontSize").value,
      line3Y: byId("line3Y").value,
      showLine4: byId("showLine4").checked,
      line4Text: byId("line4Text").value,
      line4Color: byId("line4Color").value,
      line4FontSize: byId("line4FontSize").value,
      line4Y: byId("line4Y").value,
      speedMB: byId("speedMB").checked,
      updateInterval: byId("updateInterval").value,
      thresholdKbps: byId("thresholdKbps").value
    })`),
    {
      lang: "en",
      showLine1: true,
      line1Text: "Lan",
      line1Font: "Segoe UI",
      line1FontSize: "20",
      line1Y: "18",
      line1Color: "#ffffff",
      line2Arrow: true,
      line2Text: "In",
      line2Color: "#00e5ff",
      line2FontSize: "28",
      line2Y: "56",
      line3Arrow: true,
      line3Text: "Out",
      line3Color: "#ffd166",
      line3FontSize: "28",
      line3Y: "90",
      showLine4: true,
      line4Text: "",
      line4Color: "#93a1b5",
      line4FontSize: "18",
      line4Y: "126",
      speedMB: false,
      updateInterval: "1",
      thresholdKbps: "10",
    },
  );
  check("подсказки на английском", await api.evaluate(`document.querySelector('[data-i18n-hint="thresholdHint"]').textContent.startsWith("When the total LAN speed")`), true);
  check("плейсхолдер 4-й строки", await api.evaluate(`byId("line4Text").placeholder`), "KB/s / MB/s");
  check("превью фона пустое", await api.evaluate(`byId("bgPreview").classList.contains("is-filled")`), false);
  check("кнопка «Убрать фон» отключена без фона", await api.evaluate(`byId("bgClear").disabled`), true);
  check("справка свёрнута по умолчанию", await api.evaluate(`byId("helpDetails").open`), false);

  // --- Надпись In/Out отключается, пока выбрана стрелка ---
  check("стрелка вниз: поле In отключено", await api.evaluate(`byId("line2Text").disabled`), true);
  check("стрелка вверх: поле Out отключено", await api.evaluate(`byId("line3Text").disabled`), true);
  await api.evaluate(`byId("line2Arrow").checked = false; byId("line2Arrow").dispatchEvent(new Event("change"))`);
  check("снят чекбокс стрелки: поле In активно", await api.evaluate(`byId("line2Text").disabled`), false);
  check("снят чекбокс стрелки: сохранено line2Arrow=false", await api.evaluate(`currentSettings.line2Arrow`), false);
  check("стрелка вверх не затронута", await api.evaluate(`byId("line3Text").disabled`), true);

  // --- Скрытие строк отключает их поля ---
  await api.evaluate(`byId("showLine1").checked = false; byId("showLine1").dispatchEvent(new Event("change"))`);
  check("showLine1=false: поля строки 1 отключены", await api.evaluate(`["line1Text","line1Font","line1FontSize","line1Y","line1Color"].every((id) => byId(id).disabled)`), true);
  await api.evaluate(`byId("showLine1").checked = true; byId("showLine1").dispatchEvent(new Event("change"))`);
  check("showLine1=true: поле line1Text снова активно", await api.evaluate(`byId("line1Text").disabled`), false);

  await api.evaluate(`byId("showLine4").checked = false; byId("showLine4").dispatchEvent(new Event("change"))`);
  check("showLine4=false: поля строки 4 отключены", await api.evaluate(`["line4Text","line4Font","line4FontSize","line4Y","line4Color"].every((id) => byId(id).disabled)`), true);
  check("showLine4=false: чекбокс MB/s остаётся активным", await api.evaluate(`byId("speedMB").disabled`), false);
  await api.evaluate(`byId("showLine4").checked = true; byId("showLine4").dispatchEvent(new Event("change"))`);

  // --- Стрелки ▲/▼: положение (▲ — вверх, Y уменьшается), размеры, интервал, порог ---
  check("Y по умолчанию 18", await api.evaluate(`byId("line1Y").value`), "18");
  await api.evaluate(`byId("line1YInc").click()`);
  check("▲ поднимает строку (18 -> 17)", await api.evaluate(`byId("line1Y").value`), "17");
  await api.evaluate(`byId("line1YDec").click()`);
  await api.evaluate(`byId("line1YDec").click()`);
  check("▼ опускает строку (17 -> 19)", await api.evaluate(`byId("line1Y").value`), "19");
  await api.evaluate(`byId("line1FontSizeInc").click()`);
  check("размер шрифта ▲ (20 -> 21)", await api.evaluate(`byId("line1FontSize").value`), "21");
  await api.evaluate(`byId("updateIntervalInc").click()`);
  check("интервал ▲ (1 -> 2)", await api.evaluate(`byId("updateInterval").value`), "2");
  await api.evaluate(`byId("thresholdKbpsInc").click()`);
  check("порог ▲ (10 -> 11)", await api.evaluate(`byId("thresholdKbps").value`), "11");
  await api.evaluate(`byId("thresholdKbpsDec").click()`);
  check("порог ▼ (11 -> 10)", await api.evaluate(`byId("thresholdKbps").value`), "10");

  // Границы диапазонов
  check("Y=0: ▲ заблокирована, ▼ активна", await api.evaluate(`byId("line1Y").value = "0"; byId("line1Y").dispatchEvent(new Event("input")); [byId("line1YInc").disabled, byId("line1YDec").disabled]`), [true, false]);
  check("Y=144: ▼ заблокирована", await api.evaluate(`byId("line1Y").value = "144"; byId("line1Y").dispatchEvent(new Event("input")); [byId("line1YInc").disabled, byId("line1YDec").disabled]`), [false, true]);
  check("интервал=100: ▲ заблокирована", await api.evaluate(`byId("updateInterval").value = "100"; byId("updateInterval").dispatchEvent(new Event("input")); [byId("updateIntervalInc").disabled, byId("updateIntervalDec").disabled]`), [true, false]);
  check("порог=0: ▼ заблокирована", await api.evaluate(`byId("thresholdKbps").value = "0"; byId("thresholdKbps").dispatchEvent(new Event("input")); [byId("thresholdKbpsInc").disabled, byId("thresholdKbpsDec").disabled]`), [false, true]);

  // --- Коллекция настроек (setSettings payload) ---
  check(
    "collectControls читает значения и ограничивает диапазоны",
    await api.evaluate(`(() => {
      byId("line1Y").value = "999"; byId("line1Color").value = "#123456";
      byId("line4Text").value = "  net  "; byId("speedMB").checked = true;
      byId("thresholdKbps").value = "25"; byId("updateInterval").value = "150";
      byId("line2FontSize").value = "2"; byId("line3Font").value = "Consolas";
      saveSettings();
      return {
        line1Y: currentSettings.line1Y,
        line1Color: currentSettings.line1Color,
        line4Text: currentSettings.line4Text,
        speedMB: currentSettings.speedMB,
        thresholdKbps: currentSettings.thresholdKbps,
        updateInterval: currentSettings.updateInterval,
        line2FontSize: currentSettings.line2FontSize,
        line3Font: currentSettings.line3Font,
        line1Text: currentSettings.line1Text,
        language: currentSettings.language
      };
    })()`),
    {
      line1Y: 144,
      line1Color: "#123456",
      line4Text: "net",
      speedMB: true,
      thresholdKbps: 25,
      updateInterval: 100,
      line2FontSize: 6,
      line3Font: "Consolas",
      line1Text: "Lan",
      language: "en",
    },
  );

  // --- Смена языка на русский ---
  const ruState = await api.evaluate(`(() => {
    byId("language").value = "ru";
    byId("language").dispatchEvent(new Event("change"));
    return {
      lang: document.documentElement.lang,
      title: document.title,
      line1Title: document.querySelector('[data-i18n="line1Title"]').textContent,
      thresholdTitle: document.querySelector('[data-i18n="thresholdTitle"]').textContent,
      unitSec: document.querySelector('[data-i18n="unitSec"]').textContent,
      placeholder: byId("line4Text").placeholder,
      savedLanguage: currentSettings.language,
      thresholdLabel: document.querySelector('[data-i18n="thresholdKbps"]').textContent,
    };
  })()`);
  check("RU: язык страницы", ruState.lang, "ru");
  check("RU: заголовок", ruState.title, "Настройки LanInOut");
  check("RU: заголовок раздела 1", ruState.line1Title, "1 строка — метка Lan / WiFi");
  check("RU: заголовок порога", ruState.thresholdTitle, "Порог переключения LAN → Wi-Fi");
  check("RU: единица «сек»", ruState.unitSec, "сек");
  check("RU: подпись порога", ruState.thresholdLabel, "Порог (КБ/с)");
  check("RU: сохранённый язык ru", ruState.savedLanguage, "ru");

  // И обратно на английский
  const enTitle = await api.evaluate(`(() => {
    byId("language").value = "en";
    byId("language").dispatchEvent(new Event("change"));
    return document.querySelector('[data-i18n="line1Title"]').textContent;
  })()`);
  check("EN: возврат языка", enTitle, "Line 1 — LAN / WiFi label");

  // --- Применение настроек от Stream Deck (didReceiveSettings) ---
  const applied = await api.evaluate(`(() => {
    currentSettings = { ...DEFAULTS, language: "ru", line1Text: "Ethernet", line2Arrow: false, line3Arrow: true, line4Text: "Speed", speedMB: true, thresholdKbps: 30, showLine4: false };
    setLanguage(currentSettings.language);
    populateControls();
    return {
      lang: document.documentElement.lang,
      line1Text: byId("line1Text").value,
      line2Arrow: byId("line2Arrow").checked,
      line2TextDisabled: byId("line2Text").disabled,
      line3TextDisabled: byId("line3Text").disabled,
      line4Text: byId("line4Text").value,
      line4TextDisabled: byId("line4Text").disabled,
      speedMB: byId("speedMB").checked,
      threshold: byId("thresholdKbps").value
    };
  })()`);
  check("didReceiveSettings: применены значения", applied, {
    lang: "ru",
    line1Text: "Ethernet",
    line2Arrow: false,
    line2TextDisabled: false,
    line3TextDisabled: true,
    line4Text: "Speed",
    line4TextDisabled: true,
    speedMB: true,
    threshold: "30",
  });

  // --- Фон: превью с data-URI ---
  const bgState = await api.evaluate(`(() => {
    currentSettings.background = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
    syncBackground();
    return { filled: byId("bgPreview").classList.contains("is-filled"), clearDisabled: byId("bgClear").disabled };
  })()`);
  check("превью фона заполнено, кнопка «Убрать фон» активна", bgState, { filled: true, clearDisabled: false });
  const cleared = await api.evaluate(`(() => { onBgClear(); return { bg: currentSettings.background, filled: byId("bgPreview").classList.contains("is-filled"), clearDisabled: byId("bgClear").disabled }; })()`);
  check("убрать фон: настройки и превью очищены", cleared, { bg: "", filled: false, clearDisabled: true });
});

console.log(failures === 0 ? "\nВсе тесты property inspector прошли" : `\nОшибок: ${failures}`);
process.exit(failures === 0 ? 0 : 1);
