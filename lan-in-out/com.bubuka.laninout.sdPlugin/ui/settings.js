/**
 * Панель свойств (property inspector) действия «LanInOut».
 *
 * Работает внутри Stream Deck: Stream Deck сам вызывает функцию
 * connectElgatoStreamDeckSocket(...) и инжектирует общие стили sdpi.css.
 * Настройки обмениваются по WebSocket сообщениями getSettings/setSettings.
 */

/* ------------------------------------------------------------------ */
/* Словарь переводов RU/EN                                              */
/* ------------------------------------------------------------------ */
const I18N = {
  ru: {
    settingsTitle: "Настройки LanInOut",
    language: "Язык",
    languageHint: "Язык интерфейса настроек: русский или английский. По умолчанию — английский.",
    line1Title: "1 строка — метка Lan / WiFi",
    showLine1: "Показывать строку",
    line1Text: "Надпись",
    line1Font: "Шрифт",
    line1FontSize: "Размер шрифта",
    line1Y: "Положение по вертикали",
    line1Color: "Цвет",
    line1Hint:
      "Метка сети: в режиме LAN показывается надпись (по умолчанию «Lan»), при отсутствии трафика LAN — всегда «WiFi».\n" +
      "Положение по вертикали — px от верха клавиши: 0 — верх, 72 — середина, 144 — низ.",
    line2Title: "2 строка — входящая скорость",
    line2Arrow: "Стрелка вниз вместо надписи In",
    line2Text: "Надпись",
    line2Font: "Шрифт",
    line2FontSize: "Размер шрифта",
    line2Y: "Положение по вертикали",
    line2Color: "Цвет",
    line2Hint:
      "Входящая скорость. Слева — стрелка вниз (смещена влево), а если снять чекбокс — надпись «In»; число центрируется в свободном месте справа.\n" +
      "Положение по вертикали — px от верха клавиши (0–144).",
    line3Title: "3 строка — исходящая скорость",
    line3Arrow: "Стрелка вверх вместо надписи Out",
    line3Text: "Надпись",
    line3Font: "Шрифт",
    line3FontSize: "Размер шрифта",
    line3Y: "Положение по вертикали",
    line3Color: "Цвет",
    line3Hint:
      "Исходящая скорость. Слева — стрелка вверх (смещена влево), а если снять чекбокс — надпись «Out»; число центрируется в свободном месте справа.\n" +
      "Положение по вертикали — px от верха клавиши (0–144).",
    line4Title: "4 строка — единица скорости",
    showLine4: "Показывать строку",
    line4Text: "Надпись",
    line4TextPlaceholder: "KB/s / MB/s",
    line4Font: "Шрифт",
    line4FontSize: "Размер шрифта",
    line4Y: "Положение по вертикали",
    line4Color: "Цвет",
    line4Hint:
      "Единица скорости: «KB/s» или «MB/s» по чекбоксу ниже. Если заполнить поле «Надпись», вместо единицы показывается ваш текст.\n" +
      "Чекбокс «Скорость в МБ/с»: снят — КБ/с, установлен — МБ/с (1 МБ = 1024 КБ).",
    speedMB: "Скорость в МБ/с (снят — КБ/с)",
    updateTitle: "Обновление",
    updateInterval: "Интервал (сек)",
    updateIntervalHint: "Период обновления показаний: от 1 до 100 секунд. По умолчанию — 1 сек.",
    unitPx: "px",
    unitSec: "сек",
    unitKbps: "КБ/с",
    backgroundTitle: "Фон клавиши",
    bgEmpty: "Нет фона",
    bgPick: "Выбрать картинку…",
    bgClear: "Убрать фон",
    bgErrorRead: "Не удалось прочитать файл как изображение.",
    backgroundHint:
      "Форматы: PNG, JPEG, WEBP, BMP, GIF, SVG — файл подгоняется под клавишу, перекодируется и сохраняется в настройках. " +
      "Плагин рисует фон сам, поэтому цифры всегда поверх. Файл можно перетащить на превью. " +
      "Важно: свою картинку, поставленную на клавишу в Stream Deck, нужно убрать — она перекрывает картинку плагина.",
    thresholdTitle: "Порог переключения LAN → Wi-Fi",
    thresholdKbps: "Порог (КБ/с)",
    thresholdHint:
      "Если суммарная скорость LAN (входящая + исходящая) ниже порога, плагин показывает трафик Wi-Fi и метку «WiFi».\n" +
      "По умолчанию — 10 КБ/с. При 0 переключение происходит только при полном отсутствии трафика LAN.",
    helpTitle: "Помощь",
    helpText:
      "Плагин показывает входящую и исходящую скорость интернета на клавише Stream Deck.\n" +
      "• Источник — счётчики байт сетевых адаптеров Windows: проводной LAN (Ethernet), а при отсутствии трафика LAN — Wi-Fi.\n" +
      "• 1 строка — метка «Lan» (или своя надпись) / «WiFi»: можно скрыть, задать шрифт, размер, положение и цвет.\n" +
      "• 2 строка — входящая скорость: стрелка вниз слева или надпись «In» (переключается чекбоксом), число по центру свободного места.\n" +
      "• 3 строка — исходящая скорость: стрелка вверх слева или надпись «Out», число по центру свободного места.\n" +
      "• 4 строка — единица «KB/s» / «MB/s» (или свой текст): можно скрыть; чекбокс «Скорость в МБ/с» переключает единицы.\n" +
      "• Порог LAN → Wi-Fi: если суммарная скорость LAN ниже порога (по умолчанию 10 КБ/с), показывается Wi-Fi.\n" +
      "• Фон клавиши — PNG, JPEG, WEBP, BMP, GIF, SVG; интервал обновления 1–100 с.\n" +
      "• Учитывается весь трафик сетевого адаптера, включая локальную сеть. Права администратора не нужны.",
  },

  en: {
    settingsTitle: "LanInOut Settings",
    language: "Language",
    languageHint: "Settings interface language: English or Russian. Default — English.",
    line1Title: "Line 1 — LAN / WiFi label",
    showLine1: "Show line",
    line1Text: "Text",
    line1Font: "Font",
    line1FontSize: "Font size",
    line1Y: "Vertical position",
    line1Color: "Color",
    line1Hint:
      "Network label: in LAN mode it shows your text (default \"Lan\"); when LAN traffic is absent it always shows \"WiFi\".\n" +
      "Vertical position — px from the top of the key: 0 — top, 72 — middle, 144 — bottom.",
    line2Title: "Line 2 — incoming speed",
    line2Arrow: "Down arrow instead of the In label",
    line2Text: "Label",
    line2Font: "Font",
    line2FontSize: "Font size",
    line2Y: "Vertical position",
    line2Color: "Color",
    line2Hint:
      "Incoming speed. On the left — a down arrow (shifted left), or the \"In\" label when the checkbox is unchecked; the number is centered in the free space to the right.\n" +
      "Vertical position — px from the top of the key (0–144).",
    line3Title: "Line 3 — outgoing speed",
    line3Arrow: "Up arrow instead of the Out label",
    line3Text: "Label",
    line3Font: "Font",
    line3FontSize: "Font size",
    line3Y: "Vertical position",
    line3Color: "Color",
    line3Hint:
      "Outgoing speed. On the left — an up arrow (shifted left), or the \"Out\" label when the checkbox is unchecked; the number is centered in the free space to the right.\n" +
      "Vertical position — px from the top of the key (0–144).",
    line4Title: "Line 4 — speed unit",
    showLine4: "Show line",
    line4Text: "Text",
    line4TextPlaceholder: "KB/s / MB/s",
    line4Font: "Font",
    line4FontSize: "Font size",
    line4Y: "Vertical position",
    line4Color: "Color",
    line4Hint:
      "Speed unit: \"KB/s\" or \"MB/s\" according to the checkbox below. If the \"Text\" field is filled, your text is shown instead of the unit.\n" +
      "\"Speed in MB/s\" checkbox: unchecked — KB/s, checked — MB/s (1 MB = 1024 KB).",
    speedMB: "Speed in MB/s (unchecked — KB/s)",
    updateTitle: "Update",
    updateInterval: "Interval (s)",
    updateIntervalHint: "Reading update period: from 1 to 100 seconds. Default — 1 s.",
    unitPx: "px",
    unitSec: "sec",
    unitKbps: "KB/s",
    backgroundTitle: "Key background",
    bgEmpty: "No background",
    bgPick: "Choose image...",
    bgClear: "Remove background",
    bgErrorRead: "Could not read the file as an image.",
    backgroundHint:
      "Formats: PNG, JPEG, WEBP, BMP, GIF, SVG — the file is fitted to the key, re-encoded and stored in the settings. " +
      "The plugin draws the background itself, so the numbers always stay on top. You can also drag a file onto the preview. " +
      "Important: remove any custom image set on the key in Stream Deck — it overrides the plugin's image.",
    thresholdTitle: "LAN → Wi-Fi threshold",
    thresholdKbps: "Threshold (KB/s)",
    thresholdHint:
      "When the total LAN speed (incoming + outgoing) is below the threshold, the plugin shows Wi-Fi traffic and the \"WiFi\" label.\n" +
      "Default — 10 KB/s. At 0 the plugin switches only when LAN traffic is completely absent.",
    helpTitle: "Help",
    helpText:
      "The plugin shows incoming and outgoing internet traffic on a Stream Deck key.\n" +
      "• Source: Windows network adapter byte counters — wired LAN (Ethernet), or Wi-Fi when there is no LAN traffic.\n" +
      "• Line 1 — the \"Lan\" label (or your own text) / \"WiFi\": show/hide, font, size, position and color.\n" +
      "• Line 2 — incoming speed: down arrow on the left or the \"In\" label (toggle with the checkbox), number centered in the free space.\n" +
      "• Line 3 — outgoing speed: up arrow on the left or the \"Out\" label, number centered in the free space.\n" +
      "• Line 4 — the \"KB/s\" / \"MB/s\" unit (or your own text): show/hide; the \"Speed in MB/s\" checkbox switches the units.\n" +
      "• LAN → Wi-Fi threshold: when the total LAN speed is below the threshold (default 10 KB/s), Wi-Fi is shown.\n" +
      "• Key background — PNG, JPEG, WEBP, BMP, GIF, SVG; update interval 1–100 s.\n" +
      "• All traffic of the network adapter is counted, including local network traffic. Administrator rights are not required.",
  },
};

