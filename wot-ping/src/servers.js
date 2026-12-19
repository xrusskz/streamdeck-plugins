/*
  Список серверов и сведения о настройках по умолчанию.

  ВАЖНО: список серверов и значения по умолчанию продублированы
  в propertyinspector/pi.js (инспектор работает в браузере и не может
  require() файлы плагина). При изменении правьте оба файла.

  Адреса проверены 14.12.2026:
    RU1-RU9  -> login.pN.tanki.su        («Мир танков», Lesta)
    EU1-EU5  -> login.pN.worldoftanks.eu (World of Tanks, Wargaming)
  RU7 на 14.12.2026 не резолвился в DNS (login.p7.tanki.su). Сервер оставлен
  в списке без особых пометок: если DNS восстановится, он работает как остальные.
  Адрес login.p7.worldoftanks.net из старого Clusters.ini не используется —
  домен worldoftanks.net не резолвится ни для одного кластера.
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

const DEFAULT_SERVER_ID = 'ru1';
const DEFAULT_INTERVAL = 1; // секунды (по ТЗ по умолчанию 1 с)
const INTERVAL_MIN = 1;
const INTERVAL_MAX = 99;

const LANGUAGES = ['ru', 'en'];
const DEFAULT_LANGUAGE = 'en';

// Шрифты строк: только те, что есть в Windows по умолчанию.
const FONTS = ['Segoe UI', 'Arial', 'Tahoma', 'Verdana', 'Trebuchet MS', 'Calibri', 'Consolas'];
const DEFAULT_FONT_FAMILY = 'Segoe UI';
const FONT_SIZE_MIN = 12;
const FONT_SIZE_MAX = 120; // клавиша 144x144: больше просто не влезет

// Пороги окраски: до green — зелёный, до yellow — жёлтый,
// до orange — оранжевый, выше — красный.
const DEFAULT_THRESHOLDS = { green: 45, yellow: 90, orange: 140 };
const THRESHOLD_MIN = 1;
const THRESHOLD_MAX = 6000;

const DEFAULT_COLORS = {
  green: '#3ddc67',
  yellow: '#f2ce3c',
  orange: '#f79a2b',
  red: '#ff5252',
  unit: '#93a1b5',
  value: '#e6edf5' // цвет цифр пинга при выключенной окраске по порогам
};

// ---------------------------------------------------------------------------
// Три строки клавиши — все три рисует плагин в картинке клавиши.
//
//   1. Первая строка — имя выбранного сервера (или свой текст). Скрывается
//      чекбоксом «Отображать».
//   2. Вторая строка — значение пинга (или свой текст). Показывается всегда.
//   3. Третья строка — единица «мс» / «ms» (или свой текст). Скрывается
//      чекбоксом «Отображать».
//
// У каждой строки свои шрифт, размер, цвет и положение по вертикали:
// Y верхнего края в пикселях от верха клавиши (0..144). По горизонтали текст
// всегда по центру.
// ---------------------------------------------------------------------------

const LINE_TEXT_MAX = 40;

// Положение по вертикали: Y верхнего края строки, 0..144 (размер клавиши).
const CARD_HEIGHT = 144;
const POSITION_MIN = 0;
const POSITION_MAX = CARD_HEIGHT;

const DEFAULT_SHOW_LINE1 = true;
const DEFAULT_LINE1_FONT_SIZE = 26;
const DEFAULT_LINE1_Y = 20;
const DEFAULT_LINE1_COLOR = '#e6edf5';

const DEFAULT_LINE2_FONT_SIZE = 70;
const DEFAULT_LINE2_Y = 49;

const DEFAULT_SHOW_LINE3 = true;
const DEFAULT_LINE3_FONT_SIZE = 24;
const DEFAULT_LINE3_Y = 114;
const DEFAULT_LINE3_COLOR = '#93a1b5';

// Окраска цифр пинга по порогам: true — 4 уровня, false — один цвет (colors.value).
const DEFAULT_COLORIZE = true;

// Прежние версии хранили одно выравнивание на обе строки — по нему вычисляем
// стартовые Y, если координаты ещё не заданы.
const LEGACY_VALIGN_Y = {
  top: { line1Y: 8, line2Y: 40 },
  middle: { line1Y: 32, line2Y: 64 },
  bottom: { line1Y: 55, line2Y: 87 }
};

// Фон клавиши: картинка выбирается в property inspector и лежит в настройках
// как data-URI. Так же делают плагины вроде System Vitals — они рисуют фон
// сами, поэтому текст всегда оказывается сверху.
const BACKGROUND_MAX_LENGTH = 400000;
const BACKGROUND_RE = /^data:image\/(?:png|jpeg|jpg|webp);base64,[a-z0-9+/=]+$/i;

const COLOR_RE = /^#[0-9a-f]{6}$/i;

function getServer(id) {
  return SERVERS.find((s) => s.id === id) || SERVERS.find((s) => s.id === DEFAULT_SERVER_ID);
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

// Текст строки: одна строка, без переводов строк, с ограничением длины.
function normalizeLineText(value) {
  const text = typeof value === 'string' ? value : '';
  return text.replace(/[\r\n\t]+/g, ' ').trim().slice(0, LINE_TEXT_MAX);
}

function normalizeThresholds(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  const green = clampInt(source.green, THRESHOLD_MIN, THRESHOLD_MAX, DEFAULT_THRESHOLDS.green);
  // пороги обязаны возрастать: значение подтягивается к соседнему
  const yellow = clampInt(source.yellow, green + 1, THRESHOLD_MAX, DEFAULT_THRESHOLDS.yellow);
  const orange = clampInt(source.orange, yellow + 1, THRESHOLD_MAX, DEFAULT_THRESHOLDS.orange);
  return { green, yellow, orange };
}

// Первое заданное значение из списка кандидатов (для миграции старых имён полей).
function firstDefined(...values) {
  for (const value of values) {
    if (value !== undefined && value !== null) return value;
  }
  return undefined;
}

function normalizeSettings(raw, fallbackLanguage) {
  const source = raw && typeof raw === 'object' ? raw : {};
  const server = getServer(source.server);

  let language = typeof source.language === 'string' ? source.language.toLowerCase() : '';
  if (!LANGUAGES.includes(language)) {
    language = LANGUAGES.includes(fallbackLanguage) ? fallbackLanguage : DEFAULT_LANGUAGE;
  }

  const colors = source.colors && typeof source.colors === 'object' ? source.colors : {};

  // Настройки до 2.0 хранили один общий шрифт и размер: переносим их
  // в строки, чтобы уже настроенные клавиши не поменяли вид.
  const legacyFont = FONTS.includes(source.fontFamily) ? source.fontFamily : DEFAULT_FONT_FAMILY;
  const hasLegacySize = Number.isFinite(Number(source.fontSize));
  const legacySize = (fallback) => (hasLegacySize
    ? clampInt(source.fontSize, FONT_SIZE_MIN, FONT_SIZE_MAX, fallback)
    : fallback);

  // Настройки до 3.2 хранили выравнивание top/middle/bottom на обе строки.
  // Если его нет — берутся обычные значения по умолчанию.
  const legacyY = LEGACY_VALIGN_Y[source.valign];

  // Старые имена полей: name* — строка 1, ping* — строка 2, showUnit/colors.unit — строка 3.
  const pickFont = (...values) => {
    for (const value of values) {
      if (FONTS.includes(value)) return value;
    }
    return legacyFont;
  };
  const pickY = (legacyKey, defaultValue, ...values) => {
    const explicit = firstDefined(...values);
    if (explicit !== undefined) return clampInt(explicit, POSITION_MIN, POSITION_MAX, defaultValue);
    if (legacyY) return legacyY[legacyKey];
    return defaultValue;
  };

  return {
    server: server.id,
    interval: clampInt(source.interval, INTERVAL_MIN, INTERVAL_MAX, DEFAULT_INTERVAL),
    language,

    // строка 1 — сервер
    showLine1: typeof firstDefined(source.showLine1, source.showName) === 'boolean'
      ? firstDefined(source.showLine1, source.showName)
      : DEFAULT_SHOW_LINE1,
    line1Text: normalizeLineText(firstDefined(source.line1Text, source.nameText)),
    line1Font: pickFont(source.line1Font, source.nameFontFamily),
    line1Size: clampInt(
      firstDefined(source.line1Size, source.nameFontSize),
      FONT_SIZE_MIN,
      FONT_SIZE_MAX,
      legacySize(DEFAULT_LINE1_FONT_SIZE)
    ),
    line1Y: pickY('line1Y', DEFAULT_LINE1_Y, source.line1Y, source.nameY),
    line1Color: normalizeColor(firstDefined(source.line1Color, source.nameColor), DEFAULT_LINE1_COLOR),

    // строка 2 — пинг, показывается всегда
    line2Text: normalizeLineText(source.line2Text),
    line2Font: pickFont(source.line2Font, source.pingFontFamily),
    line2Size: clampInt(
      firstDefined(source.line2Size, source.pingFontSize),
      FONT_SIZE_MIN,
      FONT_SIZE_MAX,
      legacySize(DEFAULT_LINE2_FONT_SIZE)
    ),
    line2Y: pickY('line2Y', DEFAULT_LINE2_Y, source.line2Y, source.pingY),
    colorize: typeof source.colorize === 'boolean' ? source.colorize : DEFAULT_COLORIZE,

    // строка 3 — «мс»
    showLine3: typeof firstDefined(source.showLine3, source.showUnit) === 'boolean'
      ? firstDefined(source.showLine3, source.showUnit)
      : DEFAULT_SHOW_LINE3,
    line3Text: normalizeLineText(source.line3Text),
    line3Font: pickFont(source.line3Font),
    line3Size: clampInt(source.line3Size, FONT_SIZE_MIN, FONT_SIZE_MAX, DEFAULT_LINE3_FONT_SIZE),
    line3Y: clampInt(source.line3Y, POSITION_MIN, POSITION_MAX, DEFAULT_LINE3_Y),
    line3Color: normalizeColor(firstDefined(source.line3Color, colors.unit), DEFAULT_LINE3_COLOR),

    background: normalizeBackground(source.background),
    thresholds: normalizeThresholds(source.thresholds),
    colors: {
      green: normalizeColor(colors.green, DEFAULT_COLORS.green),
      yellow: normalizeColor(colors.yellow, DEFAULT_COLORS.yellow),
      orange: normalizeColor(colors.orange, DEFAULT_COLORS.orange),
      red: normalizeColor(colors.red, DEFAULT_COLORS.red),
      value: normalizeColor(colors.value, DEFAULT_COLORS.value)
    }
  };
}

export {
  SERVERS,
  DEFAULT_SERVER_ID,
  DEFAULT_INTERVAL,
  INTERVAL_MIN,
  INTERVAL_MAX,
  LANGUAGES,
  DEFAULT_LANGUAGE,
  FONTS,
  DEFAULT_FONT_FAMILY,
  FONT_SIZE_MIN,
  FONT_SIZE_MAX,
  DEFAULT_THRESHOLDS,
  THRESHOLD_MIN,
  THRESHOLD_MAX,
  DEFAULT_COLORS,
  LINE_TEXT_MAX,
  CARD_HEIGHT,
  POSITION_MIN,
  POSITION_MAX,
  DEFAULT_SHOW_LINE1,
  DEFAULT_LINE1_FONT_SIZE,
  DEFAULT_LINE1_Y,
  DEFAULT_LINE1_COLOR,
  DEFAULT_LINE2_FONT_SIZE,
  DEFAULT_LINE2_Y,
  DEFAULT_SHOW_LINE3,
  DEFAULT_LINE3_FONT_SIZE,
  DEFAULT_LINE3_Y,
  DEFAULT_LINE3_COLOR,
  DEFAULT_COLORIZE,
  BACKGROUND_MAX_LENGTH,
  getServer,
  normalizeBackground,
  normalizeLineText,
  normalizeSettings
};
