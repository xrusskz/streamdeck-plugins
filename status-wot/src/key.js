/*
  Отрисовка клавиши: картинка 144×144 в виде SVG data-URI.

  Вторая строка — надпись (по умолчанию имя сервера), третья — число
  игроков онлайн. Обе рисует плагин, поэтому фон и цвета полностью
  под нашим контролем.
*/

import {
	DEFAULT_COLORS,
	DEFAULT_FONT_FAMILY,
	DEFAULT_NAME_COLOR,
	DEFAULT_NAME_FONT_SIZE,
	DEFAULT_NAME_Y,
	DEFAULT_THRESHOLDS,
	DEFAULT_UNIT_COLOR,
	DEFAULT_UNIT_FONT_SIZE,
	DEFAULT_UNIT_Y,
	DEFAULT_VALUE_FONT_SIZE,
	DEFAULT_VALUE_Y
} from './servers.js';

// Подписи, зависящие от выбранного языка клавиши.
export const LABELS = {
	ru: { offline: 'офлайн', noData: 'нет данных', unit: 'игроков' },
	en: { offline: 'offline', noData: 'no data', unit: 'players' }
};

export const CARD = { width: 144, height: 144 };
const CONTENT_MAX_WIDTH = 132; // горизонтальный запас по краям клавиши

// Цвет по числу игроков онлайн. Пороги (по умолчанию 30000 / 20000 / 10000)
// задаются в настройках и убывают: зелёный — строго больше green, жёлтый —
// строго больше yellow, оранжевый — строго больше orange, иначе красный.
// Для «офлайн» и «нет данных» (online не число) — всегда красный.
export function colorForOnline(online, settings) {
	const colors = Object.assign({}, DEFAULT_COLORS, (settings && settings.colors) || {});
	const thresholds = Object.assign({}, DEFAULT_THRESHOLDS, (settings && settings.thresholds) || {});
	const count = Number(online);
	if (online === null || online === undefined || !Number.isFinite(count)) return colors.red;
	if (count > thresholds.green) return colors.green;
	if (count > thresholds.yellow) return colors.yellow;
	if (count > thresholds.orange) return colors.orange;
	return colors.red;
}

function escapeXml(text) {
	return String(text)
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&apos;');
}

// Грубая оценка ширины строки в долях кегля — так текст подгоняется
// под ширину клавиши без реальных измерений шрифта.
function textWidthEm(text) {
	let em = 0;
	for (const char of String(text)) {
		if (char === ' ') em += 0.3;
		else if (/[0-9]/.test(char)) em += 0.58;
		else if (/[.,:;!|]/.test(char)) em += 0.3;
		else if (/[A-ZА-Я]/.test(char)) em += 0.66;
		else em += 0.56;
	}
	return em;
}

function fitFontSize(text, fontSize, maxHeight, maxWidth) {
	const em = textWidthEm(text);
	const widthLimit = Number.isFinite(maxWidth) ? maxWidth : CONTENT_MAX_WIDTH;
	const byWidth = em ? widthLimit / em : fontSize;
	const byHeight = Number.isFinite(maxHeight) ? maxHeight : fontSize;
	// Ниже 10 px текст нечитаем, поэтому дальше не уменьшаем.
	return Math.max(10, Math.min(fontSize, Math.floor(byWidth), Math.floor(byHeight)));
}

// Область для нижних строк больше не вычисляется: каждая строка ставится
// по своей координате nameY / valueY (верх строки в пикселях от верха клавиши).

// 40661 → «40 661»: разряды разделяются тонким пробелом, так число
// остаётся читаемым и не расползается по ширине клавиши.
export function formatNumber(value) {
	const digits = String(Math.trunc(Math.abs(value)));
	const sign = value < 0 ? '-' : '';
	return sign + digits.replace(/\B(?=(\d{3})+(?!\d))/g, '\u2009');
}

// Текст второй строки: имя выбранного сервера либо своя надпись.
export function nameText(serverName, settings) {
	const s = settings || {};
	const custom = typeof s.nameText === 'string' ? s.nameText.trim() : '';
	return custom || serverName;
}

// Текст третьей строки: число игроков онлайн.
export function valueText(last, settings) {
	const s = settings || {};
	const labels = LABELS[s.language === 'en' ? 'en' : 'ru'];

	if (!last) return { text: '…', state: 'unknown', showDigits: false };
	if (last.error) return { text: labels.noData, state: 'unknown', showDigits: false };
	if (last.state === 'offline') return { text: labels.offline, state: 'offline', showDigits: false };
	if (last.online === null || last.online === undefined) {
		return { text: labels.noData, state: 'unknown', showDigits: false };
	}

	return {
		text: formatNumber(last.online),
		state: last.state,
		showDigits: true
	};
}

// Текст четвёртой строки: своя подпись либо «игроков» / «players» по языку.
export function unitText(settings) {
	const s = settings || {};
	const labels = LABELS[s.language === 'en' ? 'en' : 'ru'];
	const custom = typeof s.unitText === 'string' ? s.unitText.trim() : '';
	return custom || labels.unit;
}