/* ------------------------------------------------------------------ */
/* Состояние                                                           */
/* ------------------------------------------------------------------ */
let websocket = null;
// ВАЖНО: для getSettings/setSettings из property inspector контекст — это UUID
// самого инспектора (2-й аргумент connectElgatoStreamDeckSocket), а не actionInfo.context.
let actionContext = null;
let currentSettings = {};
let language = "en";

const DEFAULTS = {
  language: "en",
  showLine1: true,
  line1Text: "Lan",
  line1Color: "#FFFFFF",
  line1Font: "Segoe UI",
  line1FontSize: 20,
  line1Y: 18,
  line2Text: "In",
  line2Arrow: true,
  line2Color: "#00E5FF",
  line2Font: "Segoe UI",
  line2FontSize: 28,
  line2Y: 56,
  line3Text: "Out",
  line3Arrow: true,
  line3Color: "#FFD166",
  line3Font: "Segoe UI",
  line3FontSize: 28,
  line3Y: 90,
  showLine4: true,
  line4Text: "",
  line4Color: "#93A1B5",
  line4Font: "Segoe UI",
  line4FontSize: 18,
  line4Y: 126,
  speedMB: false,
  thresholdKbps: 10,
  updateInterval: 1,
  background: "",
};

const LIMITS = {
  fontSize: [6, 64],
  y: [0, 144],
  interval: [1, 100],
  threshold: [0, 1048576],
};

