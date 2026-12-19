'use strict';
/*
  Property inspector плагина WoT Ping.

  ВАЖНО: список серверов, шрифты и значения по умолчанию продублированы
  из src/servers.js: инспектор работает в браузере и не может require()
  файлы плагина. При изменении правьте оба файла.
*/

const SERVERS = [
  { id: 'ru1', name: 'RU1', place: 'Москва', placeEn: 'Moscow', host: 'login.p1.tanki.su' },
  { id: 'ru2', name: 'RU2', place: 'Москва', placeEn: 'Moscow', host: 'login.p2.tanki.su' },
  { id: 'ru3', name: 'RU3', place: 'Москва (врем.)', placeEn: 'Moscow (temp.)', host: 'login.p3.tanki.su' },
  { id: 'ru4', name: 'RU4', place: 'Екатеринбург', placeEn: 'Yekaterinburg', host: 'login.p4.tanki.su' },
  { id: 'ru5', name: 'RU5', place: 'Москва (врем.)', placeEn: 'Moscow (temp.)', host: 'login.p5.tanki.su' },
  { id: 'ru6', name: 'RU6', place: 'Москва', placeEn: 'Moscow', host: 'login.p6.tanki.su' },
  { id: 'ru7', name: 'RU7', place: 'Москва', placeEn: 'Moscow', host: 'login.p7.tanki.su' },
  { id: 'ru8', name: 'RU8', place: 'Красноярск', placeEn: 'Krasnoyarsk', host: 'login.p8.tanki.su' },
  { id: 'ru9', name: 'RU9', place: 'Хабаровск', placeEn: 'Khabarovsk', host: 'login.p9.tanki.su' },
  { id: 'eu1', name: 'EU1', place: '', placeEn: '', host: 'login.p1.worldoftanks.eu' },
  { id: 'eu2', name: 'EU2', place: '', placeEn: '', host: 'login.p2.worldoftanks.eu' },
  { id: 'eu3', name: 'EU3', place: '', placeEn: '', host: 'login.p3.worldoftanks.eu' },
  { id: 'eu4', name: 'EU4', place: '', placeEn: '', host: 'login.p4.worldoftanks.eu' },
  { id: 'eu5', name: 'EU5', place: '', placeEn: '', host: 'login.p5.worldoftanks.eu' }
];

const FONTS = ['Segoe UI', 'Arial', 'Tahoma', 'Verdana', 'Trebuchet MS', 'Calibri', 'Consolas'];

// Старые имена полей (до 3.3) → новые: name* — строка 1, ping* — строка 2,
// showUnit/colors.unit — строка 3. Плюс выравнивание top/middle/bottom → Y.
const LEGACY_VALIGN_Y = {
  top: { line1Y: 8, line2Y: 40 },
  middle: { line1Y: 32, line2Y: 64 },
  bottom: { line1Y: 55, line2Y: 87 }
};

const DEFAULTS = {
  server: 'ru1',
  interval: 1,
  language: 'en',

  // строка 1 — сервер
  showLine1: true,
  line1Text: '',
  line1Font: 'Segoe UI',
  line1Size: 26,
  line1Y: 20,
  line1Color: '#e6edf5',

  // строка 2 — пинг (показывается всегда)
  line2Text: '',
  line2Font: 'Segoe UI',
  line2Size: 70,
  line2Y: 49,
  colorize: true,

  // строка 3 — «мс»
  showLine3: true,
  line3Text: '',
  line3Font: 'Segoe UI',
  line3Size: 24,
  line3Y: 114,
  line3Color: '#93a1b5',

  background: '',
  thresholds: { green: 45, yellow: 90, orange: 140 },
  colors: {
    green: '#3ddc67',
    yellow: '#f2ce3c',
    orange: '#f79a2b',
    red: '#ff5252',
    value: '#e6edf5'
  }
};

const LIMITS = {
  interval: { min: 1, max: 99 },
  fontSize: { min: 12, max: 120 },
  position: { min: 0, max: 144 },
  threshold: { min: 1, max: 6000 }
};

const LINE_TEXT_MAX = 40;

// Поля порогов: у них значение хранится не в settings[field], а в settings.thresholds.
const THRESHOLD_FIELDS = ['thresholdGreen', 'thresholdYellow', 'thresholdOrange'];

const COLOR_RE = /^#[0-9a-f]{6}$/i;

const BACKGROUND_MAX_LENGTH = 400000;
const BACKGROUND_RE = /^data:image\/(?:png|jpeg|jpg|webp);base64,[a-z0-9+/=]+$/i;
const BACKGROUND_SIZE = 144; // картинка клавиши в системе координат плагина

