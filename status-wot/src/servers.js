/*
  Список серверов WoT и значения по умолчанию для плагина StatusWoT.

  Источник данных — wgstatus.com: https://api.wgstatus.com/api/data/wot
  Ответ содержит два массива:
    results[0] — кластеры (type: "cluster"), у каждого data.title и data.servers[];
    results[1] — итоговый онлайн (type: "online"), у каждого data[].title и online.

  Названия кластеров и серверов в API (проверено 14.12.2026):
    «МТ RUBY»  → RU1, RU2, RU3, RU4, RU5, RU6, RU8, RU9
                 (RU7 сейчас в ответе отсутствует — в списке он есть,
                  при выключенном показывается «нет данных», а если сервер
                  восстановится и появится в ответе, значение подставится само)
    «WoT EU»   → EU1 … EU5
    «WoT NA»   → US Central (USC), South America (SA)
    «WoT ASIA» → ASIA
  Итоги: WoT ALL, МТ RUBY, WoT EU, WoT NA, WoT ASIA, WoT Steam.

  ВАЖНО: этот список продублирован в propertyinspector/pi.js — инспектор
  работает в браузере и не может импортировать файлы плагина.
  При изменении правьте оба файла.
*/

const SERVERS = [
	// --- Итоговый онлайн по регионам (сайт показывает их в самом верху) ---
	{ id: 'all', name: 'ALL', kind: 'total', total: 'WoT ALL', place: 'Все серверы WoT', placeEn: 'All WoT servers' },
	{ id: 'ru', name: 'RU', kind: 'total', total: 'МТ RUBY', place: 'Все серверы RU', placeEn: 'All RU servers' },
	{ id: 'eu', name: 'EU', kind: 'total', total: 'WoT EU', place: 'Все серверы EU', placeEn: 'All EU servers' },
	{ id: 'na', name: 'NA', kind: 'total', total: 'WoT NA', place: 'Все серверы NA', placeEn: 'All NA servers' },
	{ id: 'asia', name: 'ASIA', kind: 'total', total: 'WoT ASIA', place: 'Все серверы ASIA', placeEn: 'All ASIA servers' },
	{ id: 'steam', name: 'STEAM', kind: 'total', total: 'WoT Steam', place: 'Серверы Steam', placeEn: 'Steam servers' },

	// --- Кластеры RU (Мир танков, Lesta) ---
	{ id: 'ru1', name: 'RU1', kind: 'cluster', cluster: 'МТ RUBY', server: 'RU1', place: 'Москва', placeEn: 'Moscow' },
	{ id: 'ru2', name: 'RU2', kind: 'cluster', cluster: 'МТ RUBY', server: 'RU2', place: 'Москва', placeEn: 'Moscow' },
	{ id: 'ru3', name: 'RU3', kind: 'cluster', cluster: 'МТ RUBY', server: 'RU3', place: 'Москва (врем.)', placeEn: 'Moscow (temp.)' },
	{ id: 'ru4', name: 'RU4', kind: 'cluster', cluster: 'МТ RUBY', server: 'RU4', place: 'Екатеринбург', placeEn: 'Yekaterinburg' },
	{ id: 'ru5', name: 'RU5', kind: 'cluster', cluster: 'МТ RUBY', server: 'RU5', place: 'Москва (врем.)', placeEn: 'Moscow (temp.)' },
	{ id: 'ru6', name: 'RU6', kind: 'cluster', cluster: 'МТ RUBY', server: 'RU6', place: 'Москва', placeEn: 'Moscow' },
	// RU7 в ответе wgstatus.com сейчас отсутствует: показывается «нет данных»,
	// если сервер восстановится и появится в ответе — значение подставится само.
	{ id: 'ru7', name: 'RU7', kind: 'cluster', cluster: 'МТ RUBY', server: 'RU7', place: 'Москва', placeEn: 'Moscow' },
	{ id: 'ru8', name: 'RU8', kind: 'cluster', cluster: 'МТ RUBY', server: 'RU8', place: 'Красноярск', placeEn: 'Krasnoyarsk' },
	{ id: 'ru9', name: 'RU9', kind: 'cluster', cluster: 'МТ RUBY', server: 'RU9', place: 'Хабаровск', placeEn: 'Khabarovsk' },

	// --- Кластеры EU (World of Tanks, Wargaming) ---
	{ id: 'eu1', name: 'EU1', kind: 'cluster', cluster: 'WoT EU', server: 'EU1', place: '', placeEn: '' },
	{ id: 'eu2', name: 'EU2', kind: 'cluster', cluster: 'WoT EU', server: 'EU2', place: '', placeEn: '' },
	{ id: 'eu3', name: 'EU3', kind: 'cluster', cluster: 'WoT EU', server: 'EU3', place: '', placeEn: '' },
	{ id: 'eu4', name: 'EU4', kind: 'cluster', cluster: 'WoT EU', server: 'EU4', place: '', placeEn: '' },
	{ id: 'eu5', name: 'EU5', kind: 'cluster', cluster: 'WoT EU', server: 'EU5', place: '', placeEn: '' },

	// --- Кластеры NA и ASIA ---
	{ id: 'usc', name: 'USC', kind: 'cluster', cluster: 'WoT NA', server: 'US Central (USC)', place: 'US Central', placeEn: 'US Central' },
	{ id: 'sa', name: 'SA', kind: 'cluster', cluster: 'WoT NA', server: 'South America (SA)', place: 'South America', placeEn: 'South America' },
	{ id: 'asia1', name: 'ASIA', kind: 'cluster', cluster: 'WoT ASIA', server: 'ASIA', place: 'Юго-Восточная Азия', placeEn: 'Southeast Asia' }
];