/* ------------------------------------------------------------------ */
/* Фон клавиши: data-URI картинки в настройках действия                */
/* ------------------------------------------------------------------ */
const BACKGROUND_MAX_LENGTH = 400000;
const BACKGROUND_RE = /^data:image\/(?:png|jpeg|jpg|webp);base64,[a-z0-9+/=]+$/i;
const BACKGROUND_SIZE = 144; // итоговый размер картинки (клавиша 144x144)
const MIME_BY_EXT = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  bmp: "image/bmp",
  svg: "image/svg+xml",
  ico: "image/x-icon",
  avif: "image/avif",
  tif: "image/tiff",
  tiff: "image/tiff",
};

function normalizeBackground(value) {
  if (typeof value !== "string") return "";
  const text = value.trim();
  if (!text || text.length > BACKGROUND_MAX_LENGTH) return "";
  return BACKGROUND_RE.test(text) ? text : "";
}

function tr(key) {
  const dict = I18N[language] ?? I18N.en;
  return dict[key] ?? key;
}

function sendToPlugin(command, payload) {
  if (websocket && actionContext) {
    websocket.send(
      JSON.stringify({
        event: "sendToPlugin",
        context: actionContext,
        payload: Object.assign({ command }, payload || {}),
      }),
    );
  }
}