const I18N = {
  ru: {
    sectionServer: 'Сервер',
    labelServer: 'Сервер',
    sectionUpdate: 'Обновление',
    labelInterval: 'Период',
    unitSec: 'сек',
    hintInterval: 'Как часто обновлять пинг: 1–99 секунд. По умолчанию 1 секунда.',
    sectionLine1: 'Первая строка — сервер',
    sectionLine2: 'Вторая строка — пинг',
    sectionLine3: 'Третья строка — единица «мс»',
    labelShowLine: 'Отображать',
    labelText: 'Надпись',
    labelFont: 'Шрифт',
    labelSize: 'Размер',
    labelPosition: 'Положение',
    labelColor: 'Цвет',
    unitPx: 'px',
    unitPxShort: 'px',
    labelColorize: 'Окрашивать по порогам',
    titleMoveUp: 'Переместить строку вверх',
    titleMoveDown: 'Переместить строку вниз',
    titleSizeUp: 'Увеличить размер',
    titleSizeDown: 'Уменьшить размер',
    titleIntervalUp: 'Увеличить период',
    titleIntervalDown: 'Уменьшить период',
    titleThresholdUp: 'Увеличить порог',
    titleThresholdDown: 'Уменьшить порог',
    phServer: '(имя сервера)',
    phPing: '(пинг)',
    phUnit: '(мс)',
    hintLine1: 'Пусто — выводится имя выбранного сервера. Можно вписать свой текст (до 40 символов).',
    hintLine2: 'Пусто — выводится значение пинга. Можно вписать свою надпись (до 40 символов).',
    hintLine3: 'Пусто — выводится «мс» на русском или «ms» на английском. Можно вписать свой текст.',
    hintPosition: 'Положение — верхний край строки в пикселях от верха клавиши: 0 — самый верх, 144 — самый низ. Стрелки сдвигают строку на 1 px, число можно вписать. По горизонтали текст всегда по центру.',
    hintColorize: 'Снимите галочку, чтобы цифры пинга были одного цвета. «Недоступен» всегда красный.',
    sectionColors: 'Цвета и пороги',
    levelGreen: 'Зелёный',
    levelYellow: 'Жёлтый',
    levelOrange: 'Оранжевый',
    levelRed: 'Красный',
    upTo: 'до',
    above: 'выше',
    unitMs: 'мс',
    hintColors: 'Пороги указываются в миллисекундах и должны возрастать. Красным показывается и надпись «недоступен».',
    sectionBackground: 'Фон клавиши',
    bgEmpty: 'Нет фона',
    bgPick: 'Выбрать картинку…',
    bgClear: 'Убрать фон',
    bgErrorRead: 'Не удалось прочитать файл как картинку.',
    hintBackground: 'Картинки: PNG, JPEG, WEBP, BMP, GIF, SVG — файл подгоняется под клавишу и перекодируется, хранится в настройках. Плагин рисует фон сам, поэтому текст всегда поверх. Файл можно перетащить на превью. Важно: свою картинку, поставленную на клавишу в Stream Deck, нужно убрать — она перекрывает картинку плагина.',
    sectionLanguage: 'Язык',
    labelLanguage: 'Язык',
    hintLanguage: 'Язык подписей в этом окне, надписи «недоступен» и единицы «мс» на клавише.',
    helpTitle: 'Помощь',
    helpBody:
      '<ul>' +
      '<li>Пинг измеряется ICMP-запросом (ping.exe) до логин-сервера выбранного кластера.</li>' +
      '<li>Клавиша обновляется по таймеру; нажатие на клавишу обновляет пинг сразу.</li>' +
      '<li>«Недоступен» — сервер не ответил за 1 секунду или имя не разрешилось в DNS.</li>' +
      '<li>Цвет цифр пинга зависит от порогов из раздела «Цвета и пороги».</li>' +
      '<li>Все три строки рисует плагин в картинке клавиши: у каждой свой шрифт, размер, цвет и положение. Своя картинка на клавише их скроет — уберите её или задайте фон в настройках плагина.</li>' +
      '</ul>'
  },
  en: {
    sectionServer: 'Server',
    labelServer: 'Server',
    sectionUpdate: 'Refresh',
    labelInterval: 'Interval',
    unitSec: 'sec',
    hintInterval: 'How often to refresh the ping: 1–99 seconds. Default is 1 second.',
    sectionLine1: 'First line — server',
    sectionLine2: 'Second line — ping',
    sectionLine3: 'Third line — “ms” unit',
    labelShowLine: 'Show',
    labelText: 'Text',
    labelFont: 'Font',
    labelSize: 'Size',
    labelPosition: 'Position',
    labelColor: 'Colour',
    unitPx: 'px',
    unitPxShort: 'px',
    labelColorize: 'Colour by thresholds',
    titleMoveUp: 'Move the line up',
    titleMoveDown: 'Move the line down',
    titleSizeUp: 'Increase size',
    titleSizeDown: 'Decrease size',
    titleIntervalUp: 'Increase interval',
    titleIntervalDown: 'Decrease interval',
    titleThresholdUp: 'Increase threshold',
    titleThresholdDown: 'Decrease threshold',
    phServer: '(server name)',
    phPing: '(ping)',
    phUnit: '(ms)',
    hintLine1: 'Leave empty to show the selected server name. You can type your own text (up to 40 characters).',
    hintLine2: 'Leave empty to show the ping value. You can type your own text (up to 40 characters).',
    hintLine3: 'Leave empty to show “ms” in English or “мс” in Russian. You can type your own text.',
    hintPosition: 'Position is the top edge of the line in pixels from the top of the key: 0 is the very top, 144 is the very bottom. The arrows move the line by 1 px, you can also type a number. Horizontally the text is always centred.',
    hintColorize: 'Clear the checkbox to use one colour for the ping digits. “Unavailable” is always red.',
    sectionColors: 'Colours and thresholds',
    levelGreen: 'Green',
    levelYellow: 'Yellow',
    levelOrange: 'Orange',
    levelRed: 'Red',
    upTo: 'up to',
    above: 'above',
    unitMs: 'ms',
    hintColors: 'Thresholds are in milliseconds and must increase. Red is also used for the “unavailable” label.',
    sectionBackground: 'Key background',
    bgEmpty: 'No background',
    bgPick: 'Choose image…',
    bgClear: 'Remove background',
    bgErrorRead: 'Could not read the file as an image.',
    hintBackground: 'Formats: PNG, JPEG, WEBP, BMP, GIF, SVG — the file is scaled to the key, re-encoded and stored in the settings. The plugin draws the background itself, so the text is always on top. You can also drag a file onto the preview. Important: remove any custom image set on the key in Stream Deck — it overrides the plugin’s image.',
    sectionLanguage: 'Language',
    labelLanguage: 'Language',
    hintLanguage: 'Language of the labels in this window, of the “unavailable” label and of the “ms” unit on the key.',
    helpTitle: 'Help',
    helpBody:
      '<ul>' +
      '<li>The ping is measured with an ICMP request (ping.exe) to the login server of the selected cluster.</li>' +
      '<li>The key refreshes on a timer; pressing the key refreshes the ping immediately.</li>' +
      '<li>“Unavailable” means the server did not reply within 1 second or the name could not be resolved in DNS.</li>' +
      '<li>The colour of the ping digits depends on the thresholds from the “Colours and thresholds” section.</li>' +
      '<li>All three lines are drawn by the plugin into the key image: each has its own font, size, colour and position. A custom image set on the key hides them — remove it or set the background in the plugin settings.</li>' +
      '</ul>'
  }
};

