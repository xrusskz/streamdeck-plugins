'use strict';
/*
  Property inspector плагина PingSWoT.

  ВАЖНО: список серверов, шрифты и значения по умолчанию продублированы
  из bin/servers.js: инспектор работает в браузере и не может require()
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

const DEFAULTS = {
  server: 'ru1',
  interval: 1,
  language: 'en',

  // вторая строка — надпись (по умолчанию имя сервера)
  showName: true,
  nameText: '',
  nameFontFamily: 'Segoe UI',
  nameFontSize: 26,
  nameColor: '#e6edf5',

  // третья строка — пинг (показывается всегда)
  pingFontFamily: 'Segoe UI',
  pingFontSize: 56,
  showUnit: true,
  colorize: true,

  // четвёртая строка — игроки (онлайн сервера)
  playersFontFamily: 'Segoe UI',
  playersFontSize: 24,
  playersColor: '#8fd3ff',

  // положение строк по вертикали: px от верха клавиши; null — авто
  nameY: 27,
  pingY: 74,
  playersY: 117,

  background: '',
  thresholds: { green: 45, yellow: 90, orange: 140 },
  colors: {
    green: '#3ddc67',
    yellow: '#f2ce3c',
    orange: '#f79a2b',
    red: '#ff5252',
    unit: '#93a1b5',
    value: '#e6edf5'
  }
};

const LIMITS = {
  interval: { min: 1, max: 99 },
  fontSize: { min: 12, max: 120 },
  threshold: { min: 1, max: 6000 },
  position: { min: 0, max: 144 }
};

const NAME_TEXT_MAX = 40;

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
    sectionTitle: 'Первая строка',
    titleInfo: 'Штатный заголовок клавиши (Title). По умолчанию выключен — включается галочкой «Title» в приложении Stream Deck, там же задаются его шрифт, размер и цвет. Если вторая строка показывает имя сервера, заголовок остаётся пустым, чтобы имя не дублировалось; впишите свой текст во вторую строку, если нужны обе.',
    sectionName: 'Вторая строка — надпись',
    labelNameText: 'Текст',
    labelNameColor: 'Цвет',
    labelShowName: 'Показывать строку',
    hintName: 'Пустое поле — выводится имя выбранного сервера. Можно вписать свой текст (до 40 символов).',
    sectionPing: 'Третья строка — пинг',
    sectionPlayers: 'Четвёртая строка — игроки',
    labelPlayersColor: 'Цвет цифр',
    hintPlayers: 'Онлайн выбранного сервера по данным wgstatus.com (api.wgstatus.com). Обновляется раз в 15 секунд; пока данных нет — выводится прочерк.',
    labelLinePosition: 'Положение',
    titleMoveUp: 'Переместить строку вверх',
    titleMoveDown: 'Переместить строку вниз',
    titleSizeUp: 'Увеличить размер',
    titleSizeDown: 'Уменьшить размер',
    titleIntervalUp: 'Увеличить период',
    titleIntervalDown: 'Уменьшить период',
    titleThresholdUp: 'Увеличить порог',
    titleThresholdDown: 'Уменьшить порог',
    labelFont: 'Шрифт',
    labelSize: 'Размер',
    unitPx: 'px',
    labelUnit: 'Показывать «мс»',
    labelColorize: 'Окрашивать по порогам',
    labelValueColor: 'Цвет цифр',
    hintPing: 'Шрифт и размер цифр пинга. Если строки не помещаются, обе уменьшаются автоматически.',
    hintColorize: 'Снимите галочку, чтобы все цифры были одного цвета. «Недоступен» всегда красный.',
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
    hintBackground: 'Картинки: PNG, JPEG, WEBP, BMP, GIF, SVG — файл подгоняется под клавишу и перекодируется, хранится в настройках. Плагин рисует фон сам, поэтому цифры всегда поверх. Файл можно перетащить на превью. Важно: свою картинку, поставленную на клавишу в Stream Deck, нужно убрать — она перекрывает картинку плагина.',
    sectionLanguage: 'Язык',
    labelLanguage: 'Язык',
    hintLanguage: 'Язык подписей в этом окне и надписи «недоступен» на клавише.',
    helpTitle: 'Помощь',
    helpBody:
      '<ul>' +
      '<li>Пинг измеряется ICMP-запросом (ping.exe) до логин-сервера выбранного кластера.</li>' +
      '<li>Клавиша обновляется по таймеру; нажатие на клавишу обновляет пинг сразу.</li>' +
      '<li>«Недоступен» — сервер не ответил за 1 секунду или имя не разрешилось в DNS.</li>' +
      '<li>Цвет цифр зависит от порогов из раздела «Цвета и пороги».</li>' +
      '<li>Первая строка — штатный заголовок Stream Deck; он выключен по умолчанию, шрифт заголовка настраивается в приложении.</li>' +
      '<li>Вторую и третью строки рисует плагин в картинке клавиши, поэтому своя картинка на клавише их скроет — уберите её или задайте фон в настройках плагина.</li>' +
      '</ul>'
  },
  en: {
    sectionServer: 'Server',
    labelServer: 'Server',
    sectionUpdate: 'Refresh',
    labelInterval: 'Interval',
    unitSec: 'sec',
    hintInterval: 'How often to refresh the ping: 1–99 seconds. Default is 1 second.',
    sectionTitle: 'First line',
    titleInfo: 'The native key title (Title). It is off by default — enable it with the “Title” checkbox in the Stream Deck app, where its font, size and colour are also configured. While the second line shows the server name, the title stays empty so the name is not duplicated; type your own text in the second line if you want both.',
    sectionName: 'Second line — caption',
    labelNameText: 'Text',
    labelNameColor: 'Colour',
    labelShowName: 'Show the line',
    hintName: 'Leave empty to show the selected server name. You can type your own text (up to 40 characters).',
    sectionPing: 'Third line — ping',
    sectionPlayers: 'Fourth line — players',
    labelPlayersColor: 'Digit colour',
    hintPlayers: 'Online of the selected server from wgstatus.com (api.wgstatus.com). Refreshed every 15 seconds; a dash is shown while data is unavailable.',
    labelLinePosition: 'Position',
    titleMoveUp: 'Move the line up',
    titleMoveDown: 'Move the line down',
    titleSizeUp: 'Increase size',
    titleSizeDown: 'Decrease size',
    titleIntervalUp: 'Increase interval',
    titleIntervalDown: 'Decrease interval',
    titleThresholdUp: 'Increase threshold',
    titleThresholdDown: 'Decrease threshold',
    labelFont: 'Font',
    labelSize: 'Size',
    unitPx: 'px',
    labelUnit: 'Show “ms”',
    labelColorize: 'Colour by thresholds',
    labelValueColor: 'Digit colour',
    hintPing: 'Font and size of the ping digits. If the lines do not fit, both are reduced automatically.',
    hintColorize: 'Clear the checkbox to use one colour for all digits. “Unavailable” is always red.',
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
    hintBackground: 'Formats: PNG, JPEG, WEBP, BMP, GIF, SVG — the file is scaled to the key, re-encoded and stored in the settings. The plugin draws the background itself, so the digits are always on top. You can also drag a file onto the preview. Important: remove any custom image set on the key in Stream Deck — it overrides the plugin’s image.',
    sectionLanguage: 'Language',
    labelLanguage: 'Language',
    hintLanguage: 'Language of the labels in this window and of the “unavailable” label on the key.',
    helpTitle: 'Help',
    helpBody:
      '<ul>' +
      '<li>The ping is measured with an ICMP request (ping.exe) to the login server of the selected cluster.</li>' +
      '<li>The key refreshes on a timer; pressing the key refreshes the ping immediately.</li>' +
      '<li>“Unavailable” means the server did not reply within 1 second or the name could not be resolved in DNS.</li>' +
      '<li>The colour of the digits depends on the thresholds from the “Colours and thresholds” section.</li>' +
      '<li>The first line is the native Stream Deck title; it is off by default and its font is configured in the app, not here.</li>' +
      '<li>The second and third lines are drawn by the plugin into the key image, so a custom image set on the key would hide them — remove it or set the background in the plugin settings.</li>' +
      '</ul>'
  }
};

let websocket = null;
let uuid = null;
let settings = null;

const el = {
  server: document.getElementById('server'),
  serverDetail: document.getElementById('serverDetail'),
  interval: document.getElementById('interval'),
  showName: document.getElementById('showName'),
  nameOnly: document.getElementById('nameOnly'),
  nameText: document.getElementById('nameText'),
  nameFontFamily: document.getElementById('nameFontFamily'),
  nameFontSize: document.getElementById('nameFontSize'),
  nameFontSizeInc: document.getElementById('nameFontSizeInc'),
  nameFontSizeDec: document.getElementById('nameFontSizeDec'),
  nameColor: document.getElementById('nameColor'),
  pingOnly: document.getElementById('pingOnly'),
  pingFontFamily: document.getElementById('pingFontFamily'),
  pingFontSize: document.getElementById('pingFontSize'),
  pingFontSizeInc: document.getElementById('pingFontSizeInc'),
  pingFontSizeDec: document.getElementById('pingFontSizeDec'),
  playersFontFamily: document.getElementById('playersFontFamily'),
  playersFontSize: document.getElementById('playersFontSize'),
  playersFontSizeInc: document.getElementById('playersFontSizeInc'),
  playersFontSizeDec: document.getElementById('playersFontSizeDec'),
  playersColor: document.getElementById('playersColor'),
  nameY: document.getElementById('nameY'),
  pingY: document.getElementById('pingY'),
  playersY: document.getElementById('playersY'),
  nameYDec: document.getElementById('nameYDec'),
  nameYInc: document.getElementById('nameYInc'),
  pingYDec: document.getElementById('pingYDec'),
  pingYInc: document.getElementById('pingYInc'),
  playersYDec: document.getElementById('playersYDec'),
  playersYInc: document.getElementById('playersYInc'),
  intervalInc: document.getElementById('intervalInc'),
  intervalDec: document.getElementById('intervalDec'),
  showUnit: document.getElementById('showUnit'),
  colorize: document.getElementById('colorize'),
  valueColor: document.getElementById('valueColor'),
  valueColorRow: document.getElementById('valueColorRow'),
  colorsSection: document.getElementById('colorsSection'),
  bgPreview: document.getElementById('bgPreview'),
  bgClear: document.getElementById('bgClear'),
  bgFile: document.getElementById('bgFile'),
  bgError: document.getElementById('bgError'),
  language: document.getElementById('language'),
  colorGreen: document.getElementById('colorGreen'),
  colorYellow: document.getElementById('colorYellow'),
  colorOrange: document.getElementById('colorOrange'),
  colorRed: document.getElementById('colorRed'),
  thresholdGreen: document.getElementById('thresholdGreen'),
  thresholdYellow: document.getElementById('thresholdYellow'),
  thresholdOrange: document.getElementById('thresholdOrange'),
  thresholdGreenInc: document.getElementById('thresholdGreenInc'),
  thresholdGreenDec: document.getElementById('thresholdGreenDec'),
  thresholdYellowInc: document.getElementById('thresholdYellowInc'),
  thresholdYellowDec: document.getElementById('thresholdYellowDec'),
  thresholdOrangeInc: document.getElementById('thresholdOrangeInc'),
  thresholdOrangeDec: document.getElementById('thresholdOrangeDec'),
  redRule: document.getElementById('redRule'),
  helpBody: document.getElementById('helpBody')
};

// ---------------------------------------------------------------------------
// Нормализация (повторяет bin/servers.js)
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

function normalizeNameText(value) {
  const text = typeof value === 'string' ? value : '';
  return text.replace(/[\r\n\t]+/g, ' ').trim().slice(0, NAME_TEXT_MAX);
}

// Положение строки по вертикали: число 0–144 либо null (авто-раскладка).
// undefined (ключ не сохранён) — значение по умолчанию для новой клавиши.
function normalizeLineY(value, fallback = null) {
  if (value === undefined) return fallback;
  if (value === null || value === '') return null;
  const num = Number(value);
  if (!Number.isFinite(num)) return null;
  return Math.min(144, Math.max(0, Math.round(num)));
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

function normalize(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  const colors = source.colors && typeof source.colors === 'object' ? source.colors : {};
  const language = source.language === 'ru' || source.language === 'en' ? source.language : DEFAULTS.language;

  // шрифт и размер из настроек версии 1.x переносим в обе нижние строки
  const legacyFont = FONTS.includes(source.fontFamily) ? source.fontFamily : DEFAULTS.nameFontFamily;
  const hasLegacySize = Number.isFinite(Number(source.fontSize));
  const legacySize = (fallback) => (hasLegacySize
    ? clampInt(source.fontSize, LIMITS.fontSize.min, LIMITS.fontSize.max, fallback)
    : fallback);

  return {
    server: findServer(source.server).id,
    interval: clampInt(source.interval, LIMITS.interval.min, LIMITS.interval.max, DEFAULTS.interval),
    language,

    // Настройки версии 1.x хранили один шрифт и размер на всё: переносим их
    // в обе строки, чтобы уже настроенные клавиши не поменяли вид.
    showName: typeof source.showName === 'boolean' ? source.showName : DEFAULTS.showName,
    nameText: normalizeNameText(source.nameText),
    nameFontFamily: FONTS.includes(source.nameFontFamily) ? source.nameFontFamily : legacyFont,
    nameFontSize: clampInt(source.nameFontSize, LIMITS.fontSize.min, LIMITS.fontSize.max, legacySize(DEFAULTS.nameFontSize)),
    nameColor: normalizeColor(source.nameColor, DEFAULTS.nameColor),

    pingFontFamily: FONTS.includes(source.pingFontFamily) ? source.pingFontFamily : legacyFont,
    pingFontSize: clampInt(source.pingFontSize, LIMITS.fontSize.min, LIMITS.fontSize.max, legacySize(DEFAULTS.pingFontSize)),
    showUnit: typeof source.showUnit === 'boolean' ? source.showUnit : DEFAULTS.showUnit,
    colorize: typeof source.colorize === 'boolean' ? source.colorize : DEFAULTS.colorize,

    // четвёртая строка — игроки
    playersFontFamily: FONTS.includes(source.playersFontFamily) ? source.playersFontFamily : legacyFont,
    playersFontSize: clampInt(source.playersFontSize, LIMITS.fontSize.min, LIMITS.fontSize.max, legacySize(DEFAULTS.playersFontSize)),
    playersColor: normalizeColor(source.playersColor, DEFAULTS.playersColor),

    nameY: normalizeLineY(source.nameY, DEFAULTS.nameY),
    pingY: normalizeLineY(source.pingY, DEFAULTS.pingY),
    playersY: normalizeLineY(source.playersY, DEFAULTS.playersY),

    background: normalizeBackground(source.background),
    thresholds: normalizeThresholds(source.thresholds),
    colors: {
      green: normalizeColor(colors.green, DEFAULTS.colors.green),
      yellow: normalizeColor(colors.yellow, DEFAULTS.colors.yellow),
      orange: normalizeColor(colors.orange, DEFAULTS.colors.orange),
      red: normalizeColor(colors.red, DEFAULTS.colors.red),
      unit: normalizeColor(colors.unit, DEFAULTS.colors.unit),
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
  // Всплывающие подсказки кнопок (например, стрелки положения строки).
  document.querySelectorAll('[data-i18n-title]').forEach((node) => {
    node.title = t(node.getAttribute('data-i18n-title'));
  });
  el.helpBody.innerHTML = t('helpBody');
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
  [el.nameFontFamily, el.pingFontFamily, el.playersFontFamily].forEach((select) => {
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
  el.showName.checked = settings.showName;
  el.nameText.value = settings.nameText;
  el.nameText.placeholder = settings.language === 'en' ? '(server name)' : '(имя сервера)';
  el.nameFontFamily.value = settings.nameFontFamily;
  el.nameFontSize.value = String(settings.nameFontSize);
  el.nameColor.value = settings.nameColor;
  el.pingFontFamily.value = settings.pingFontFamily;
  el.pingFontSize.value = String(settings.pingFontSize);
  el.playersFontFamily.value = settings.playersFontFamily;
  el.playersFontSize.value = String(settings.playersFontSize);
  el.playersColor.value = settings.playersColor;
  syncLineY();
  el.showUnit.checked = settings.showUnit;
  el.colorize.checked = settings.colorize;
  el.valueColor.value = settings.colors.value;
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
  syncLineY();

  updateEnabledState();
}

// Поля положения строки: пустое значение — авто-раскладка. В пустом поле
// серым показывается авто-значение, от которого начнут работать стрелки.
function syncLineY() {
  const auto = autoLineTops();
  ['nameY', 'pingY', 'playersY'].forEach((key) => {
    const value = settings[key];
    el[key].value = value === null || value === undefined ? '' : String(value);
    el[key].placeholder = String(Math.round(auto[key]));
  });
}

// Повторяет блочную раскладку из src/key.js (заголовок Title выключен):
// возвращает верх каждой строки в пикселях, если для неё не задана своя Y.
const LINE_ASCENT = 1.08;
const LINE_DESCENT = 0.25;
const LINE_GAP = 6;
const LINE_AREA_TOP = 8;
const LINE_AREA_BOTTOM = 144 - 6;
const LINE_MAX_WIDTH = 132;

function textWidthEm(text) {
  let em = 0;
  for (const char of String(text)) {
    if (char === ' ') em += 0.3;
    else if (/[0-9]/.test(char)) em += 0.58;
    else if (/[.,:;!|—–-]/.test(char)) em += 0.42;
    else if (/[A-ZА-Я]/.test(char)) em += 0.66;
    else em += 0.56;
  }
  return em;
}

function fitFontSize(text, fontSize) {
  const em = textWidthEm(text);
  const byWidth = em ? LINE_MAX_WIDTH / em : fontSize;
  return Math.max(10, Math.min(fontSize, Math.floor(byWidth)));
}

function autoLineTops() {
  const lines = [];
  const server = findServer(settings.server);
  const nameLabel = (settings.nameText || '').trim() || server.name;
  if (settings.showName !== false && nameLabel) {
    lines.push({ key: 'nameY', size: fitFontSize(nameLabel, settings.nameFontSize) });
  }
  lines.push({ key: 'pingY', size: fitFontSize('00 ms', settings.pingFontSize) });
  lines.push({ key: 'playersY', size: fitFontSize('00 000', settings.playersFontSize) });

  const layout = () => {
    const baselines = [];
    let cursor = 0;
    lines.forEach((line, i) => {
      if (i === 0) cursor = LINE_ASCENT * line.size;
      else cursor += LINE_DESCENT * lines[i - 1].size + LINE_GAP + LINE_ASCENT * line.size;
      baselines.push(cursor);
    });
    const height = cursor + LINE_DESCENT * lines[lines.length - 1].size;
    return { baselines, height };
  };

  let { baselines, height } = layout();
  const areaHeight = LINE_AREA_BOTTOM - LINE_AREA_TOP;
  if (height > areaHeight) {
    const scale = areaHeight / height;
    lines.forEach((line) => { line.size = Math.max(10, Math.floor(line.size * scale)); });
    ({ baselines, height } = layout());
  }

  const blockTop = LINE_AREA_TOP + (areaHeight - height) / 2;
  const tops = {};
  lines.forEach((line, i) => {
    // Как в src/key.js: сначала округляется базовая линия, затем от неё берётся верх.
    const baseline = Math.round(blockTop + baselines[i]);
    tops[line.key] = Math.round(baseline - LINE_ASCENT * line.size);
  });
  return tops;
}

// Сдвиг строки стрелкой: если Y ещё не задана, стартуем с авто-позиции.
function moveLine(key, delta) {
  const auto = autoLineTops();
  const current = settings[key];
  const base = current === null || current === undefined ? auto[key] : current;
  settings[key] = Math.min(144, Math.max(0, Math.round(base) + delta));
  save();
}

// Размер шрифта стрелками: шаг 1 px, пределы те же, что у поля ввода.
function moveSize(key, delta) {
  const current = Number.isFinite(Number(settings[key])) ? Number(settings[key]) : DEFAULTS[key];
  const next = clampInt(current + delta, LIMITS.fontSize.min, LIMITS.fontSize.max, current);
  if (next === settings[key]) return;
  settings[key] = next;
  save();
}

// Период обновления стрелками: 1–99 секунд, шаг 1.
function moveInterval(delta) {
  const next = clampInt(settings.interval + delta, LIMITS.interval.min, LIMITS.interval.max, settings.interval);
  if (next === settings.interval) return;
  settings.interval = next;
  save();
}

// Порог окраски стрелками: 1–6000 мс, шаг 1; порядок green < yellow < orange
// восстанавливается normalizeThresholds, как и при ручном вводе.
function moveThreshold(key, delta) {
  const next = clampInt(settings.thresholds[key] + delta, LIMITS.threshold.min, LIMITS.threshold.max, settings.thresholds[key]);
  if (next === settings.thresholds[key]) return;
  settings.thresholds = normalizeThresholds(Object.assign({}, settings.thresholds, { [key]: next }));
  save();
}

// Превью фона: картинка из настроек либо заглушка «нет фона».
function syncBackground() {
  const has = Boolean(settings.background);
  el.bgPreview.style.backgroundImage = has ? `url("${settings.background}")` : '';
  el.bgPreview.classList.toggle('is-filled', has);
  el.bgClear.disabled = !has;
}

// Какие поля активны: скрытая вторая строка приглушает свои настройки,
// при включённой окраске по порогам не нужен цвет цифр, при выключенной —
// цвета уровней и пороги. Стрелки на границах диапазона отключаются.
function updateEnabledState() {
  const showName = settings.showName;
  const colorize = settings.colorize;
  const pos = LIMITS.position;
  const fs = LIMITS.fontSize;
  const iv = LIMITS.interval;
  const th = LIMITS.threshold;

  el.nameOnly.classList.toggle('is-disabled', !showName);
  [el.nameText, el.nameFontFamily, el.nameFontSize, el.nameColor,
    el.nameY, el.nameYDec, el.nameYInc,
    el.nameFontSizeInc, el.nameFontSizeDec].forEach((input) => {
    input.disabled = !showName;
  });

  // Положение строк: пустое поле — авто, стрелки активны (стартуют с авто-позиции).
  if (showName) {
    el.nameYDec.disabled = Number.isFinite(settings.nameY) && settings.nameY <= pos.min;
    el.nameYInc.disabled = Number.isFinite(settings.nameY) && settings.nameY >= pos.max;
  }
  el.pingYDec.disabled = Number.isFinite(settings.pingY) && settings.pingY <= pos.min;
  el.pingYInc.disabled = Number.isFinite(settings.pingY) && settings.pingY >= pos.max;
  el.playersYDec.disabled = Number.isFinite(settings.playersY) && settings.playersY <= pos.min;
  el.playersYInc.disabled = Number.isFinite(settings.playersY) && settings.playersY >= pos.max;

  if (showName) {
    el.nameFontSizeDec.disabled = settings.nameFontSize <= fs.min;
    el.nameFontSizeInc.disabled = settings.nameFontSize >= fs.max;
  }
  el.pingFontSizeDec.disabled = settings.pingFontSize <= fs.min;
  el.pingFontSizeInc.disabled = settings.pingFontSize >= fs.max;
  el.playersFontSizeDec.disabled = settings.playersFontSize <= fs.min;
  el.playersFontSizeInc.disabled = settings.playersFontSize >= fs.max;

  el.intervalDec.disabled = settings.interval <= iv.min;
  el.intervalInc.disabled = settings.interval >= iv.max;

  el.valueColor.disabled = colorize;
  el.valueColorRow.classList.toggle('is-disabled', colorize);

  [el.colorGreen, el.colorYellow, el.colorOrange, el.colorRed,
    el.thresholdGreen, el.thresholdYellow, el.thresholdOrange].forEach((input) => {
    input.disabled = !colorize;
  });
  [['thresholdGreen', 'thresholdGreenInc', 'thresholdGreenDec'],
    ['thresholdYellow', 'thresholdYellowInc', 'thresholdYellowDec'],
    ['thresholdOrange', 'thresholdOrangeInc', 'thresholdOrangeDec']].forEach(([key, incId, decId]) => {
    const value = settings.thresholds[key];
    el[incId].disabled = !colorize || value >= th.max;
    el[decId].disabled = !colorize || value <= th.min;
  });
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

function onShowNameChange() {
  settings.showName = el.showName.checked;
  save();
}

function onNameTextChange() {
  settings.nameText = normalizeNameText(el.nameText.value);
  save();
}

function onNameFontChange() {
  settings.nameFontFamily = el.nameFontFamily.value;
  save();
}

function onNameSizeChange() {
  settings.nameFontSize = clampInt(el.nameFontSize.value, LIMITS.fontSize.min, LIMITS.fontSize.max, settings.nameFontSize);
  save();
}

function onNameColorChange() {
  settings.nameColor = normalizeColor(el.nameColor.value, settings.nameColor);
  save();
}

function onPingFontChange() {
  settings.pingFontFamily = el.pingFontFamily.value;
  save();
}

function onPingSizeChange() {
  settings.pingFontSize = clampInt(el.pingFontSize.value, LIMITS.fontSize.min, LIMITS.fontSize.max, settings.pingFontSize);
  save();
}

function onPlayersFontChange() {
  settings.playersFontFamily = el.playersFontFamily.value;
  save();
}

function onPlayersSizeChange() {
  settings.playersFontSize = clampInt(el.playersFontSize.value, LIMITS.fontSize.min, LIMITS.fontSize.max, settings.playersFontSize);
  save();
}

function onPlayersColorChange() {
  settings.playersColor = normalizeColor(el.playersColor.value, settings.playersColor);
  save();
}

function onLineNameYChange() {
  settings.nameY = normalizeLineY(el.nameY.value);
  save();
}

function onLinePingYChange() {
  settings.pingY = normalizeLineY(el.pingY.value);
  save();
}

function onLinePlayersYChange() {
  settings.playersY = normalizeLineY(el.playersY.value);
  save();
}

function onColorizeChange() {
  settings.colorize = el.colorize.checked;
  save();
}

function onShowUnitChange() {
  settings.showUnit = el.showUnit.checked;
  save();
}

function onColorChange() {
  settings.colors = {
    green: normalizeColor(el.colorGreen.value, settings.colors.green),
    yellow: normalizeColor(el.colorYellow.value, settings.colors.yellow),
    orange: normalizeColor(el.colorOrange.value, settings.colors.orange),
    red: normalizeColor(el.colorRed.value, settings.colors.red),
    unit: settings.colors.unit,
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
el.showName.addEventListener('change', onShowNameChange);
el.nameText.addEventListener('change', onNameTextChange);
el.nameText.addEventListener('blur', onNameTextChange);
el.nameFontFamily.addEventListener('change', onNameFontChange);
el.nameFontSize.addEventListener('change', onNameSizeChange);
el.nameFontSize.addEventListener('blur', onNameSizeChange);
el.nameColor.addEventListener('change', onNameColorChange);
el.pingFontFamily.addEventListener('change', onPingFontChange);
el.pingFontSize.addEventListener('change', onPingSizeChange);
el.pingFontSize.addEventListener('blur', onPingSizeChange);
el.playersFontFamily.addEventListener('change', onPlayersFontChange);
el.playersFontSize.addEventListener('change', onPlayersSizeChange);
el.playersFontSize.addEventListener('blur', onPlayersSizeChange);
el.playersColor.addEventListener('change', onPlayersColorChange);
[['nameY', onLineNameYChange], ['pingY', onLinePingYChange], ['playersY', onLinePlayersYChange]].forEach(([id, handler]) => {
  el[id].addEventListener('change', handler);
  el[id].addEventListener('blur', handler);
});
// Стрелки положения (как в StatusWoT): ▲ — строка выше (Y меньше), ▼ — ниже (Y больше).
[['nameYDec', 'nameY', -1], ['nameYInc', 'nameY', 1],
  ['pingYDec', 'pingY', -1], ['pingYInc', 'pingY', 1],
  ['playersYDec', 'playersY', -1], ['playersYInc', 'playersY', 1]].forEach(([id, key, delta]) => {
  el[id].addEventListener('click', () => moveLine(key, delta));
});
// Стрелки размера шрифта: ▲ — крупнее, ▼ — мельче, шаг 1 px.
[['nameFontSizeInc', 'nameFontSize', 1], ['nameFontSizeDec', 'nameFontSize', -1],
  ['pingFontSizeInc', 'pingFontSize', 1], ['pingFontSizeDec', 'pingFontSize', -1],
  ['playersFontSizeInc', 'playersFontSize', 1], ['playersFontSizeDec', 'playersFontSize', -1]].forEach(([id, key, delta]) => {
  el[id].addEventListener('click', () => moveSize(key, delta));
});
// Стрелки периода обновления: ▲ — дольше, ▼ — короче, шаг 1 с.
[['intervalInc', 1], ['intervalDec', -1]].forEach(([id, delta]) => {
  el[id].addEventListener('click', () => moveInterval(delta));
});
// Стрелки порогов окраски: ▲ — больше, ▼ — меньше, шаг 1 мс.
[['thresholdGreenInc', 'green', 1], ['thresholdGreenDec', 'green', -1],
  ['thresholdYellowInc', 'yellow', 1], ['thresholdYellowDec', 'yellow', -1],
  ['thresholdOrangeInc', 'orange', 1], ['thresholdOrangeDec', 'orange', -1]].forEach(([id, key, delta]) => {
  el[id].addEventListener('click', () => moveThreshold(key, delta));
});
el.showUnit.addEventListener('change', onShowUnitChange);
el.colorize.addEventListener('change', onColorizeChange);
el.language.addEventListener('change', onLanguageChange);
el.bgFile.addEventListener('change', onBgFileChange);
el.bgClear.addEventListener('click', onBgClear);
el.bgPreview.addEventListener('dragover', onBgDragOver);
el.bgPreview.addEventListener('dragleave', onBgDragLeave);
el.bgPreview.addEventListener('drop', onBgDrop);
[el.colorGreen, el.colorYellow, el.colorOrange, el.colorRed, el.valueColor].forEach((input) => {
  input.addEventListener('change', onColorChange);
});
[el.thresholdGreen, el.thresholdYellow, el.thresholdOrange].forEach((input) => {
  input.addEventListener('change', onThresholdChange);
  input.addEventListener('blur', onThresholdChange);
});

// Stream Deck вызывает эту функцию глобально после загрузки страницы
window.connectElgatoStreamDeckSocket = connectElgatoStreamDeckSocket;