function guessImageType(file) {
  const name = String((file && file.name) || "").toLowerCase();
  const dot = name.lastIndexOf(".");
  if (dot < 0) return "";
  return MIME_BY_EXT[name.slice(dot + 1)] || "";
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      let result = String(reader.result || "");
      if (/^data:(application\/octet-stream)?;base64,/i.test(result)) {
        const type = guessImageType(file);
        if (type) result = result.replace(/^data:[^;]*;base64,/i, `data:${type};base64,`);
      }
      resolve(result);
    };
    reader.onerror = () => reject(reader.error || new Error("read error"));
    reader.readAsDataURL(file);
  });
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("image decode error"));
    img.src = src;
  });
}

function hasTransparency(ctx, width, height) {
  const data = ctx.getImageData(0, 0, width, height).data;
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 255) return true;
  }
  return false;
}

// Property inspector может получить файл перетаскиванием: тогда FileReader не читает
// содержимое, зато в file.name бывает полный путь. Его можно отдать плагину.
function filePathFrom(file) {
  const raw = String((file && (file.name || file.webkitRelativePath)) || "");
  if (!raw) return "";
  let value = raw;
  try {
    value = decodeURIComponent(value);
  } catch {
    // не percent-кодирование — оставляем как есть
  }
  value = value.replace(/^file:\/{2,}/i, "");
  if (/^\/[a-zA-Z]:\//.test(value)) value = value.slice(1);
  const isWindowsPath = /^[a-zA-Z]:[\\/]/.test(value) || /^\\\\/.test(value);
  return isWindowsPath ? value : "";
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(reader.error || new Error("read error"));
    reader.readAsDataURL(blob);
  });
}

let pendingRead = null;

// Клик на файл: пробуем fetch с file://, иначе просим плагин прочитать путь.
async function dataUrlByPath(filePath) {
  const asUrl = filePath.replace(/\\/g, "/");
  try {
    const response = await fetch(`file:///${encodeURI(asUrl)}`);
    if (response.ok) {
      const blob = await response.blob();
      const dataUrl = await blobToDataUrl(blob);
      if (dataUrl.length > 32) return { dataUrl };
    }
  } catch {
    // fetch по file:// может быть запрещён — идём через плагин
  }

  return new Promise((resolve) => {
    pendingRead = { path: filePath, resolve, timer: null };
    pendingRead.timer = setTimeout(() => {
      const wait = pendingRead;
      pendingRead = null;
      if (wait) wait.resolve({ error: "timeout" });
    }, 5000);
    sendToPlugin("readBackground", { path: filePath });
  });
}

async function loadImageFromFile(file) {
  const filePath = filePathFrom(file);

  if (filePath) {
    const byPath = await dataUrlByPath(filePath);
    if (byPath && byPath.dataUrl) {
      return { source: await loadImage(byPath.dataUrl), objectUrl: "" };
    }
    try {
      return { source: await loadImage(await readFileAsDataUrl(file)), objectUrl: "" };
    } catch (err) {
      throw new Error(`файл недоступен (${(byPath && byPath.error) || "не прочитан"})`);
    }
  }

  try {
    return { source: await loadImage(await readFileAsDataUrl(file)), objectUrl: "" };
  } catch {
    const objectUrl = URL.createObjectURL(file);
    try {
      return { source: await loadImage(objectUrl), objectUrl };
    } catch {
      URL.revokeObjectURL(objectUrl);
      throw new Error("файл не является картинкой");
    }
  }
}