let websocket = null;
let uuid = null;
let settings = null;

const $ = (id) => document.getElementById(id);

const el = {
  server: $('server'),
  serverDetail: $('serverDetail'),
  interval: $('interval'),
  showLine1: $('showLine1'),
  line1Body: $('line1Body'),
  line1Text: $('line1Text'),
  line1Font: $('line1Font'),
  line1Size: $('line1Size'),
  line1Y: $('line1Y'),
  line1Color: $('line1Color'),
  line2Body: $('line2Body'),
  line2Text: $('line2Text'),
  line2Font: $('line2Font'),
  line2Size: $('line2Size'),
  line2Y: $('line2Y'),
  showLine3: $('showLine3'),
  line3Body: $('line3Body'),
  line3Text: $('line3Text'),
  line3Font: $('line3Font'),
  line3Size: $('line3Size'),
  line3Y: $('line3Y'),
  line3Color: $('line3Color'),
  colorize: $('colorize'),
  valueColor: $('valueColor'),
  valueColorRow: $('valueColorRow'),
  colorsSection: $('colorsSection'),
  bgPreview: $('bgPreview'),
  bgClear: $('bgClear'),
  bgFile: $('bgFile'),
  bgError: $('bgError'),
  language: $('language'),
  colorGreen: $('colorGreen'),
  colorYellow: $('colorYellow'),
  colorOrange: $('colorOrange'),
  colorRed: $('colorRed'),
  thresholdGreen: $('thresholdGreen'),
  thresholdYellow: $('thresholdYellow'),
  thresholdOrange: $('thresholdOrange'),
  redRule: $('redRule'),
  helpBody: $('helpBody')
};

// ---------------------------------------------------------------------------
// Нормализация (повторяет src/servers.js)
// ---------------------------------------------------------------------------

function findServer(id) {
  return SERVERS.find((item) => item.id === id) || SERVERS.find((item) => item.id === DEFAULTS.server);
}

function clampInt(value, min, max, fallback) {
  const num = Number(value);
  const base = Number.isFinite(num) ? num : fallback;
  return Math.min(max, Math.max(min, Math.trunc(base)));
}

function normalizeColor(value, fallback) {
  const text = typeof value === 'string' ? value.trim() : '';
  return COLOR_RE.test(text) ? text.toLowerCase() : fallback;
}

function normalizeBackground(value) {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text || text.length > BACKGROUND_MAX_LENGTH) return '';
  return BACKGROUND_RE.test(text) ? text : '';
}

