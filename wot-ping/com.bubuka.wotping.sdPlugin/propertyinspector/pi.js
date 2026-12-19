'use strict';
/*
  Property inspector плагина WoT Ping.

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

// Настройки до 3.2 хранили одно выравнивание на обе строки — по нему считаем
// стартовые Y (как и в src/servers.js).
const LEGACY_VALIGN_Y = {
  top: { nameY: 8, pingY: 40 },
  middle: { nameY: 32, pingY: 64 },
  bottom: { nameY: 55, pingY: 87 }
};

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
  pingFontSize: 70,
  showUnit: true,
  colorize: true,

  // положение по вертикали: Y верхнего края строки, px от верха клавиши
  nameY: 32,
  pingY: 64,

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
  position: { min: 0, max: 144 },
  threshold: { min: 1, max: 6000 }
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
    sectionPosition: 'Положение по вертикали',
    labelNameY: 'Вторая строка',
    labelPingY: 'Третья строка',
    unitPxShort: 'px',
    hintPosition: 'Верхний край строки в пикселях от верха клавиши: 0 — самый верх, 144 — самый низ. У каждой строки своё значение, по горизонтали текст всегда по центру. Первая строка — штатный заголовок, его место задаётся в приложении Stream Deck.',
    labelFont: 'Шрифт',
    labelSize: 'Размер',
    unitPx: 'px',
    labelUnit: 'Показывать «мс»',
    labelColorize: 'Окрашивать по порогам',
    labelValueColor: 'Цвет цифр',
    hintPing: 'Шрифт и размер цифр пинга. Слишком широкий текст подгоняется по ширине клавиши.',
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
    sectionPosition: 'Vertical position',
    labelNameY: 'Second line',
    labelPingY: 'Third line',
    unitPxShort: 'px',
    hintPosition: 'Top edge of the line in pixels from the top of the key: 0 is the very top, 144 is the very bottom. Each line has its own value; horizontally the text is always centred. The first line is the native title, its position is set in the Stream Deck app.',
    labelFont: 'Font',
    labelSize: 'Size',
    unitPx: 'px',
    labelUnit: 'Show “ms”',
    labelColorize: 'Colour by thresholds',
    labelValueColor: 'Digit colour',
    hintPing: 'Font and size of the ping digits. Text that is too wide is scaled to fit the key.',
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
  nameColor: document.getElementById('nameColor'),
  pingOnly: document.getElementById('pingOnly'),
  pingFontFamily: document.getElementById('pingFontFamily'),
  pingFontSize: document.getElementById('pingFontSize'),
  nameY: document.getElementById('nameY'),
  pingY: document.getElementById('pingY'),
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

  // Старое выравнивание (top/middle/bottom) → стартовые Y для строк
  const legacyY = LEGACY_VALIGN_Y[source.valign] || LEGACY_VALIGN_Y.middle;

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

    nameY: clampInt(source.nameY, LIMITS.position.min, LIMITS.position.max, legacyY.nameY),
    pingY: clampInt(source.pingY, LIMITS.position.min, LIMITS.position.max, legacyY.pingY),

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
  [el.nameFontFamily, el.pingFontFamily].forEach((select) => {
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
  el.nameY.value = String(settings.nameY);
  el.pingY.value = String(settings.pingY);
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

  updateEnabledState();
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
// цвета уровней и пороги.
function updateEnabledState() {
  const showName = settings.showName;
  const colorize = settings.colorize;

  el.nameOnly.classList.toggle('is-disabled', !showName);
  [el.nameText, el.nameFontFamily, el.nameFontSize, el.nameColor, el.nameY].forEach((input) => {
    input.disabled = !showName;
  });

  el.valueColor.disabled = colorize;
  el.valueColorRow.classList.toggle('is-disabled', colorize);

  [el.colorGreen, el.colorYellow, el.colorOrange, el.colorRed,
    el.thresholdGreen, el.thresholdYellow, el.thresholdOrange].forEach((input) => {
    input.disabled = !colorize;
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

function onNameYChange() {
  settings.nameY = clampInt(el.nameY.value, LIMITS.position.min, LIMITS.position.max, settings.nameY);
  save();
}

function onPingYChange() {
  settings.pingY = clampInt(el.pingY.value, LIMITS.position.min, LIMITS.position.max, settings.pingY);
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
el.nameY.addEventListener('change', onNameYChange);
el.nameY.addEventListener('blur', onNameYChange);
el.pingY.addEventListener('change', onPingYChange);
el.pingY.addEventListener('blur', onPingYChange);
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