async function fileToBackground(file) {
  if (!file) throw new Error("no file");

  const loaded = await loadImageFromFile(file);
  const source = loaded.source;

  try {
    const sourceWidth = source.width || source.naturalWidth || 0;
    const sourceHeight = source.height || source.naturalHeight || 0;
    if (!sourceWidth || !sourceHeight) throw new Error("image has no size");

    const scale = Math.min(1, BACKGROUND_SIZE / Math.max(sourceWidth, sourceHeight));
    const width = Math.max(1, Math.round(sourceWidth * scale));
    const height = Math.max(1, Math.round(sourceHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(source, 0, 0, width, height);

    return hasTransparency(ctx, width, height)
      ? canvas.toDataURL("image/png")
      : canvas.toDataURL("image/jpeg", 0.85);
  } finally {
    if (loaded.objectUrl) URL.revokeObjectURL(loaded.objectUrl);
  }
}

function showBgError(message) {
  const el = document.getElementById("bgError");
  if (!el) return;
  el.textContent = message;
  el.hidden = !message;
}

function syncBackground() {
  const preview = document.getElementById("bgPreview");
  const clear = document.getElementById("bgClear");
  if (!preview) return;
  const bg = normalizeBackground(currentSettings.background);
  preview.style.backgroundImage = bg ? `url("${bg}")` : "";
  preview.classList.toggle("is-filled", Boolean(bg));
  if (clear) clear.disabled = !bg;
}

async function applyBackgroundFile(file) {
  try {
    const background = await fileToBackground(file);
    currentSettings.background = normalizeBackground(background);
    showBgError("");
    saveSettings();
    syncBackground();
  } catch (err) {
    showBgError(`${tr("bgErrorRead")} (${err && err.message})`);
  }
}

async function onBgFileChange() {
  const input = document.getElementById("bgFile");
  const file = input && input.files && input.files[0];
  if (!file) return;
  await applyBackgroundFile(file);
  if (input) input.value = "";
}

function onBgClear() {
  currentSettings.background = "";
  showBgError("");
  syncBackground();
  saveSettings();
}

/* ------------------------------------------------------------------ */
/* WebSocket-соединение с Stream Deck                                  */
/* ------------------------------------------------------------------ */
function connectElgatoStreamDeckSocket(port, pluginUUID, registerEvent, info, actionInfo) {
  // Контекст для сообщений PI = UUID инспектора (pluginUUID), не actionInfo.context
  actionContext = pluginUUID;

  websocket = new WebSocket(`ws://127.0.0.1:${port}`);

  websocket.onopen = () => {
    if (!websocket) return;
    websocket.send(JSON.stringify({ event: registerEvent, uuid: pluginUUID }));
    websocket.send(JSON.stringify({ event: "getSettings", context: actionContext }));
  };

  websocket.onmessage = (event) => {
    let message;
    try {
      message = JSON.parse(event.data);
    } catch {
      return;
    }
    if (message.event === "didReceiveSettings") {
      const raw = message.payload?.settings ?? {};
      // Совместимость: ранее сохранялось как { settings: {...} }
      const flat = raw && typeof raw.settings === "object" ? raw.settings : raw;
      currentSettings = { ...DEFAULTS, ...flat };
      currentSettings.background = normalizeBackground(currentSettings.background);
      setLanguage(currentSettings.language || "en");
      populateControls();
    }

    if (message.event === "sendToPropertyInspector") {
      const payload = message.payload || {};
      if (payload.command === "backgroundFile" && pendingRead && payload.path === pendingRead.path) {
        const wait = pendingRead;
        pendingRead = null;
        if (wait.timer) clearTimeout(wait.timer);
        wait.resolve({ dataUri: payload.dataUri || "", error: payload.error || "" });
      }
    }
  };
}

/** Отправляет текущие настройки в Stream Deck (плагин применит их). */
function saveSettings() {
  collectControls();
  if (websocket && actionContext) {
    websocket.send(
      JSON.stringify({
        event: "setSettings",
        context: actionContext,
        // По протоколу payload — это сам объект настроек (без обёртки settings)
        payload: currentSettings,
      }),
    );
  }
}

/* ------------------------------------------------------------------ */
/* Чтение/запись контролов                                              */
/* ------------------------------------------------------------------ */
const byId = (id) => document.getElementById(id);

function populateControls() {
  byId("language").value = language;
  byId("showLine1").checked = currentSettings.showLine1 !== false;
  byId("line1Text").value = currentSettings.line1Text ?? "";
  byId("line1Color").value = currentSettings.line1Color ?? "#FFFFFF";
  byId("line1Font").value = currentSettings.line1Font ?? "Segoe UI";
  byId("line1FontSize").value = currentSettings.line1FontSize ?? 20;
  byId("line1Y").value = currentSettings.line1Y ?? 18;
  byId("line2Arrow").checked = currentSettings.line2Arrow !== false;
  byId("line2Text").value = currentSettings.line2Text ?? "";
  byId("line2Color").value = currentSettings.line2Color ?? "#00E5FF";
  byId("line2Font").value = currentSettings.line2Font ?? "Segoe UI";
  byId("line2FontSize").value = currentSettings.line2FontSize ?? 28;
  byId("line2Y").value = currentSettings.line2Y ?? 56;
  byId("line3Arrow").checked = currentSettings.line3Arrow !== false;
  byId("line3Text").value = currentSettings.line3Text ?? "";
  byId("line3Color").value = currentSettings.line3Color ?? "#FFD166";
  byId("line3Font").value = currentSettings.line3Font ?? "Segoe UI";
  byId("line3FontSize").value = currentSettings.line3FontSize ?? 28;
  byId("line3Y").value = currentSettings.line3Y ?? 90;
  byId("showLine4").checked = currentSettings.showLine4 !== false;
  byId("line4Text").value = currentSettings.line4Text ?? "";
  byId("line4Color").value = currentSettings.line4Color ?? "#93A1B5";
  byId("line4Font").value = currentSettings.line4Font ?? "Segoe UI";
  byId("line4FontSize").value = currentSettings.line4FontSize ?? 18;
  byId("line4Y").value = currentSettings.line4Y ?? 126;
  byId("speedMB").checked = currentSettings.speedMB === true;
  byId("updateInterval").value = currentSettings.updateInterval ?? 1;
  byId("thresholdKbps").value = currentSettings.thresholdKbps ?? 10;
  syncBackground();
  updateEnabledState();
}

function readInt(id, fallback, limits) {
  const raw = parseInt(byId(id).value, 10);
  const value = Number.isFinite(raw) ? raw : fallback;
  return clamp(value, limits[0], limits[1]);
}

function collectControls() {
  currentSettings.language = language;
  currentSettings.showLine1 = byId("showLine1").checked;
  currentSettings.line1Text = byId("line1Text").value.trim();
  currentSettings.line1Color = byId("line1Color").value;
  currentSettings.line1Font = byId("line1Font").value;
  currentSettings.line1FontSize = readInt("line1FontSize", DEFAULTS.line1FontSize, LIMITS.fontSize);
  currentSettings.line1Y = readInt("line1Y", DEFAULTS.line1Y, LIMITS.y);
  currentSettings.line2Arrow = byId("line2Arrow").checked;
  currentSettings.line2Text = byId("line2Text").value.trim();
  currentSettings.line2Color = byId("line2Color").value;
  currentSettings.line2Font = byId("line2Font").value;
  currentSettings.line2FontSize = readInt("line2FontSize", DEFAULTS.line2FontSize, LIMITS.fontSize);
  currentSettings.line2Y = readInt("line2Y", DEFAULTS.line2Y, LIMITS.y);
  currentSettings.line3Arrow = byId("line3Arrow").checked;
  currentSettings.line3Text = byId("line3Text").value.trim();
  currentSettings.line3Color = byId("line3Color").value;
  currentSettings.line3Font = byId("line3Font").value;
  currentSettings.line3FontSize = readInt("line3FontSize", DEFAULTS.line3FontSize, LIMITS.fontSize);
  currentSettings.line3Y = readInt("line3Y", DEFAULTS.line3Y, LIMITS.y);
  currentSettings.showLine4 = byId("showLine4").checked;
  currentSettings.line4Text = byId("line4Text").value.trim();
  currentSettings.line4Color = byId("line4Color").value;
  currentSettings.line4Font = byId("line4Font").value;
  currentSettings.line4FontSize = readInt("line4FontSize", DEFAULTS.line4FontSize, LIMITS.fontSize);
  currentSettings.line4Y = readInt("line4Y", DEFAULTS.line4Y, LIMITS.y);
  currentSettings.speedMB = byId("speedMB").checked;
  currentSettings.updateInterval = readInt("updateInterval", DEFAULTS.updateInterval, LIMITS.interval);
  currentSettings.thresholdKbps = readInt("thresholdKbps", DEFAULTS.thresholdKbps, LIMITS.threshold);
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/* ------------------------------------------------------------------ */
/* Кнопки-стрелки ▲/▼ и доступность полей                              */
/* ------------------------------------------------------------------ */
const STEPPERS = [
  { input: "line1FontSize", inc: "line1FontSizeInc", dec: "line1FontSizeDec", min: 6, max: 64, incDelta: 1 },
  // Положение: 0 — верх; ▲ поднимает строку (Y уменьшается), ▼ опускает
  { input: "line1Y", inc: "line1YInc", dec: "line1YDec", min: 0, max: 144, incDelta: -1 },
  { input: "line2FontSize", inc: "line2FontSizeInc", dec: "line2FontSizeDec", min: 6, max: 64, incDelta: 1 },
  { input: "line2Y", inc: "line2YInc", dec: "line2YDec", min: 0, max: 144, incDelta: -1 },
  { input: "line3FontSize", inc: "line3FontSizeInc", dec: "line3FontSizeDec", min: 6, max: 64, incDelta: 1 },
  { input: "line3Y", inc: "line3YInc", dec: "line3YDec", min: 0, max: 144, incDelta: -1 },
  { input: "line4FontSize", inc: "line4FontSizeInc", dec: "line4FontSizeDec", min: 6, max: 64, incDelta: 1 },
  { input: "line4Y", inc: "line4YInc", dec: "line4YDec", min: 0, max: 144, incDelta: -1 },
  { input: "updateInterval", inc: "updateIntervalInc", dec: "updateIntervalDec", min: 1, max: 100, incDelta: 1 },
  { input: "thresholdKbps", inc: "thresholdKbpsInc", dec: "thresholdKbpsDec", min: 0, max: 1048576, incDelta: 1 },
];

/** Шаг значения кнопкой ▲ (incDelta) или ▼ (-incDelta) с сохранением настроек. */
function stepValue(cfg, delta) {
  const input = byId(cfg.input);
  if (!input || input.disabled) return;
  const cur = parseInt(input.value, 10);
  const base = Number.isFinite(cur) ? cur : cfg.min;
  const next = Math.min(cfg.max, Math.max(cfg.min, base + delta));
  if (next === cur) return;
  input.value = String(next);
  saveSettings();
  updateStepState();
}

function setDisabled(root, disabled) {
  if (!root) return;
  root.querySelectorAll("input, select, button").forEach((el) => {
    el.disabled = disabled;
  });
}

/** Поля скрытых строк и неактивной надписи отключаются и тускнеют. */
function updateEnabledState() {
  const line1On = byId("showLine1").checked;
  const line4On = byId("showLine4").checked;
  const l1 = byId("line1Body");
  const l4 = byId("line4Body");
  if (l1) {
    l1.classList.toggle("is-disabled", !line1On);
    setDisabled(l1, !line1On);
  }
  if (l4) {
    l4.classList.toggle("is-disabled", !line4On);
    setDisabled(l4, !line4On);
  }

  // Надпись In / Out не используется, пока выбрана стрелка
  const l2Text = byId("line2TextRow");
  const l3Text = byId("line3TextRow");
  const l2ArrowOn = byId("line2Arrow").checked;
  const l3ArrowOn = byId("line3Arrow").checked;
  if (l2Text) {
    l2Text.classList.toggle("is-disabled", l2ArrowOn);
    setDisabled(l2Text, l2ArrowOn);
  }
  if (l3Text) {
    l3Text.classList.toggle("is-disabled", l3ArrowOn);
    setDisabled(l3Text, l3ArrowOn);
  }
  updateStepState();
}

/** Доступность стрелок ▲/▼: край диапазона или отключённое поле. */
function updateStepState() {
  for (const cfg of STEPPERS) {
    const input = byId(cfg.input);
    const inc = byId(cfg.inc);
    const dec = byId(cfg.dec);
    if (!input || !inc || !dec) continue;
    const blocked = Boolean(input.closest(".is-disabled"));
    const raw = parseInt(input.value, 10);
    const val = Number.isFinite(raw) ? raw : cfg.min;
    const incDelta = cfg.incDelta ?? 1;
    // ▲ блокируется на своём краю диапазона, ▼ — на противоположном
    inc.disabled = blocked || (incDelta > 0 ? val >= cfg.max : val <= cfg.min);
    dec.disabled = blocked || (incDelta > 0 ? val <= cfg.min : val >= cfg.max);
  }
}

/* ------------------------------------------------------------------ */
/* Локализация                                                          */
/* ------------------------------------------------------------------ */
function setLanguage(lang) {
  language = lang === "ru" || lang === "en" ? lang : "en";
  document.documentElement.lang = language;
  const dict = I18N[language] ?? I18N.en;

  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (dict[key] !== undefined) el.textContent = dict[key];
  });

  document.querySelectorAll("[data-i18n-hint]").forEach((el) => {
    const key = el.getAttribute("data-i18n-hint");
    if (dict[key] !== undefined) el.textContent = dict[key];
  });

  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    const key = el.getAttribute("data-i18n-placeholder");
    if (dict[key] !== undefined) el.setAttribute("placeholder", dict[key]);
  });

  document.title = dict.settingsTitle || "LanInOut";
}