function normalizeLineText(value) {
  const text = typeof value === 'string' ? value : '';
  return text.replace(/[\r\n\t]+/g, ' ').trim().slice(0, LINE_TEXT_MAX);
}

function normalizeThresholds(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  const green = clampInt(source.green, LIMITS.threshold.min, LIMITS.threshold.max, DEFAULTS.thresholds.green);
  const yellow = clampInt(source.yellow, green + 1, LIMITS.threshold.max, DEFAULTS.thresholds.yellow);
  const orange = clampInt(source.orange, yellow + 1, LIMITS.threshold.max, DEFAULTS.thresholds.orange);
  return { green, yellow, orange };
}

function detectLanguage() {
  const lang = (navigator.language || 'ru').toLowerCase();
  return lang.startsWith('ru') ? 'ru' : 'en';
}

function firstDefined(...values) {
  for (const value of values) {
    if (value !== undefined && value !== null) return value;
  }
  return undefined;
}

function normalize(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  const colors = source.colors && typeof source.colors === 'object' ? source.colors : {};
  const language = source.language === 'ru' || source.language === 'en' ? source.language : DEFAULTS.language;

  // Настройки до 2.0 хранили один общий шрифт и размер: переносим их в строки.
  const legacyFont = FONTS.includes(source.fontFamily) ? source.fontFamily : 'Segoe UI';
  const hasLegacySize = Number.isFinite(Number(source.fontSize));
  const legacySize = (fallback) => (hasLegacySize
    ? clampInt(source.fontSize, LIMITS.fontSize.min, LIMITS.fontSize.max, fallback)
    : fallback);

  // Настройки до 3.2 хранили выравнивание top/middle/bottom на обе строки.
  const legacyY = LEGACY_VALIGN_Y[source.valign];

  const pickFont = (...values) => {
    for (const value of values) {
      if (FONTS.includes(value)) return value;
    }
    return legacyFont;
  };
  const pos = (value, fallback) => clampInt(value, LIMITS.position.min, LIMITS.position.max, fallback);
  const pickY = (legacyKey, defaultValue, ...values) => {
    const explicit = firstDefined(...values);
    if (explicit !== undefined) return pos(explicit, defaultValue);
    if (legacyY) return legacyY[legacyKey];
    return defaultValue;
  };

  return {
    server: findServer(source.server).id,
    interval: clampInt(source.interval, LIMITS.interval.min, LIMITS.interval.max, DEFAULTS.interval),
    language,

    // строка 1 — сервер
    showLine1: typeof firstDefined(source.showLine1, source.showName) === 'boolean'
      ? firstDefined(source.showLine1, source.showName)
      : DEFAULTS.showLine1,
    line1Text: normalizeLineText(firstDefined(source.line1Text, source.nameText)),
    line1Font: pickFont(source.line1Font, source.nameFontFamily),
    line1Size: clampInt(
      firstDefined(source.line1Size, source.nameFontSize),
      LIMITS.fontSize.min,
      LIMITS.fontSize.max,
      legacySize(DEFAULTS.line1Size)
    ),
    line1Y: pickY('line1Y', DEFAULTS.line1Y, source.line1Y, source.nameY),
    line1Color: normalizeColor(firstDefined(source.line1Color, source.nameColor), DEFAULTS.line1Color),

    // строка 2 — пинг
    line2Text: normalizeLineText(source.line2Text),
    line2Font: pickFont(source.line2Font, source.pingFontFamily),
    line2Size: clampInt(
      firstDefined(source.line2Size, source.pingFontSize),
      LIMITS.fontSize.min,
      LIMITS.fontSize.max,
      legacySize(DEFAULTS.line2Size)
    ),
    line2Y: pickY('line2Y', DEFAULTS.line2Y, source.line2Y, source.pingY),
    colorize: typeof source.colorize === 'boolean' ? source.colorize : DEFAULTS.colorize,

    // строка 3 — «мс»
    showLine3: typeof firstDefined(source.showLine3, source.showUnit) === 'boolean'
      ? firstDefined(source.showLine3, source.showUnit)
      : DEFAULTS.showLine3,
    line3Text: normalizeLineText(source.line3Text),
    line3Font: pickFont(source.line3Font),
    line3Size: clampInt(source.line3Size, LIMITS.fontSize.min, LIMITS.fontSize.max, DEFAULTS.line3Size),
    line3Y: pos(source.line3Y, DEFAULTS.line3Y),
    line3Color: normalizeColor(firstDefined(source.line3Color, colors.unit), DEFAULTS.line3Color),

    background: normalizeBackground(source.background),
    thresholds: normalizeThresholds(source.thresholds),
    colors: {
      green: normalizeColor(colors.green, DEFAULTS.colors.green),
      yellow: normalizeColor(colors.yellow, DEFAULTS.colors.yellow),
      orange: normalizeColor(colors.orange, DEFAULTS.colors.orange),
      red: normalizeColor(colors.red, DEFAULTS.colors.red),
      value: normalizeColor(colors.value, DEFAULTS.colors.value)
    }
  };
}