const DEFAULT_SERVER_ID = 'all';

// Данные wgstatus.com обновляются примерно раз в 15 секунд, чаще опрашивать нет смысла.
const DEFAULT_INTERVAL = 15; // секунды
const INTERVAL_MIN = 5;
const INTERVAL_MAX = 3600;

const LANGUAGES = ['ru', 'en'];
const DEFAULT_LANGUAGE = 'en';

// Шрифты строк: только те, что есть в Windows по умолчанию.
const FONTS = ['Segoe UI', 'Arial', 'Tahoma', 'Verdana', 'Trebuchet MS', 'Calibri', 'Consolas'];
const DEFAULT_FONT_FAMILY = 'Segoe UI';
const DEFAULT_NAME_FONT_SIZE = 26;
const DEFAULT_VALUE_FONT_SIZE = 56;
const DEFAULT_UNIT_FONT_SIZE = 24;
const FONT_SIZE_MIN = 12;
const FONT_SIZE_MAX = 120; // клавиша 144x144: больше просто не влезет

// Цвета: четыре уровня окраски числа игроков по порогам (больше — лучше):
//   больше green  → зелёный
//   больше yellow → жёлтый
//   больше orange → оранжевый
//   иначе         → красный (в том числе «офлайн» и «нет данных»)
const DEFAULT_COLORS = {
	green: '#3ddc67',
	yellow: '#f2ce3c',
	orange: '#f79a2b',
	red: '#ff5252',
	value: '#e6edf5' // цвет цифр при выключенной окраске по порогам
};

// Пороги по числу игроков онлайн: по умолчанию 30000 / 20000 / 10000.
// Должны убывать: green > yellow > orange.
const DEFAULT_THRESHOLDS = { green: 30000, yellow: 20000, orange: 10000 };
const THRESHOLD_MIN = 1;
const THRESHOLD_MAX = 1000000;

// ---------------------------------------------------------------------------
// Четыре строки клавиши
//
//   1. Первая строка — штатный заголовок (Title) Stream Deck. По умолчанию
//      выключен (в манифесте ShowTitle: false), включается в приложении.
//   2. Вторая строка — надпись: по умолчанию имя сервера, любой текст,
//      свой шрифт, размер и цвет. Скрывается чекбоксом.
//   3. Третья строка — число игроков онлайн: свой шрифт и размер,
//      окраска по порогам числа игроков. Показывается всегда.
//   4. Четвёртая строка — подпись «игроков»: отдельная строка со своим
//      текстом, шрифтом, размером, цветом и положением. Скрывается чекбоксом.
// ---------------------------------------------------------------------------

const NAME_TEXT_MAX = 40;
const DEFAULT_SHOW_NAME = true;
const DEFAULT_NAME_TEXT = ''; // пустая строка = имя выбранного сервера
const DEFAULT_NAME_COLOR = '#e6edf5';

// Четвёртая строка: пустой текст = подпись по языку («игроков» / «players»).
const DEFAULT_SHOW_UNIT = true;
const DEFAULT_UNIT_TEXT = '';
const DEFAULT_UNIT_COLOR = '#93a1b5';