/* ------------------------------------------------------------------ */
/* События контролов                                                    */
/* ------------------------------------------------------------------ */
document.addEventListener("DOMContentLoaded", () => {
  // Показываем значения и подсказки сразу, до прихода настроек от Stream Deck
  currentSettings = { ...DEFAULTS };
  setLanguage(language);
  populateControls();

  const bind = (id, event) => {
    const el = byId(id);
    if (el) el.addEventListener(event, saveSettings);
  };

  bind("showLine1", "change");
  bind("line1Text", "input");
  bind("line1Color", "input");
  bind("line1Font", "change");
  bind("line1FontSize", "input");
  bind("line1Y", "input");
  bind("line2Arrow", "change");
  bind("line2Text", "input");
  bind("line2Color", "input");
  bind("line2Font", "change");
  bind("line2FontSize", "input");
  bind("line2Y", "input");
  bind("line3Arrow", "change");
  bind("line3Text", "input");
  bind("line3Color", "input");
  bind("line3Font", "change");
  bind("line3FontSize", "input");
  bind("line3Y", "input");
  bind("showLine4", "change");
  bind("line4Text", "input");
  bind("line4Color", "input");
  bind("line4Font", "change");
  bind("line4FontSize", "input");
  bind("line4Y", "input");
  bind("speedMB", "change");
  bind("updateInterval", "input");
  bind("thresholdKbps", "input");

  // Смена языка мгновенно переводит интерфейс и сохраняет выбор
  byId("language").addEventListener("change", () => {
    setLanguage(byId("language").value);
    showBgError("");
    saveSettings();
  });

  // Кнопки-стрелки ▲/▼ у числовых полей
  for (const cfg of STEPPERS) {
    const inc = byId(cfg.inc);
    const dec = byId(cfg.dec);
    const incDelta = cfg.incDelta ?? 1;
    if (inc) inc.addEventListener("click", () => stepValue(cfg, incDelta));
    if (dec) dec.addEventListener("click", () => stepValue(cfg, -incDelta));
    const input = byId(cfg.input);
    if (input) input.addEventListener("input", updateStepState);
  }

  // Чекбоксы скрывают/показывают строки и переключают маркер (стрелка / надпись)
  byId("showLine1").addEventListener("change", updateEnabledState);
  byId("showLine4").addEventListener("change", updateEnabledState);
  byId("line2Arrow").addEventListener("change", updateEnabledState);
  byId("line3Arrow").addEventListener("change", updateEnabledState);

  // Фон клавиши: выбор файла, сброс, перетаскивание на превью
  const bgFile = byId("bgFile");
  const bgPreview = byId("bgPreview");
  const bgClear = byId("bgClear");
  if (bgFile) bgFile.addEventListener("change", onBgFileChange);
  if (bgClear) bgClear.addEventListener("click", onBgClear);
  if (bgPreview) {
    bgPreview.addEventListener("dragover", (ev) => {
      ev.preventDefault();
      bgPreview.classList.add("is-drop");
    });
    bgPreview.addEventListener("dragleave", () => bgPreview.classList.remove("is-drop"));
    bgPreview.addEventListener("drop", async (ev) => {
      ev.preventDefault();
      bgPreview.classList.remove("is-drop");
      const file = ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0];
      if (file) await applyBackgroundFile(file);
    });
  }
});