// ---------------------------------------------------------------------------
// Локализация и отрисовка интерфейса
// ---------------------------------------------------------------------------

function t(key) {
  const language = settings ? settings.language : detectLanguage();
  return I18N[language][key] || I18N.ru[key] || key;
}

function applyStaticText() {
  const language = settings ? settings.language : detectLanguage();
  document.documentElement.lang = language;
  document.querySelectorAll('[data-i18n]').forEach((node) => {
    node.textContent = t(node.getAttribute('data-i18n'));
  });
  document.querySelectorAll('[data-i18n-title]').forEach((node) => {
    node.title = t(node.getAttribute('data-i18n-title'));
  });
  el.helpBody.innerHTML = t('helpBody');

  el.line1Text.placeholder = t('phServer');
  el.line2Text.placeholder = t('phPing');
  el.line3Text.placeholder = t('phUnit');
}

function fillServerList() {
  const language = settings ? settings.language : 'ru';
  el.server.innerHTML = '';
  SERVERS.forEach((server) => {
    const place = language === 'en' ? server.placeEn : server.place;
    const option = document.createElement('option');
    option.value = server.id;
    option.textContent = place ? `${server.name} — ${place}` : server.name;
    el.server.appendChild(option);
  });
}

function fillFontList() {
  [el.line1Font, el.line2Font, el.line3Font].forEach((select) => {
    select.innerHTML = '';
    FONTS.forEach((font) => {
      const option = document.createElement('option');
      option.value = font;
      option.textContent = font;
      select.appendChild(option);
    });
  });
}

function syncUi() {
  const language = settings.language;
  el.server.value = settings.server;
  el.interval.value = String(settings.interval);

  el.showLine1.checked = settings.showLine1;
  el.line1Text.value = settings.line1Text;
  el.line1Font.value = settings.line1Font;
  el.line1Size.value = String(settings.line1Size);
  el.line1Y.value = String(settings.line1Y);
  el.line1Color.value = settings.line1Color;

  el.line2Text.value = settings.line2Text;
  el.line2Font.value = settings.line2Font;
  el.line2Size.value = String(settings.line2Size);
  el.line2Y.value = String(settings.line2Y);
  el.colorize.checked = settings.colorize;
  el.valueColor.value = settings.colors.value;

  el.showLine3.checked = settings.showLine3;
  el.line3Text.value = settings.line3Text;
  el.line3Font.value = settings.line3Font;
  el.line3Size.value = String(settings.line3Size);
  el.line3Y.value = String(settings.line3Y);
  el.line3Color.value = settings.line3Color;

  el.language.value = language;

  el.colorGreen.value = settings.colors.green;
  el.colorYellow.value = settings.colors.yellow;
  el.colorOrange.value = settings.colors.orange;
  el.colorRed.value = settings.colors.red;

  el.thresholdGreen.value = String(settings.thresholds.green);
  el.thresholdYellow.value = String(settings.thresholds.yellow);
  el.thresholdOrange.value = String(settings.thresholds.orange);

  const server = findServer(settings.server);
  const place = language === 'en' ? server.placeEn : server.place;
  el.serverDetail.textContent = place ? `${place} · ${server.host}` : server.host;

  el.redRule.textContent = `${t('above')} ${settings.thresholds.orange} ${t('unitMs')}`;

  syncBackground();

  updateEnabledState();
}

// Превью фона: картинка из настроек либо заглушка «нет фона».
function syncBackground() {
  const has = Boolean(settings.background);
  el.bgPreview.style.backgroundImage = has ? `url("${settings.background}")` : '';
  el.bgPreview.classList.toggle('is-filled', has);
  el.bgClear.disabled = !has;
}

// Какие поля активны: скрытая строка приглушает свои настройки,
// при включённой окраске по порогам не нужен цвет цифр, при выключенной —
// цвета уровней и пороги.
function updateEnabledState() {
  const showLine1 = settings.showLine1;
  const showLine3 = settings.showLine3;
  const colorize = settings.colorize;

  el.line1Body.classList.toggle('is-disabled', !showLine1);
  [el.line1Text, el.line1Font, el.line1Size, el.line1Y, el.line1Color].forEach((input) => {
    input.disabled = !showLine1;
  });
  setStepsDisabled(el.line1Body, !showLine1);

  el.line3Body.classList.toggle('is-disabled', !showLine3);
  [el.line3Text, el.line3Font, el.line3Size, el.line3Y, el.line3Color].forEach((input) => {
    input.disabled = !showLine3;
  });
  setStepsDisabled(el.line3Body, !showLine3);

  el.valueColor.disabled = colorize;
  el.valueColorRow.classList.toggle('is-disabled', colorize);

  [el.colorGreen, el.colorYellow, el.colorOrange, el.colorRed,
    el.thresholdGreen, el.thresholdYellow, el.thresholdOrange].forEach((input) => {
    input.disabled = !colorize;
  });
  setStepsDisabled(el.colorsSection, !colorize);
  el.colorsSection.classList.toggle('is-disabled', !colorize);
}

