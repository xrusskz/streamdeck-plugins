/**
 * Панель свойств (property inspector) действия «FPS Display».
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
    settingsTitle: "Настройки FPS Display",
    language: "Язык",
    languageHint: "Язык интерфейса настроек: русский или английский. По умолчанию — английский.",
    line1Title: "Первая строка",
    showLine1: "Показывать строку",
    line1Text: "Текст",
    line1Font: "Шрифт",
    line1FontSize: "Размер шрифта",
    line1Y: "Положение по вертикали",
    line1Color: "Цвет",
    line1Hint:
      "Показывать строку — скрыть или показать первую строку.\n" +
      "Текст, цвет, шрифт и размер — оформление подписи (по умолчанию «FPS»).\n" +
      "Положение по вертикали — px от верха клавиши: 0 — верх, 72 — середина, 144 — низ.",
    line2Title: "Вторая строка",
    line2Text: "Текст",
    line2TextPlaceholder: "Например: FPS:",
    line2Font: "Шрифт",
    line2FontSize: "Размер шрифта",
    line2Y: "Положение по вертикали",
    line2Color: "Цвет",
    line2Hint:
      "Значение FPS выводится целым числом; поле «Текст» — префикс перед числом (например, «FPS:»).\n" +
      "Цвет, шрифт, размер и положение по вертикали (px от верха, 0–144) настраиваются отдельно.",
    showMs: "Показывать «ms»",
    line3Title: "Третья строка",
    line3Text: "Текст",
    line3Font: "Шрифт",
    line3FontSize: "Размер шрифта",
    line3Y: "Положение по вертикали",
    line3Color: "Цвет",
    line3Hint:
      "«ms» — отдельная третья строка: свой текст, цвет, шрифт, размер и положение по вертикали (px от верха).\n" +
      "Снимите «Показывать «ms»», чтобы скрыть строку.",
    backgroundTitle: "Фон клавиши",
    bgEmpty: "Нет фона",
    bgPick: "Выбрать картинку…",
    bgClear: "Убрать фон",
    bgErrorRead: "Не удалось прочитать файл как изображение.",
    backgroundHint:
      "Форматы: PNG, JPEG, WEBP, BMP, GIF, SVG — файл масштабируется под клавишу и сохраняется в настройках. " +
      "Плагин рисует фон сам, строки остаются сверху. Можно перетащить файл на превью. " +
      "Важно: уберите пользовательскую картинку с клавиши в Stream Deck — она перекрывает изображение плагина.",
    updateTitle: "Обновление",
    updateInterval: "Интервал (сек)",
    updateIntervalHint: "Период обновления показаний: от 1 до 99 секунд. По умолчанию — 1 сек.",
    unitPx: "px",
    unitSec: "сек",
    dataSourceTitle: "Источник данных",
    processName: "Процесс игры",
    processNameHint:
      "Имя exe игры, например game.exe. Пусто — берётся активное окно, а если его нет — самый активный процесс.",
    processNamePlaceholder: "game.exe",
    helpTitle: "Помощь",
    helpText:
      "Плагин показывает текущий FPS игры в выбранной ячейке Stream Deck.\n" +
      "• Показания — живые, через PresentMon (агент запускается при входе в Windows).\n" +
      "• Первая строка — подпись (по умолчанию «FPS»): показ строки, текст, цвет, шрифт, размер, положение по вертикали в px от верха (0 — верх, 144 — низ).\n" +
      "• Вторая строка — значение целым числом (префикс задаётся полем «Текст»): цвет, шрифт, размер, положение в px от верха.\n" +
      "• Третья строка — «ms» (отключается чекбоксом «Показывать ms»): текст, цвет, шрифт, размер, положение в px от верха.\n" +
      "• Фон клавиши — картинка (PNG/JPEG/WEBP/…), хранится в настройках; строки рисуются поверх с тенью.\n" +
      "• Интервал обновления — 1–99 секунд.\n" +
      "Если показаний нет, проверьте: агент запущен (Планировщик задач → «FPSMonitor PresentMon Agent»), " +
      "игра активна, имя процесса указано верно.",
  },

  en: {
    settingsTitle: "FPS Display Settings",
    language: "Language",
    languageHint: "Settings interface language: English or Russian. Default — English.",
    line1Title: "Line 1",
    showLine1: "Show line",
    line1Text: "Text",
    line1Font: "Font",
    line1FontSize: "Font size",
    line1Y: "Vertical position",
    line1Color: "Color",
    line1Hint:
      "Show line — hide or show the first line.\n" +
      "Text, color, font and size configure the label (default \"FPS\").\n" +
      "Vertical position — px from the top of the key: 0 — top, 72 — middle, 144 — bottom.",
    line2Title: "Line 2",
    line2Text: "Text",
    line2TextPlaceholder: "e.g. FPS:",
    line2Font: "Font",
    line2FontSize: "Font size",
    line2Y: "Vertical position",
    line2Color: "Color",
    line2Hint:
      "FPS is shown as an integer; the \"Text\" field is a prefix before the number (e.g. \"FPS:\").\n" +
      "Color, font, size and vertical position (px from the top, 0–144) are configured separately.",
    showMs: "Show \"ms\"",
    line3Title: "Line 3",
    line3Text: "Text",
    line3Font: "Font",
    line3FontSize: "Font size",
    line3Y: "Vertical position",
    line3Color: "Color",
    line3Hint:
      "\"ms\" is a separate third line with its own text, color, font, size and vertical position (px from the top).\n" +
      "Uncheck \"Show ms\" to hide the line.",
    backgroundTitle: "Key background",
    bgEmpty: "No background",
    bgPick: "Choose image...",
    bgClear: "Remove background",
    bgErrorRead: "Could not read the file as an image.",
    backgroundHint:
      "Formats: PNG, JPEG, WEBP, BMP, GIF, SVG — the file is scaled to the key and stored in the settings. " +
      "The plugin draws the background itself, so the lines stay on top. You can also drag a file onto the preview. " +
      "Important: remove any custom image set on the key in Stream Deck — it overrides the plugin's image.",
    updateTitle: "Update",
    updateInterval: "Interval (s)",
    updateIntervalHint: "Reading update period: from 1 to 99 seconds. Default — 1 s.",
    unitPx: "px",
    unitSec: "sec",
    dataSourceTitle: "Data source",
    processName: "Game process",
    processNameHint:
      "Game exe name, e.g. game.exe. Empty — the active window is used, otherwise the busiest process.",
    processNamePlaceholder: "game.exe",
    helpTitle: "Help",
    helpText:
      "The plugin shows the current game FPS on a Stream Deck key.\n" +
      "• Readings are live via PresentMon (the agent starts at logon).\n" +
      "• Line 1 — label (default \"FPS\"): show line, text, color, font, size, vertical position in px from the top (0 — top, 144 — bottom).\n" +
      "• Line 2 — integer value (prefix is set by the \"Text\" field): color, font, size, position in px from the top.\n" +
      "• Line 3 — \"ms\" (disabled by the \"Show ms\" checkbox): text, color, font, size, position in px from the top.\n" +
      "• Key background — an image (PNG/JPEG/WEBP/…), stored in the settings; lines are drawn on top with a shadow.\n" +
      "• Update interval — 1–99 seconds.\n" +
      "If no readings appear, check: the agent is running (Task Scheduler → \"FPSMonitor PresentMon Agent\"), " +
      "the game is active, and the process name is correct.",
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
  processName: "",
  yOrigin: "top",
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
  updateInterval: 1,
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
      let flat = raw && typeof raw.settings === "object" ? raw.settings : raw;
      // Сохранения с yOrigin = "bottom" хранят px от низа — переводим в px от верха
      if (flat && flat.yOrigin === "bottom") {
        flat = { ...flat, yOrigin: "top" };
        for (const key of ["line1Y", "line2Y", "line3Y"]) {
          if (typeof flat[key] === "number") flat[key] = 144 - flat[key];
        }
      }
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
  byId("line1FontSize").value = currentSettings.line1FontSize ?? 24;
  byId("line1Y").value = currentSettings.line1Y ?? 16;
  byId("line2Text").value = currentSettings.line2Text ?? "";
  byId("line2Color").value = currentSettings.line2Color ?? "#00E5FF";
  byId("line2Font").value = currentSettings.line2Font ?? "Segoe UI";
  byId("line2FontSize").value = currentSettings.line2FontSize ?? 36;
  byId("line2Y").value = currentSettings.line2Y ?? 72;
  byId("showMs").checked = currentSettings.showMs ?? true;
  byId("line3Text").value = currentSettings.line3Text ?? "ms";
  byId("line3Color").value = currentSettings.line3Color ?? "#00E5FF";
  byId("line3Font").value = currentSettings.line3Font ?? "Segoe UI";
  byId("line3FontSize").value = currentSettings.line3FontSize ?? 24;
  byId("line3Y").value = currentSettings.line3Y ?? 132;
  byId("updateInterval").value = currentSettings.updateInterval ?? 1;
  byId("processName").value = currentSettings.processName ?? "";
  syncBackground();
  updateEnabledState();
}

function collectControls() {
  currentSettings.language = language;
  currentSettings.yOrigin = "top";
  currentSettings.showLine1 = byId("showLine1").checked;
  currentSettings.line1Text = byId("line1Text").value.trim();
  currentSettings.line1Color = byId("line1Color").value;
  currentSettings.line1Font = byId("line1Font").value;
  currentSettings.line1FontSize = clamp(parseInt(byId("line1FontSize").value, 10) || 24, 6, 64);
  currentSettings.line1Y = clamp(parseInt(byId("line1Y").value, 10) || 0, 0, 144);
  currentSettings.line2Text = byId("line2Text").value.trim();
  currentSettings.line2Color = byId("line2Color").value;
  currentSettings.line2Font = byId("line2Font").value;
  currentSettings.line2FontSize = clamp(parseInt(byId("line2FontSize").value, 10) || 36, 6, 64);
  currentSettings.line2Y = clamp(parseInt(byId("line2Y").value, 10) || 0, 0, 144);
  currentSettings.showMs = byId("showMs").checked;
  currentSettings.line3Text = byId("line3Text").value.trim();
  currentSettings.line3Color = byId("line3Color").value;
  currentSettings.line3Font = byId("line3Font").value;
  currentSettings.line3FontSize = clamp(parseInt(byId("line3FontSize").value, 10) || 24, 6, 64);
  currentSettings.line3Y = clamp(parseInt(byId("line3Y").value, 10) || 0, 0, 144);
  currentSettings.updateInterval = clamp(parseInt(byId("updateInterval").value, 10) || 1, 1, 99);
  currentSettings.processName = byId("processName").value.trim();
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/* ------------------------------------------------------------------ */
/* Кнопки-стрелки ▲/▼ и доступность полей скрытых строк                */
/* ------------------------------------------------------------------ */
const STEPPERS = [
  { input: "line1FontSize", inc: "line1FontSizeInc", dec: "line1FontSizeDec", min: 6, max: 64, incDelta: 1 },
  // Положение: 0 — верх; ▲ поднимает строку (Y уменьшается), ▼ опускает
  { input: "line1Y", inc: "line1YInc", dec: "line1YDec", min: 0, max: 144, incDelta: -1 },
  { input: "line2FontSize", inc: "line2FontSizeInc", dec: "line2FontSizeDec", min: 6, max: 64, incDelta: 1 },
  { input: "line2Y", inc: "line2YInc", dec: "line2YDec", min: 0, max: 144, incDelta: -1 },
  { input: "line3FontSize", inc: "line3FontSizeInc", dec: "line3FontSizeDec", min: 6, max: 64, incDelta: 1 },
  { input: "line3Y", inc: "line3YInc", dec: "line3YDec", min: 0, max: 144, incDelta: -1 },
  { input: "updateInterval", inc: "updateIntervalInc", dec: "updateIntervalDec", min: 1, max: 99, incDelta: 1 },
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

/** Поля скрытых строк (Line 1 / Line 3) отключаются и тускнеют, как в PingSWoT. */
function updateEnabledState() {
  const l1 = byId("line1Body");
  const l3 = byId("line3Body");
  const line1On = byId("showLine1").checked;
  const line3On = byId("showMs").checked;
  if (l1) {
    l1.classList.toggle("is-disabled", !line1On);
    setDisabled(l1, !line1On);
  }
  if (l3) {
    l3.classList.toggle("is-disabled", !line3On);
    setDisabled(l3, !line3On);
  }
  updateStepState();
}

/** Доступность стрелок ▲/▼: край диапазона или скрытая строка. */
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

  document.querySelectorAll("option[data-i18n-opt]").forEach((opt) => {
    const key = opt.getAttribute("data-i18n-opt");
    if (dict[key] !== undefined) opt.textContent = dict[key];
  });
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

  bind("language", "change");
  bind("showLine1", "change");
  bind("line1Text", "input");
  bind("line1Color", "input");
  bind("line1Font", "change");
  bind("line1FontSize", "input");
  bind("line1Y", "input");
  bind("line2Text", "input");
  bind("line2Color", "input");
  bind("line2Font", "change");
  bind("line2FontSize", "input");
  bind("line2Y", "input");
  bind("showMs", "change");
  bind("line3Text", "input");
  bind("line3Color", "input");
  bind("line3Font", "change");
  bind("line3FontSize", "input");
  bind("line3Y", "input");
  bind("updateInterval", "input");
  bind("processName", "input");

  // Смена языка мгновенно переводит интерфейс
  byId("language").addEventListener("change", () => {
    setLanguage(byId("language").value);
    showBgError("");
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

  // Чекбоксы скрывают/показывают строки (поля отключаются, как в PingSWoT)
  byId("showLine1").addEventListener("change", updateEnabledState);
  byId("showMs").addEventListener("change", updateEnabledState);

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