// Первая строка — штатный заголовок клавиши (Title). Если вторая строка и так
// показывает имя сервера, заголовок остаётся пустым: иначе у клавиш с
// включённым Title имя выводилось бы дважды.
export function buildTitle(serverName, settings) {
	const s = settings || {};
	const customText = String(s.nameText || '').trim();
	const showsServerName = s.showName !== false && !customText;
	return showsServerName ? '' : serverName;
}

export function buildSvg(last, settings, options) {
	const s = settings || {};
	const opts = options || {};
	const colors = Object.assign({}, DEFAULT_COLORS, s.colors || {});

	// Вторая строка — надпись (скрывается чекбоксом), третья — число игроков
	// (всегда), четвёртая — подпись «игроков» (скрывается чекбоксом).
	// Все три рисует плагин; положение по вертикали у каждой своё —
	// nameY / valueY / unitY (верх строки в пикселях от верха клавиши).
	const lines = [];

	const nameLabel = nameText(opts.serverName || '', s);
	if (s.showName !== false && nameLabel) {
		const nameY = Number(s.nameY);
		lines.push({
			text: nameLabel,
			top: Number.isFinite(nameY) ? nameY : DEFAULT_NAME_Y,
			size: fitFontSize(nameLabel, Number(s.nameFontSize) || DEFAULT_NAME_FONT_SIZE, Infinity, CONTENT_MAX_WIDTH),
			font: s.nameFontFamily || DEFAULT_FONT_FAMILY,
			fill: s.nameColor || DEFAULT_NAME_COLOR
		});
	}

	{
		const value = valueText(last, s);
		const valueY = Number(s.valueY);
		// Офлайн и «нет данных» — всегда красные; число — по порогам или одним цветом.
		const valueFill = !value.showDigits
			? colors.red
			: (s.colorize === false ? colors.value : colorForOnline(last.online, s));
		lines.push({
			text: value.text,
			top: Number.isFinite(valueY) ? valueY : DEFAULT_VALUE_Y,
			size: fitFontSize(value.text, Number(s.valueFontSize) || DEFAULT_VALUE_FONT_SIZE, Infinity, CONTENT_MAX_WIDTH),
			font: s.valueFontFamily || DEFAULT_FONT_FAMILY,
			fill: valueFill
		});
	}

	const unitLabel = unitText(s);
	if (s.showUnit !== false && unitLabel) {
		const unitY = Number(s.unitY);
		lines.push({
			text: unitLabel,
			top: Number.isFinite(unitY) ? unitY : DEFAULT_UNIT_Y,
			size: fitFontSize(unitLabel, Number(s.unitFontSize) || DEFAULT_UNIT_FONT_SIZE, Infinity, CONTENT_MAX_WIDTH),
			font: s.unitFontFamily || DEFAULT_FONT_FAMILY,
			fill: s.unitColor || DEFAULT_UNIT_COLOR
		});
	}

	// Оптическая посадка строки: базовая линия на 0.8 кегля ниже верха строки.
	const nodes = lines.map((line) => {
		const baseline = Math.round(line.top + line.size * 0.8);
		const stack = `${escapeXml(line.font)}, Segoe UI, Arial, sans-serif`;
		const common = `x="${CARD.width / 2}" y="${baseline}" text-anchor="middle" ` +
			`font-family="${stack}" font-weight="700" font-size="${line.size}"`;
		return { common, inner: escapeXml(line.text), fill: line.fill };
	});

	// Своя картинка-фон: рисуется под строками.
	const background = typeof s.background === 'string' ? s.background : '';
	const backgroundNode = background
		? `<image x="0" y="0" width="${CARD.width}" height="${CARD.height}" ` +
			`preserveAspectRatio="xMidYMid slice" href="${background}" xlink:href="${background}"/>`
		: '';

	// На фотографии строкам нужна тёмная обводка, иначе они теряются.
	const text = nodes.map((node) => {
		const shadow = background
			? `<text ${node.common} fill="#0b0f14" fill-opacity="0.5" stroke="#0b0f14" ` +
				'stroke-opacity="0.5" stroke-width="6" stroke-linejoin="round">' + `${node.inner}</text>`
			: '';
		return `${shadow}<text ${node.common} fill="${node.fill}">${node.inner}</text>`;
	}).join('');

	return (
		`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" ` +
		`width="${CARD.width}" height="${CARD.height}" ` +
		`viewBox="0 0 ${CARD.width} ${CARD.height}">` +
		'<rect x="3" y="3" width="138" height="138" rx="16" fill="#0e1319" stroke="#2b3542" stroke-width="2"/>' +
		backgroundNode +
		text +
		'</svg>'
	);
}

export function svgDataUri(svg) {
	return 'data:image/svg+xml;charset=utf8,' + encodeURIComponent(svg);
}