// ---------------------------------------------------------------------------
// Связь со Stream Deck
// ---------------------------------------------------------------------------

function sendToPlugin(event, payload) {
  if (!websocket || websocket.readyState !== 1) return;
  websocket.send(JSON.stringify({ event, context: uuid, payload }));
}

function save() {
  settings = normalize(settings);
  sendToPlugin('setSettings', settings);
  syncUi();
}

function applySettings(raw) {
  settings = normalize(raw);
  applyStaticText();
  fillServerList();
  syncUi();
}

// ---------------------------------------------------------------------------
// Обработчики полей
// ---------------------------------------------------------------------------

function onServerChange() {
  settings.server = el.server.value;
  save();
}

function onIntervalChange() {
  settings.interval = clampInt(el.interval.value, LIMITS.interval.min, LIMITS.interval.max, settings.interval);
  save();
}

function onShowLine1Change() {
  settings.showLine1 = el.showLine1.checked;
  save();
}

function onShowLine3Change() {
  settings.showLine3 = el.showLine3.checked;
  save();
}

// Поля трёх строк строятся одинаково: line{N}{Text,Font,Size,Y,Color}.
function bindLine(n, colorField) {
  const text = el[`line${n}Text`];
  const font = el[`line${n}Font`];
  const size = el[`line${n}Size`];
  const y = el[`line${n}Y`];
  const color = el[`line${n}Color`];

  const onText = () => { settings[`line${n}Text`] = normalizeLineText(text.value); save(); };
  const onFont = () => { settings[`line${n}Font`] = font.value; save(); };
  const onSize = () => {
    settings[`line${n}Size`] = clampInt(size.value, LIMITS.fontSize.min, LIMITS.fontSize.max, settings[`line${n}Size`]);
    save();
  };
  const onY = () => {
    settings[`line${n}Y`] = clampInt(y.value, LIMITS.position.min, LIMITS.position.max, settings[`line${n}Y`]);
    save();
  };

  text.addEventListener('change', onText);
  text.addEventListener('blur', onText);
  font.addEventListener('change', onFont);
  size.addEventListener('change', onSize);
  size.addEventListener('blur', onSize);
  y.addEventListener('change', onY);
  y.addEventListener('blur', onY);

  if (color) {
    color.addEventListener('change', () => {
      settings[colorField] = normalizeColor(color.value, settings[colorField]);
      save();
    });
  }
}

// Стрелки ▲/▼ внутри строки приглушаются вместе с полем скрытой строки.
function setStepsDisabled(scope, disabled) {
  if (!scope) return;
  scope.querySelectorAll('.step-btn').forEach((button) => {
    button.disabled = disabled;
  });
}

// Стрелки шага у числовых полей: шаг берётся из step/min/max самого поля.
// У положения ▲ — вверх (меньше Y), ▼ — вниз; у размеров и периода ▲ — больше.
function onStepClick(event) {
  const button = event.currentTarget;
  if (button.disabled) return;
  const input = el[button.getAttribute('data-stepper')];
  const dir = Number(button.getAttribute('data-dir')) || 0;
  if (!input) return;

  const field = input.id;
  const min = Number.isFinite(Number(input.min)) ? Number(input.min) : LIMITS.position.min;
  const max = Number.isFinite(Number(input.max)) ? Number(input.max) : LIMITS.position.max;
  const step = Number(input.step) > 0 ? Number(input.step) : 1;

  if (THRESHOLD_FIELDS.includes(field)) {
    // Пороги живут в settings.thresholds и обязаны возрастать: значение поля
    // меняем и отдаём onThresholdChange, он нормализует порядок и сохраняет.
    const current = Number(input.value);
    const base = Number.isFinite(current) ? current : min;
    input.value = String(clampInt(base + dir * step, min, max, base));
    onThresholdChange();
    return;
  }

  const current = Number(settings[field]);
  const base = Number.isFinite(current) ? current : min;
  settings[field] = clampInt(base + dir * step, min, max, base);
  save();
}

function onColorizeChange() {
  settings.colorize = el.colorize.checked;
  save();
}

function onColorChange() {
  settings.colors = {
    green: normalizeColor(el.colorGreen.value, settings.colors.green),
    yellow: normalizeColor(el.colorYellow.value, settings.colors.yellow),
    orange: normalizeColor(el.colorOrange.value, settings.colors.orange),
    red: normalizeColor(el.colorRed.value, settings.colors.red),
    value: normalizeColor(el.valueColor.value, settings.colors.value)
  };
  save();
}

function onThresholdChange() {
  // порядок порогов восстанавливается автоматически: зелёный < жёлтый < оранжевый
  settings.thresholds = normalizeThresholds({
    green: el.thresholdGreen.value,
    yellow: el.thresholdYellow.value,
    orange: el.thresholdOrange.value
  });
  save();
}