// Окраска цифр по порогам числа игроков: true — по уровням, false — один цвет.
const DEFAULT_COLORIZE = true;

// Положение строк по вертикали: у каждой строки своя координата в пикселях —
// верх строки от верхнего края клавиши (0–144) при размере клавиши 144×144.
const KEY_SIZE = 144;
const POSITION_MIN = 0;
const POSITION_MAX = KEY_SIZE;

// Значения по умолчанию для строк: надпись 26 px @ Y 20, число 56 px @ Y 60,
// подпись 24 px @ Y 104; промежуток 6 px, блок по центру.
const DEFAULT_NAME_Y = 20;
const DEFAULT_VALUE_Y = 60;
const DEFAULT_UNIT_Y = 104;

// Прежняя раскладка (до появления координат): обе строки шли одним блоком,
// который прижимался к верху, центру или низу. Нужна, чтобы уже настроенные
// клавиши без nameY/valueY сохранили прежний вид.
const LEGACY_VALIGNS = ['top', 'middle', 'bottom'];
const LAYOUT_TOP = 8;
const LAYOUT_BOTTOM = KEY_SIZE - 6;
const LAYOUT_GAP = 6;

// Фон клавиши: картинка выбирается в property inspector и лежит в настройках
// как data-URI.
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

// Текст второй и четвёртой строк: одна строка, без переводов строк,
// с ограничением длины.
function normalizeNameText(value) {
	const text = typeof value === 'string' ? value : '';
	return text.replace(/[\r\n\t]+/g, ' ').trim().slice(0, NAME_TEXT_MAX);
}

// Пороги окраски по числу игроков: должны убывать (green > yellow > orange).
// Считаем снизу вверх, чтобы нарушенный порядок подтягивался к соседнему порогу.
function normalizeThresholds(raw) {
	const source = raw && typeof raw === 'object' ? raw : {};
	const orange = clampInt(source.orange, THRESHOLD_MIN, THRESHOLD_MAX, DEFAULT_THRESHOLDS.orange);
	const yellow = clampInt(source.yellow, orange + 1, THRESHOLD_MAX, DEFAULT_THRESHOLDS.yellow);
	const green = clampInt(source.green, yellow + 1, THRESHOLD_MAX, DEFAULT_THRESHOLDS.green);
	return { green, yellow, orange };
}

// Расчёт координат по прежней раскладке (блок из двух строк: top/middle/bottom).
function legacyPositions(settings) {
	const lines = [
		{ key: 'nameY', size: settings.nameFontSize },
		{ key: 'valueY', size: settings.valueFontSize }
	];

	const areaHeight = LAYOUT_BOTTOM - LAYOUT_TOP;
	let gap = LAYOUT_GAP;
	let sum = lines.reduce((acc, line) => acc + line.size, 0);
	let blockHeight = sum + gap * (lines.length - 1);

	// Если блок не влезал в клавишу, обе строки пропорционально уменьшались.
	if (blockHeight > areaHeight) {
		const scale = areaHeight / blockHeight;
		lines.forEach((line) => { line.size = Math.max(12, Math.floor(line.size * scale)); });
		sum = lines.reduce((acc, line) => acc + line.size, 0);
		gap = Math.max(0, Math.min(gap, Math.floor(areaHeight - sum)));
		blockHeight = sum + gap * (lines.length - 1);
	}

	const valign = LEGACY_VALIGNS.includes(settings.valign) ? settings.valign : 'middle';
	let top = valign === 'top' ? LAYOUT_TOP + 4
		: valign === 'bottom' ? LAYOUT_BOTTOM - blockHeight - 4
			: LAYOUT_TOP + (areaHeight - blockHeight) / 2;

	const result = { nameY: DEFAULT_NAME_Y, valueY: DEFAULT_VALUE_Y };
	for (const line of lines) {
		result[line.key] = clampInt(Math.round(top), POSITION_MIN, POSITION_MAX, DEFAULT_NAME_Y);
		top += line.size + gap;
	}
	return result;
}

