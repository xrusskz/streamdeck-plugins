'use strict';
/*
  Property inspector плагина StatusWoT.

  ВАЖНО: список серверов, шрифты и значения по умолчанию продублированы
  из src/servers.js: инспектор работает в браузере и не может импортировать
  файлы плагина. При изменении правьте оба файла.
*/

const SERVERS = [
	// --- Итоговый онлайн по регионам ---
	{ id: 'all', name: 'ALL', kind: 'total', total: 'WoT ALL', place: 'Все серверы WoT', placeEn: 'All WoT servers' },
	{ id: 'ru', name: 'RU', kind: 'total', total: 'МТ RUBY', place: 'Все серверы RU', placeEn: 'All RU servers' },
	{ id: 'eu', name: 'EU', kind: 'total', total: 'WoT EU', place: 'Все серверы EU', placeEn: 'All EU servers' },
	{ id: 'na', name: 'NA', kind: 'total', total: 'WoT NA', place: 'Все серверы NA', placeEn: 'All NA servers' },
	{ id: 'asia', name: 'ASIA', kind: 'total', total: 'WoT ASIA', place: 'Все серверы ASIA', placeEn: 'All ASIA servers' },
	{ id: 'steam', name: 'STEAM', kind: 'total', total: 'WoT Steam', place: 'Серверы Steam', placeEn: 'Steam servers' },

	// --- Кластеры RU ---
	{ id: 'ru1', name: 'RU1', kind: 'cluster', cluster: 'МТ RUBY', server: 'RU1', place: 'Москва', placeEn: 'Moscow' },
	{ id: 'ru2', name: 'RU2', kind: 'cluster', cluster: 'МТ RUBY', server: 'RU2', place: 'Москва', placeEn: 'Moscow' },
	{ id: 'ru3', name: 'RU3', kind: 'cluster', cluster: 'МТ RUBY', server: 'RU3', place: 'Москва (врем.)', placeEn: 'Moscow (temp.)' },
	{ id: 'ru4', name: 'RU4', kind: 'cluster', cluster: 'МТ RUBY', server: 'RU4', place: 'Екатеринбург', placeEn: 'Yekaterinburg' },
	{ id: 'ru5', name: 'RU5', kind: 'cluster', cluster: 'МТ RUBY', server: 'RU5', place: 'Москва (врем.)', placeEn: 'Moscow (temp.)' },
	{ id: 'ru6', name: 'RU6', kind: 'cluster', cluster: 'МТ RUBY', server: 'RU6', place: 'Москва', placeEn: 'Moscow' },
	{ id: 'ru7', name: 'RU7', kind: 'cluster', cluster: 'МТ RUBY', server: 'RU7', place: 'Москва', placeEn: 'Moscow' },
	{ id: 'ru8', name: 'RU8', kind: 'cluster', cluster: 'МТ RUBY', server: 'RU8', place: 'Красноярск', placeEn: 'Krasnoyarsk' },
	{ id: 'ru9', name: 'RU9', kind: 'cluster', cluster: 'МТ RUBY', server: 'RU9', place: 'Хабаровск', placeEn: 'Khabarovsk' },

	// --- Кластеры EU ---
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

const FONTS = ['Segoe UI', 'Arial', 'Tahoma', 'Verdana', 'Trebuchet MS', 'Calibri', 'Consolas'];

const DEFAULTS = {
	server: 'all',
	interval: 15,
	language: 'en',

	// вторая строка — надпись (по умолчанию имя сервера)
	showName: true,
	nameText: '',
	nameFontFamily: 'Segoe UI',
	nameFontSize: 26,
	nameColor: '#e6edf5',
	nameY: 20,

	// третья строка — число игроков (показывается всегда)
	valueFontFamily: 'Segoe UI',
	valueFontSize: 56,
	colorize: true,
	valueY: 60,

	// четвёртая строка — подпись «игроков» (скрывается чекбоксом)
	showUnit: true,
	unitText: '',
	unitFontFamily: 'Segoe UI',
	unitFontSize: 24,
	unitColor: '#93a1b5',
	unitY: 104,

	background: '',
	thresholds: { green: 30000, yellow: 20000, orange: 10000 },
	colors: {
		green: '#3ddc67',
		yellow: '#f2ce3c',
		orange: '#f79a2b',
		red: '#ff5252',
		value: '#e6edf5'
	}
};

const LIMITS = {
	interval: { min: 5, max: 3600 },
	fontSize: { min: 12, max: 120 },
	position: { min: 0, max: 144 },
	threshold: { min: 1, max: 1000000 }
};

// Прежняя раскладка (до появления координат nameY / valueY) — нужна, чтобы
// старые настройки с valign сохранили прежний вид. Повторяет src/servers.js.
const LEGACY_VALIGNS = ['top', 'middle', 'bottom'];
const LAYOUT_TOP = 8;
const LAYOUT_BOTTOM = 144 - 6;
const LAYOUT_GAP = 6;

const NAME_TEXT_MAX = 40;

const COLOR_RE = /^#[0-9a-f]{6}$/i;

const BACKGROUND_MAX_LENGTH = 400000;
const BACKGROUND_RE = /^data:image\/(?:png|jpeg|jpg|webp);base64,[a-z0-9+/=]+$/i;
const BACKGROUND_SIZE = 144; // картинка клавиши в системе координат плагина

const I18N = {
	ru: {
		sectionServer: 'Сервер',
		labelServer: 'Сервер',
		groupTotals: 'Итоги по регионам',
		groupClusters: 'Кластеры',
		sectionUpdate: 'Обновление',
		labelInterval: 'Период',
		unitSec: 'сек',
		hintInterval: 'Как часто забирать данные с wgstatus.com: 5–3600 секунд. По умолчанию 15 секунд — сервис обновляет данные примерно с такой же частотой.',
		sectionTitle: 'Первая строка',
		titleInfo: 'Штатный заголовок клавиши (Title). По умолчанию выключен — включается галочкой «Title» в приложении Stream Deck, там же задаются его шрифт, размер и цвет. Если вторая строка показывает имя сервера, заголовок остаётся пустым, чтобы имя не дублировалось; впишите свой текст во вторую строку, если нужны обе.',
		sectionName: 'Вторая строка — надпись',
		labelNameText: 'Текст',
		labelNameColor: 'Цвет',
		labelShowName: 'Показывать строку',
		hintName: 'Пустое поле — выводится имя выбранного сервера. Можно вписать свой текст (до 40 символов). «Положение» — верх строки в пикселях от верха клавиши (0–144).',
		sectionValue: 'Третья строка — игроки онлайн',
		labelPosition: 'Положение',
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
		sectionUnit: 'Четвёртая строка — подпись «игроков»',
		labelShowUnit: 'Показывать строку',
		labelUnitText: 'Текст',
		labelUnitColor: 'Цвет',
		hintUnit: 'Пустое поле — выводится «игроков» (на английском — players). Можно вписать свой текст (до 40 символов). «Положение» — верх строки в пикселях от верха клавиши (0–144).',
		labelColorize: 'Окрашивать по порогам',
		labelValueColor: 'Цвет цифр',
		hintValue: 'Шрифт и размер числа игроков. «Положение» — верх строки в пикселях от верха клавиши (0–144). «Офлайн» и «нет данных» пишутся словами.',
		hintColorize: 'Снимите галочку, чтобы все числа были одного цвета. «Офлайн» и «нет данных» всегда красные.',
		sectionColors: 'Цвета и пороги',
		levelGreen: 'Зелёный',
		levelYellow: 'Жёлтый',
		levelOrange: 'Оранжевый',
		levelRed: 'Красный',
		moreThan: 'более',
		lessThan: 'меньше',
		unitPlayers: 'игроков',
		hintColors: 'Пороги указываются в числе игроков онлайн и должны убывать: зелёный > жёлтый > оранжевый. Красным показываются также «офлайн» и «нет данных».',
		sectionBackground: 'Фон клавиши',
		bgEmpty: 'Нет фона',
		bgPick: 'Выбрать картинку…',
		bgClear: 'Убрать фон',
		bgErrorRead: 'Не удалось прочитать файл как картинку.',
		hintBackground: 'Картинки: PNG, JPEG, WEBP, BMP, GIF, SVG — файл подгоняется под клавишу и перекодируется, хранится в настройках. Плагин рисует фон сам, поэтому цифры всегда поверх. Файл можно перетащить на превью. Важно: свою картинку, поставленную на клавишу в Stream Deck, нужно убрать — она перекрывает картинку плагина.',
		sectionLanguage: 'Язык',
		labelLanguage: 'Язык',
		hintLanguage: 'Язык подписей в этом окне и надписей «офлайн» / «нет данных» на клавише.',
		helpTitle: 'Помощь',
		helpBody:
			'<ul>' +
			'<li>Данные берутся с открытого API wgstatus.com — того же сервиса, что и страница https://wgstatus.com/wot. Ключ не нужен.</li>' +
			'<li>Показывается число игроков онлайн: у кластера (RU1–RU9, EU1–EU5, USC, SA, ASIA) либо у региона целиком (ALL, RU, EU, NA, ASIA, Steam).</li>' +
			'<li>Клавиша обновляется по таймеру; нажатие на клавишу обновляет данные сразу.</li>' +
			'<li>«Нет данных» — запрос не удался или сервис не вернул запись; «офлайн» — сервер помечен офлайн в ответе API.</li>' +
			'<li>Цвет числа зависит от порогов по числу игроков (раздел «Цвета и пороги»): по умолчанию зелёный — больше 30 000, жёлтый — больше 20 000, оранжевый — больше 10 000, красный — меньше 10 000.</li>' +
			'<li>RU7 сейчас отсутствует в ответе wgstatus.com: клавиша показывает «нет данных», а когда сервер восстановится и появится в ответе — значение подставится автоматически.</li>' +
			'<li>Первая строка — штатный заголовок Stream Deck; он выключен по умолчанию, шрифт заголовка настраивается в приложении.</li>' +
			'<li>Вторую и третью строки рисует плагин в картинке клавиши, поэтому своя картинка на клавише их скроет — уберите её или задайте фон в настройках плагина.</li>' +
			'</ul>'
	},
	en: {
		sectionServer: 'Server',
		labelServer: 'Server',
		groupTotals: 'Region totals',
		groupClusters: 'Clusters',
		sectionUpdate: 'Refresh',
		labelInterval: 'Interval',
		unitSec: 'sec',
		hintInterval: 'How often to fetch data from wgstatus.com: 5–3600 seconds. Default is 15 seconds — the service refreshes its data at about the same rate.',
		sectionTitle: 'First line',
		titleInfo: 'The native key title (Title). It is off by default — enable it with the “Title” checkbox in the Stream Deck app, where its font, size and colour are also configured. While the second line shows the server name, the title stays empty so the name is not duplicated; type your own text in the second line if you want both.',
		sectionName: 'Second line — caption',
		labelNameText: 'Text',
		labelNameColor: 'Colour',
		labelShowName: 'Show the line',
		hintName: 'Leave empty to show the selected server name. You can type your own text (up to 40 characters). “Position” is the top of the line in pixels from the top edge of the key (0–144).',
		sectionValue: 'Third line — players online',
		labelPosition: 'Position',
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
		sectionUnit: 'Fourth line — “players” caption',
		labelShowUnit: 'Show the line',
		labelUnitText: 'Text',
		labelUnitColor: 'Colour',
		hintUnit: 'Leave empty to show “players” (in Russian — «игроков»). You can type your own text (up to 40 characters). “Position” is the top of the line in pixels from the top edge of the key (0–144).',
		labelColorize: 'Colour by thresholds',
		labelValueColor: 'Digit colour',
		hintValue: 'Font and size of the player count. “Position” is the top of the line in pixels from the top edge of the key (0–144). “Offline” and “no data” are written as words.',
		hintColorize: 'Clear the checkbox to use one colour for all numbers. “Offline” and “no data” are always red.',
		sectionColors: 'Colours and thresholds',
		levelGreen: 'Green',
		levelYellow: 'Yellow',
		levelOrange: 'Orange',
		levelRed: 'Red',
		moreThan: 'more than',
		lessThan: 'less than',
		unitPlayers: 'players',
		hintColors: 'Thresholds are in players online and must decrease: green > yellow > orange. Red is also used for “offline” and “no data”.',
		sectionBackground: 'Key background',
		bgEmpty: 'No background',
		bgPick: 'Choose image…',
		bgClear: 'Remove background',
		bgErrorRead: 'Could not read the file as an image.',
		hintBackground: 'Formats: PNG, JPEG, WEBP, BMP, GIF, SVG — the file is scaled to the key, re-encoded and stored in the settings. The plugin draws the background itself, so the numbers are always on top. You can also drag a file onto the preview. Important: remove any custom image set on the key in Stream Deck — it overrides the plugin’s image.',
		sectionLanguage: 'Language',
		labelLanguage: 'Language',
		hintLanguage: 'Language of the labels in this window and of the “offline” / “no data” labels on the key.',
		helpTitle: 'Help',
		helpBody:
			'<ul>' +
			'<li>Data comes from the public wgstatus.com API — the same service as https://wgstatus.com/wot. No key required.</li>' +
			'<li>The key shows players online: for a cluster (RU1–RU9, EU1–EU5, USC, SA, ASIA) or for a whole region (ALL, RU, EU, NA, ASIA, Steam).</li>' +
			'<li>The key refreshes on a timer; pressing the key refreshes the data immediately.</li>' +
			'<li>“No data” means the request failed or the service did not return the entry; “offline” means the server is marked offline in the API response.</li>' +
			'<li>The colour of the number depends on player-count thresholds (see “Colours and thresholds”): by default green — over 30 000, yellow — over 20 000, orange — over 10 000, red — under 10 000.</li>' +
			'<li>RU7 is currently missing from the wgstatus.com response: the key shows “no data”, and as soon as the server is back and appears in the response, the value is filled in automatically.</li>' +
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
	intervalInc: document.getElementById('intervalInc'),
	intervalDec: document.getElementById('intervalDec'),
	showName: document.getElementById('showName'),
	nameOnly: document.getElementById('nameOnly'),
	nameText: document.getElementById('nameText'),
	nameFontFamily: document.getElementById('nameFontFamily'),
	nameFontSize: document.getElementById('nameFontSize'),
	nameFontSizeInc: document.getElementById('nameFontSizeInc'),
	nameFontSizeDec: document.getElementById('nameFontSizeDec'),
	nameColor: document.getElementById('nameColor'),
	valueOnly: document.getElementById('valueOnly'),
	valueFontFamily: document.getElementById('valueFontFamily'),
	valueFontSize: document.getElementById('valueFontSize'),
	valueFontSizeInc: document.getElementById('valueFontSizeInc'),
	valueFontSizeDec: document.getElementById('valueFontSizeDec'),
	nameY: document.getElementById('nameY'),
	nameYDec: document.getElementById('nameYDec'),
	nameYInc: document.getElementById('nameYInc'),
	valueY: document.getElementById('valueY'),
	valueYDec: document.getElementById('valueYDec'),
	valueYInc: document.getElementById('valueYInc'),
	showUnit: document.getElementById('showUnit'),
	unitOnly: document.getElementById('unitOnly'),
	unitText: document.getElementById('unitText'),
	unitFontFamily: document.getElementById('unitFontFamily'),
	unitFontSize: document.getElementById('unitFontSize'),
	unitFontSizeInc: document.getElementById('unitFontSizeInc'),
	unitFontSizeDec: document.getElementById('unitFontSizeDec'),
	unitY: document.getElementById('unitY'),
	unitYDec: document.getElementById('unitYDec'),
	unitYInc: document.getElementById('unitYInc'),
	unitColor: document.getElementById('unitColor'),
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

function normalizeNameText(value) {
	const text = typeof value === 'string' ? value : '';
	return text.replace(/[\r\n\t]+/g, ' ').trim().slice(0, NAME_TEXT_MAX);
}

// Пороги окраски по числу игроков: должны убывать (green > yellow > orange).
// Считаем снизу вверх, как в src/servers.js.
function normalizeThresholds(raw) {
	const source = raw && typeof raw === 'object' ? raw : {};
	const min = LIMITS.threshold.min;
	const max = LIMITS.threshold.max;
	const orange = clampInt(source.orange, min, max, DEFAULTS.thresholds.orange);
	const yellow = clampInt(source.yellow, orange + 1, max, DEFAULTS.thresholds.yellow);
	const green = clampInt(source.green, yellow + 1, max, DEFAULTS.thresholds.green);
	return { green, yellow, orange };
}

function detectLanguage() {
	const lang = (navigator.language || 'ru').toLowerCase();
	return lang.startsWith('ru') ? 'ru' : 'en';
}

// Координаты по прежней раскладке (top/middle/bottom) — для старых настроек,
// где nameY / valueY ещё не сохранены. Повторяет legacyPositions из servers.js.
function legacyPositions(source, nameFontSize, valueFontSize) {
	const lines = [
		{ key: 'nameY', size: nameFontSize, fallback: DEFAULTS.nameY },
		{ key: 'valueY', size: valueFontSize, fallback: DEFAULTS.valueY }
	];

	const areaHeight = LAYOUT_BOTTOM - LAYOUT_TOP;
	let gap = LAYOUT_GAP;
	let sum = lines.reduce((acc, line) => acc + line.size, 0);
	let blockHeight = sum + gap * (lines.length - 1);

	if (blockHeight > areaHeight) {
		const scale = areaHeight / blockHeight;
		lines.forEach((line) => { line.size = Math.max(12, Math.floor(line.size * scale)); });
		sum = lines.reduce((acc, line) => acc + line.size, 0);
		gap = Math.max(0, Math.min(gap, Math.floor(areaHeight - sum)));
		blockHeight = sum + gap * (lines.length - 1);
	}

	const valign = LEGACY_VALIGNS.includes(source.valign) ? source.valign : 'middle';
	let top = valign === 'top' ? LAYOUT_TOP + 4
		: valign === 'bottom' ? LAYOUT_BOTTOM - blockHeight - 4
			: LAYOUT_TOP + (areaHeight - blockHeight) / 2;

	const result = { nameY: DEFAULTS.nameY, valueY: DEFAULTS.valueY };
	for (const line of lines) {
		result[line.key] = clampInt(Math.round(top), LIMITS.position.min, LIMITS.position.max, line.fallback);
		top += line.size + gap;
	}
	return result;
}

function normalize(raw) {
	const source = raw && typeof raw === 'object' ? raw : {};
	const colors = source.colors && typeof source.colors === 'object' ? source.colors : {};
	const language = source.language === 'ru' || source.language === 'en' ? source.language : DEFAULTS.language;

	const showName = typeof source.showName === 'boolean' ? source.showName : DEFAULTS.showName;
	const nameFontSize = clampInt(source.nameFontSize, LIMITS.fontSize.min, LIMITS.fontSize.max, DEFAULTS.nameFontSize);
	const valueFontSize = clampInt(source.valueFontSize, LIMITS.fontSize.min, LIMITS.fontSize.max, DEFAULTS.valueFontSize);

	// Старые настройки с valign — переводим в координаты строк; без valign —
	// новые значения по умолчанию.
	const legacy = LEGACY_VALIGNS.includes(source.valign)
		? legacyPositions(source, nameFontSize, valueFontSize)
		: { nameY: DEFAULTS.nameY, valueY: DEFAULTS.valueY };

	return {
		server: findServer(source.server).id,
		interval: clampInt(source.interval, LIMITS.interval.min, LIMITS.interval.max, DEFAULTS.interval),
		language,

		showName,
		nameText: normalizeNameText(source.nameText),
		nameFontFamily: FONTS.includes(source.nameFontFamily) ? source.nameFontFamily : DEFAULTS.nameFontFamily,
		nameFontSize,
		nameColor: normalizeColor(source.nameColor, DEFAULTS.nameColor),

		valueFontFamily: FONTS.includes(source.valueFontFamily) ? source.valueFontFamily : DEFAULTS.valueFontFamily,
		valueFontSize,
		colorize: typeof source.colorize === 'boolean' ? source.colorize : DEFAULTS.colorize,

		// четвёртая строка — подпись «игроков»; старый showUnit тоже её включает
		showUnit: typeof source.showUnit === 'boolean' ? source.showUnit : DEFAULTS.showUnit,
		unitText: normalizeNameText(source.unitText),
		unitFontFamily: FONTS.includes(source.unitFontFamily) ? source.unitFontFamily : DEFAULTS.unitFontFamily,
		unitFontSize: clampInt(source.unitFontSize, LIMITS.fontSize.min, LIMITS.fontSize.max, DEFAULTS.unitFontSize),
		unitColor: normalizeColor(source.unitColor, DEFAULTS.unitColor),

		// положение строк по вертикали: верх строки в пикселях от верха клавиши
		nameY: clampInt(source.nameY, LIMITS.position.min, LIMITS.position.max, legacy.nameY),
		valueY: clampInt(source.valueY, LIMITS.position.min, LIMITS.position.max, legacy.valueY),
		unitY: clampInt(source.unitY, LIMITS.position.min, LIMITS.position.max, DEFAULTS.unitY),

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
		const text = t(node.getAttribute('data-i18n-title'));
		node.title = text;
		node.setAttribute('aria-label', text);
	});
	el.helpBody.innerHTML = t('helpBody');
}

function serverLabel(server, language) {
	const place = language === 'en' ? server.placeEn : server.place;
	return place ? `${server.name} — ${place}` : server.name;
}

function fillServerList() {
	const language = settings ? settings.language : 'ru';
	const current = el.server.value || (settings && settings.server) || DEFAULTS.server;
	el.server.innerHTML = '';

	const groups = [
		{ title: t('groupTotals'), items: SERVERS.filter((server) => server.kind === 'total') },
		{ title: t('groupClusters'), items: SERVERS.filter((server) => server.kind === 'cluster') }
	];

	groups.forEach((group) => {
		const optgroup = document.createElement('optgroup');
		optgroup.label = group.title;
		group.items.forEach((server) => {
			const option = document.createElement('option');
			option.value = server.id;
			option.textContent = serverLabel(server, language);
			optgroup.appendChild(option);
		});
		el.server.appendChild(optgroup);
	});

	el.server.value = current;
}

function fillFontList() {
	[el.nameFontFamily, el.valueFontFamily, el.unitFontFamily].forEach((select) => {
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
	el.valueFontFamily.value = settings.valueFontFamily;
	el.valueFontSize.value = String(settings.valueFontSize);
	el.nameY.value = String(settings.nameY);
	el.valueY.value = String(settings.valueY);
	el.showUnit.checked = settings.showUnit;
	el.unitText.value = settings.unitText;
	el.unitText.placeholder = settings.language === 'en' ? '(players)' : '(игроков)';
	el.unitFontFamily.value = settings.unitFontFamily;
	el.unitFontSize.value = String(settings.unitFontSize);
	el.unitY.value = String(settings.unitY);
	el.unitColor.value = settings.unitColor;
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
	el.redRule.textContent = `${t('lessThan')} ${settings.thresholds.orange} ${t('unitPlayers')}`;

	const server = findServer(settings.server);
	el.serverDetail.textContent = server.kind === 'total'
		? `wgstatus.com · ${server.total}`
		: `wgstatus.com · ${server.cluster} · ${server.server}`;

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
// цвета уровней и пороги. Стрелки на границах диапазона отключаются.
function updateEnabledState() {
	const showName = settings.showName;
	const colorize = settings.colorize;
	const showUnit = settings.showUnit;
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
	if (showName) {
		el.nameYDec.disabled = settings.nameY <= pos.min;
		el.nameYInc.disabled = settings.nameY >= pos.max;
		el.nameFontSizeDec.disabled = settings.nameFontSize <= fs.min;
		el.nameFontSizeInc.disabled = settings.nameFontSize >= fs.max;
	}

	el.valueYDec.disabled = settings.valueY <= pos.min;
	el.valueYInc.disabled = settings.valueY >= pos.max;
	el.valueFontSizeDec.disabled = settings.valueFontSize <= fs.min;
	el.valueFontSizeInc.disabled = settings.valueFontSize >= fs.max;

	// Четвёртая строка: скрыта — её настройки недоступны.
	el.unitOnly.classList.toggle('is-disabled', !showUnit);
	[el.unitText, el.unitFontFamily, el.unitFontSize, el.unitY, el.unitColor,
		el.unitFontSizeInc, el.unitFontSizeDec, el.unitYDec, el.unitYInc].forEach((input) => {
		input.disabled = !showUnit;
	});
	if (showUnit) {
		el.unitYDec.disabled = settings.unitY <= pos.min;
		el.unitYInc.disabled = settings.unitY >= pos.max;
		el.unitFontSizeDec.disabled = settings.unitFontSize <= fs.min;
		el.unitFontSizeInc.disabled = settings.unitFontSize >= fs.max;
	}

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
	settings.server = findServer(el.server.value).id;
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

function onValueFontChange() {
	settings.valueFontFamily = el.valueFontFamily.value;
	save();
}

function onValueSizeChange() {
	settings.valueFontSize = clampInt(el.valueFontSize.value, LIMITS.fontSize.min, LIMITS.fontSize.max, settings.valueFontSize);
	save();
}

function onNameYChange() {
	settings.nameY = clampInt(el.nameY.value, LIMITS.position.min, LIMITS.position.max, settings.nameY);
	save();
}

function onValueYChange() {
	settings.valueY = clampInt(el.valueY.value, LIMITS.position.min, LIMITS.position.max, settings.valueY);
	save();
}

// Шаг положения стрелками: ▲ (вверх) — уменьшение, ▼ (вниз) — увеличение.
function stepPosition(key, delta) {
	const min = LIMITS.position.min;
	const max = LIMITS.position.max;
	const current = clampInt(settings[key], min, max, DEFAULTS[key]);
	settings[key] = clampInt(current + delta, min, max, current);
	save();
}

function onNameYDec() {
	stepPosition('nameY', -1);
}

function onNameYInc() {
	stepPosition('nameY', 1);
}

function onValueYDec() {
	stepPosition('valueY', -1);
}

function onValueYInc() {
	stepPosition('valueY', 1);
}

function onUnitTextChange() {
	settings.unitText = normalizeNameText(el.unitText.value);
	save();
}

function onUnitFontChange() {
	settings.unitFontFamily = el.unitFontFamily.value;
	save();
}

function onUnitSizeChange() {
	settings.unitFontSize = clampInt(el.unitFontSize.value, LIMITS.fontSize.min, LIMITS.fontSize.max, settings.unitFontSize);
	save();
}

function onUnitYChange() {
	settings.unitY = clampInt(el.unitY.value, LIMITS.position.min, LIMITS.position.max, settings.unitY);
	save();
}

function onUnitYDec() {
	stepPosition('unitY', -1);
}

function onUnitYInc() {
	stepPosition('unitY', 1);
}

function onUnitColorChange() {
	settings.unitColor = normalizeColor(el.unitColor.value, settings.unitColor);
	save();
}

// Размер шрифта стрелками: ▲ — крупнее, ▼ — мельче, шаг 1 px.
function moveSize(key, delta) {
	const current = clampInt(settings[key], LIMITS.fontSize.min, LIMITS.fontSize.max, DEFAULTS[key]);
	settings[key] = clampInt(current + delta, LIMITS.fontSize.min, LIMITS.fontSize.max, current);
	save();
}

// Период обновления стрелками: ▲ — дольше, ▼ — короче, шаг 1 с.
function moveInterval(delta) {
	const current = clampInt(settings.interval, LIMITS.interval.min, LIMITS.interval.max, DEFAULTS.interval);
	const next = clampInt(current + delta, LIMITS.interval.min, LIMITS.interval.max, current);
	if (next === settings.interval) return;
	settings.interval = next;
	save();
}

// Порог окраски стрелками: ▲ — больше, ▼ — меньше, шаг 1 игрок;
// порядок green > yellow > orange восстанавливается normalizeThresholds.
function moveThreshold(key, delta) {
	const th = LIMITS.threshold;
	const current = settings.thresholds[key];
	const next = clampInt(current + delta, th.min, th.max, current);
	if (next === current) return;
	settings.thresholds = normalizeThresholds(Object.assign({}, settings.thresholds, { [key]: next }));
	save();
}

function onThresholdChange() {
	settings.thresholds = normalizeThresholds({
		green: el.thresholdGreen.value,
		yellow: el.thresholdYellow.value,
		orange: el.thresholdOrange.value
	});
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
		value: normalizeColor(el.valueColor.value, settings.colors.value)
	};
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
		console.warn('[StatusWoT] fetch по пути не сработал:', err && err.message);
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
		console.warn('[StatusWoT] background:', err && err.message);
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
el.valueFontFamily.addEventListener('change', onValueFontChange);
el.valueFontSize.addEventListener('change', onValueSizeChange);
el.valueFontSize.addEventListener('blur', onValueSizeChange);
el.nameY.addEventListener('change', onNameYChange);
el.nameY.addEventListener('blur', onNameYChange);
el.valueY.addEventListener('change', onValueYChange);
el.valueY.addEventListener('blur', onValueYChange);
el.nameYDec.addEventListener('click', onNameYDec);
el.nameYInc.addEventListener('click', onNameYInc);
el.valueYDec.addEventListener('click', onValueYDec);
el.valueYInc.addEventListener('click', onValueYInc);
// Стрелки размера шрифта: ▲ — крупнее, ▼ — мельче, шаг 1 px.
[['nameFontSizeInc', 'nameFontSize', 1], ['nameFontSizeDec', 'nameFontSize', -1],
	['valueFontSizeInc', 'valueFontSize', 1], ['valueFontSizeDec', 'valueFontSize', -1],
	['unitFontSizeInc', 'unitFontSize', 1], ['unitFontSizeDec', 'unitFontSize', -1]].forEach(([id, key, delta]) => {
	el[id].addEventListener('click', () => moveSize(key, delta));
});
// Стрелки периода обновления: ▲ — дольше, ▼ — короче, шаг 1 с.
el.intervalInc.addEventListener('click', () => moveInterval(1));
el.intervalDec.addEventListener('click', () => moveInterval(-1));
// Стрелки порогов окраски: ▲ — больше, ▼ — меньше, шаг 1 игрок.
[['thresholdGreenInc', 'green', 1], ['thresholdGreenDec', 'green', -1],
	['thresholdYellowInc', 'yellow', 1], ['thresholdYellowDec', 'yellow', -1],
	['thresholdOrangeInc', 'orange', 1], ['thresholdOrangeDec', 'orange', -1]].forEach(([id, key, delta]) => {
	el[id].addEventListener('click', () => moveThreshold(key, delta));
});
el.showUnit.addEventListener('change', onShowUnitChange);
el.unitText.addEventListener('change', onUnitTextChange);
el.unitText.addEventListener('blur', onUnitTextChange);
el.unitFontFamily.addEventListener('change', onUnitFontChange);
el.unitFontSize.addEventListener('change', onUnitSizeChange);
el.unitFontSize.addEventListener('blur', onUnitSizeChange);
el.unitY.addEventListener('change', onUnitYChange);
el.unitY.addEventListener('blur', onUnitYChange);
el.unitYDec.addEventListener('click', onUnitYDec);
el.unitYInc.addEventListener('click', onUnitYInc);
el.unitColor.addEventListener('change', onUnitColorChange);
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