function onLanguageChange() {
  settings.language = el.language.value === 'en' ? 'en' : 'ru';
  applyStaticText();
  fillServerList();
  save();
}

// Фон клавиши: читаем файл, ужимаем до размера клавиши и сохраняем как data-URI.
// PNG оставляем только там, где есть прозрачность (иконки), фотографии жмём
// в JPEG — иначе настройки и трафик раздуваются.
const MIME_BY_EXT = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  bmp: 'image/bmp',
  svg: 'image/svg+xml',
  ico: 'image/x-icon',
  avif: 'image/avif',
  tif: 'image/tiff',
  tiff: 'image/tiff'
};

// Диалог выбора файла в Stream Deck отдаёт файл с пустым MIME-типом, из-за чего
// FileReader собирает data-URI вида data:application/octet-stream;base64,…
// PNG и JPEG декодируются по содержимому, а вот SVG — нет, поэтому тип
// подставляем по расширению имени файла.
function guessImageType(file) {
  const name = String((file && file.name) || '').toLowerCase();
  const dot = name.lastIndexOf('.');
  if (dot < 0) return '';
  return MIME_BY_EXT[name.slice(dot + 1)] || '';
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      let result = String(reader.result || '');
      if (/^data:(application\/octet-stream)?;base64,/i.test(result)) {
        const type = guessImageType(file);
        if (type) result = result.replace(/^data:[^;]*;base64,/i, `data:${type};base64,`);
      }
      resolve(result);
    };
    reader.onerror = () => reject(reader.error || new Error('read error'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('image decode error'));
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

// Движок property inspector отдаёт содержимое выбранного файла не всегда:
// FileReader падает с NotFoundError. Зато в file.name лежит путь к файлу
// (так делает и официальный Key Creator), а если и это не сработает — файл
// прочитает сам плагин по этому пути.
function filePathFrom(file) {
  const raw = String((file && (file.name || file.webkitRelativePath)) || '');
  if (!raw) return '';
  let value = raw;
  try {
    value = decodeURIComponent(value);
  } catch (err) {
    // имя пришло не в percent-кодировке — оставляем как есть
  }
  value = value.replace(/^file:\/{2,}/i, '');
  if (/^\/[a-zA-Z]:\//.test(value)) value = value.slice(1); // /C:/... → C:/...
  const isWindowsPath = /^[a-zA-Z]:[\\/]/.test(value) || /^\\\\/.test(value);
  return isWindowsPath ? value : '';
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error || new Error('read error'));
    reader.readAsDataURL(blob);
  });
}

let pendingRead = null;

// Путь → байты: сначала пробуем прочитать картинку прямо в инспекторе
// (файл:// доступен странице), затем — через плагин.
async function dataUrlByPath(filePath) {
  const asUrl = filePath.replace(/\\/g, '/');
  try {
    const response = await fetch(`file:///${encodeURI(asUrl)}`);
    if (response.ok) {
      const blob = await response.blob();
      const dataUrl = await blobToDataUrl(blob);
      if (dataUrl.length > 32) return { dataUrl };
    }
  } catch (err) {
    console.warn('[WoT Ping] fetch по пути не сработал:', err && err.message);
  }

  return new Promise((resolve) => {
    pendingRead = { path: filePath, resolve, timer: null };
    pendingRead.timer = setTimeout(() => {
      const wait = pendingRead;
      pendingRead = null;
      if (wait) wait.resolve({ error: 'timeout' });
    }, 5000);
    sendToPlugin('readBackground', { path: filePath });
  });
}

async function loadImageFromFile(file) {
  const filePath = filePathFrom(file);

  // 1. путь к файлу: fetch в инспекторе либо чтение плагином
  if (filePath) {
    const byPath = await dataUrlByPath(filePath);
    if (byPath && byPath.dataUrl) {
      return { source: await loadImage(byPath.dataUrl), objectUrl: '' };
    }
    // 2. путь есть, но прочитать не удалось: содержимое через сам File
    try {
      return { source: await loadImage(await readFileAsDataUrl(file)), objectUrl: '' };
    } catch (err) {
      throw new Error(`файл недоступен движку (${byPath && byPath.error ? byPath.error : 'нет доступа'})`);
    }
  }

  // 3. обычное чтение содержимого файла
  try {
    return { source: await loadImage(await readFileAsDataUrl(file)), objectUrl: '' };
  } catch (err) {
    // 4. объектный URL — последняя попытка поднять файл заново
    const objectUrl = URL.createObjectURL(file);
    try {
      return { source: await loadImage(objectUrl), objectUrl };
    } catch (err2) {
      URL.revokeObjectURL(objectUrl);
      throw new Error('файл недоступен движку, перетащите его в окно настроек');
    }
  }
}