function normalizeSettings(raw, fallbackLanguage) {
	const source = raw && typeof raw === 'object' ? raw : {};
	const server = getServer(source.server);

	let language = typeof source.language === 'string' ? source.language.toLowerCase() : '';
	if (!LANGUAGES.includes(language)) {
		language = LANGUAGES.includes(fallbackLanguage) ? fallbackLanguage : DEFAULT_LANGUAGE;
	}

	const colors = source.colors && typeof source.colors === 'object' ? source.colors : {};

	const showName = typeof source.showName === 'boolean' ? source.showName : DEFAULT_SHOW_NAME;
	const nameFontSize = clampInt(source.nameFontSize, FONT_SIZE_MIN, FONT_SIZE_MAX, DEFAULT_NAME_FONT_SIZE);
	const valueFontSize = clampInt(source.valueFontSize, FONT_SIZE_MIN, FONT_SIZE_MAX, DEFAULT_VALUE_FONT_SIZE);
	const unitFontSize = clampInt(source.unitFontSize, FONT_SIZE_MIN, FONT_SIZE_MAX, DEFAULT_UNIT_FONT_SIZE);

	// Если в старых настройках есть valign, а координат ещё нет — переводим
	// раскладку top/middle/bottom в nameY/valueY. Иначе — новые значения по умолчанию.
	const legacy = LEGACY_VALIGNS.includes(source.valign)
		? legacyPositions({
			valign: source.valign,
			nameFontSize,
			valueFontSize
		})
		: { nameY: DEFAULT_NAME_Y, valueY: DEFAULT_VALUE_Y };

	return {
		server: server.id,
		interval: clampInt(source.interval, INTERVAL_MIN, INTERVAL_MAX, DEFAULT_INTERVAL),
		language,

		// вторая строка — надпись (по умолчанию имя сервера), скрывается чекбоксом
		showName,
		nameText: normalizeNameText(source.nameText),
		nameFontFamily: FONTS.includes(source.nameFontFamily) ? source.nameFontFamily : DEFAULT_FONT_FAMILY,
		nameFontSize,
		nameColor: normalizeColor(source.nameColor, DEFAULT_NAME_COLOR),

		// третья строка — число игроков, показывается всегда
		valueFontFamily: FONTS.includes(source.valueFontFamily) ? source.valueFontFamily : DEFAULT_FONT_FAMILY,
		valueFontSize,
		colorize: typeof source.colorize === 'boolean' ? source.colorize : DEFAULT_COLORIZE,

		// четвёртая строка — подпись «игроков», скрывается чекбоксом.
		// В старых настройках showUnit означал показ «игр.» при числе — он же
		// теперь включает и эту строку, чтобы клавиши не поменяли вид сами.
		showUnit: typeof source.showUnit === 'boolean' ? source.showUnit : DEFAULT_SHOW_UNIT,
		unitText: normalizeNameText(source.unitText),
		unitFontFamily: FONTS.includes(source.unitFontFamily) ? source.unitFontFamily : DEFAULT_FONT_FAMILY,
		unitFontSize,
		unitColor: normalizeColor(source.unitColor, DEFAULT_UNIT_COLOR),

		// положение строк по вертикали: верх строки в пикселях от верха клавиши
		nameY: clampInt(source.nameY, POSITION_MIN, POSITION_MAX, legacy.nameY),
		valueY: clampInt(source.valueY, POSITION_MIN, POSITION_MAX, legacy.valueY),
		unitY: clampInt(source.unitY, POSITION_MIN, POSITION_MAX, DEFAULT_UNIT_Y),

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
	DEFAULT_NAME_FONT_SIZE,
	DEFAULT_VALUE_FONT_SIZE,
	DEFAULT_UNIT_FONT_SIZE,
	FONT_SIZE_MIN,
	FONT_SIZE_MAX,
	DEFAULT_COLORS,
	DEFAULT_THRESHOLDS,
	THRESHOLD_MIN,
	THRESHOLD_MAX,
	NAME_TEXT_MAX,
	DEFAULT_SHOW_NAME,
	DEFAULT_NAME_TEXT,
	DEFAULT_NAME_COLOR,
	DEFAULT_SHOW_UNIT,
	DEFAULT_UNIT_TEXT,
	DEFAULT_UNIT_COLOR,
	DEFAULT_COLORIZE,
	KEY_SIZE,
	POSITION_MIN,
	POSITION_MAX,
	DEFAULT_NAME_Y,
	DEFAULT_VALUE_Y,
	DEFAULT_UNIT_Y,
	BACKGROUND_MAX_LENGTH,
	getServer,
	normalizeBackground,
	normalizeNameText,
	normalizeThresholds,
	normalizeSettings
};