async function fileToBackground(file) {
  if (!file) {
    throw new Error('no file');
  }

  // Тип файла не проверяем: диалог выбора отдаёт «пустой» тип или
  // application/octet-stream. Настоящая проверка — попытка декодировать картинку.
  const loaded = await loadImageFromFile(file);
  const source = loaded.source;

  try {
    const sourceWidth = source.width || source.naturalWidth || 0;
    const sourceHeight = source.height || source.naturalHeight || 0;
    if (!sourceWidth || !sourceHeight) {
      throw new Error('image has no size');
    }

    const scale = Math.min(1, BACKGROUND_SIZE / Math.max(sourceWidth, sourceHeight));
    const width = Math.max(1, Math.round(sourceWidth * scale));
    const height = Math.max(1, Math.round(sourceHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, 0, 0, width, height);

    return hasTransparency(ctx, width, height)
      ? canvas.toDataURL('image/png')
      : canvas.toDataURL('image/jpeg', 0.85);
  } finally {
    if (loaded.objectUrl) URL.revokeObjectURL(loaded.objectUrl);
  }
}

function showBgError(message) {
  el.bgError.textContent = message;
  el.bgError.hidden = !message;
}

async function applyBackgroundFile(file) {
  try {
    const background = await fileToBackground(file);
    settings.background = background;
    showBgError('');
    save();
  } catch (err) {
    showBgError(`${t('bgErrorRead')} (${err && err.message})`);
    console.warn('[WoT Ping] background:', err && err.message);
  }
}

async function onBgFileChange() {
  const file = el.bgFile.files && el.bgFile.files[0];
  if (!file) return;
  // Значение поля сбрасываем только после чтения: если сбросить раньше,
  // движок Stream Deck отпускает файл и FileReader падает с NotFoundError.
  // Сброс после нужен, чтобы тот же файл можно было выбрать повторно.
  await applyBackgroundFile(file);
  el.bgFile.value = '';
}

function onBgClear() {
  settings.background = '';
  showBgError('');
  save();
}

function onBgDragOver(event) {
  event.preventDefault();
  el.bgPreview.classList.add('is-drop');
}

function onBgDragLeave() {
  el.bgPreview.classList.remove('is-drop');
}

function onBgDrop(event) {
  event.preventDefault();
  el.bgPreview.classList.remove('is-drop');
  const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
  if (file) applyBackgroundFile(file);
}

// ---------------------------------------------------------------------------
// Подключение
// ---------------------------------------------------------------------------

function connectElgatoStreamDeckSocket(inPort, inPropertyInspectorUUID, inRegisterEvent) {
  uuid = inPropertyInspectorUUID;
  websocket = new WebSocket('ws://127.0.0.1:' + inPort);

  websocket.onopen = () => {
    websocket.send(JSON.stringify({ event: inRegisterEvent, uuid }));
    sendToPlugin('getSettings', undefined);
  };

  websocket.onmessage = (event) => {
    let message;
    try {
      message = JSON.parse(event.data);
    } catch (err) {
      return;
    }
    if (message.event === 'didReceiveSettings') {
      applySettings(message.payload && message.payload.settings);
    } else if (message.event === 'sendToPropertyInspector') {
      onPluginMessage(message.payload);
    }
  };
}

// Ответ плагина на запрос чтения файла фона.
function onPluginMessage(payload) {
  if (!payload || payload.command !== 'backgroundFile' || !pendingRead) return;
  const wait = pendingRead;
  pendingRead = null;
  clearTimeout(wait.timer);
  wait.resolve({ dataUrl: payload.dataUri || '', error: payload.error || '' });
}

// значения по умолчанию до получения настроек от плагина
settings = normalize({});
applyStaticText();
fillFontList();
fillServerList();
syncUi();

el.server.addEventListener('change', onServerChange);
el.interval.addEventListener('change', onIntervalChange);
el.interval.addEventListener('blur', onIntervalChange);
el.showLine1.addEventListener('change', onShowLine1Change);
el.showLine3.addEventListener('change', onShowLine3Change);
bindLine(1, 'line1Color');
bindLine(2);
bindLine(3, 'line3Color');
el.colorize.addEventListener('change', onColorizeChange);
el.language.addEventListener('change', onLanguageChange);
el.bgFile.addEventListener('change', onBgFileChange);
el.bgClear.addEventListener('click', onBgClear);
el.bgPreview.addEventListener('dragover', onBgDragOver);
el.bgPreview.addEventListener('dragleave', onBgDragLeave);
el.bgPreview.addEventListener('drop', onBgDrop);
document.querySelectorAll('.step-btn').forEach((button) => {
  button.addEventListener('click', onStepClick);
});
[el.colorGreen, el.colorYellow, el.colorOrange, el.colorRed, el.valueColor].forEach((input) => {
  input.addEventListener('change', onColorChange);
});
[el.thresholdGreen, el.thresholdYellow, el.thresholdOrange].forEach((input) => {
  input.addEventListener('change', onThresholdChange);
  input.addEventListener('blur', onThresholdChange);
});

// Stream Deck вызывает эту функцию глобально после загрузки страницы
window.connectElgatoStreamDeckSocket = connectElgatoStreamDeckSocket;
