/*
  Отрисовка клавиши: картинка 144×144 в виде SVG data-URI.

  Все три строки рисует плагин, каждая со своим шрифтом, размером, цветом и
  положением по вертикали (Y верхнего края в пикселях от верха клавиши, 0..144).
  По горизонтали текст всегда по центру.
*/

import {
  DEFAULT_COLORS,
  DEFAULT_FONT_FAMILY,
  DEFAULT_LINE1_COLOR,
  DEFAULT_LINE1_FONT_SIZE,
  DEFAULT_LINE1_Y,
  DEFAULT_LINE2_FONT_SIZE,
  DEFAULT_LINE2_Y,
  DEFAULT_LINE3_COLOR,
  DEFAULT_LINE3_FONT_SIZE,
  DEFAULT_LINE3_Y
} from './servers.js';

// Подписи, зависящие от выбранного языка клавиши.
export const LABELS = {
  ru: { unavailable: 'недоступен', unit: 'мс' },
  en: { unavailable: 'unavailable', unit: 'ms' }
};

export const CARD = { width: 144, height: 144 };
const CONTENT_MAX_WIDTH = 132; // горизонтальный запас по краям клавиши

export function colorFor(ms, settings) {
  const thresholds = (settings && settings.thresholds) || {};
  const colors = Object.assign({}, DEFAULT_COLORS, (settings && settings.colors) || {});
  const green = Number.isFinite(thresholds.green) ? thresholds.green : 45;
  const yellow = Number.isFinite(thresholds.yellow) ? thresholds.yellow : 90;
  const orange = Number.isFinite(thresholds.orange) ? thresholds.orange : 140;

  if (ms === null || !Number.isFinite(ms)) return colors.orange;
  if (ms <= green) return colors.green;
  if (ms <= yellow) return colors.yellow;
  if (ms <= orange) return colors.orange;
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

function fitFontSize(text, fontSize) {
  const em = textWidthEm(text);
  const byWidth = em ? CONTENT_MAX_WIDTH / em : fontSize;
  // Ниже 10 px текст нечитаем, поэтому дальше не уменьшаем.
  return Math.max(10, Math.min(fontSize, Math.floor(byWidth)));
}

// Верх строки в пикселях: число из настроек, но строка не выходит за клавишу.
function lineTop(requested, size) {
  const value = Number.isFinite(Number(requested)) ? Number(requested) : 0;
  const maxTop = Math.max(0, CARD.height - size);
  return Math.min(Math.max(0, value), maxTop);
}

// Текст строки 1: своя надпись или имя выбранного сервера.
export function line1Text(serverName, settings) {
  const s = settings || {};
  const custom = typeof s.line1Text === 'string' ? s.line1Text.trim() : '';
  return custom || serverName || '';
}

// Текст строки 2: своя надпись или измеренный пинг (без единицы).
export function pingText(last, settings) {
  const s = settings || {};
  const labels = LABELS[s.language === 'en' ? 'en' : 'ru'];
  const custom = typeof s.line2Text === 'string' ? s.line2Text.trim() : '';
  if (custom) return { text: custom, custom: true, ok: Boolean(last && last.ok), ms: last ? last.ms : null };
  if (!last) return { text: '…', custom: false, ok: false, ms: null };
  if (!last.ok) return { text: labels.unavailable, custom: false, ok: false, ms: null };
  return { text: String(last.ms === null ? '?' : last.ms), custom: false, ok: true, ms: last.ms };
}

// Текст строки 3: своя надпись или единица «мс» / «ms».
export function line3Text(settings) {
  const s = settings || {};
  const labels = LABELS[s.language === 'en' ? 'en' : 'ru'];
  const custom = typeof s.line3Text === 'string' ? s.line3Text.trim() : '';
  return custom || labels.unit;
}

export function buildSvg(last, settings, options) {
  const s = settings || {};
  const opts = options || {};
  const colors = Object.assign({}, DEFAULT_COLORS, s.colors || {});

  // Каждая строка ставится по своему Y верхнего края (пиксели, 0..144).
  const lines = [];

  if (s.showLine1 !== false) {
    const text = line1Text(opts.serverName || '', s);
    if (text) {
      const size = fitFontSize(text, Number(s.line1Size) || DEFAULT_LINE1_FONT_SIZE);
      lines.push({
        text,
        size,
        top: lineTop(s.line1Y !== undefined ? s.line1Y : DEFAULT_LINE1_Y, size),
        font: s.line1Font || DEFAULT_FONT_FAMILY,
        fill: s.line1Color || DEFAULT_LINE1_COLOR
      });
    }
  }

  {
    const ping = pingText(last, s);
    const size = fitFontSize(ping.text, Number(s.line2Size) || DEFAULT_LINE2_FONT_SIZE);
    lines.push({
      text: ping.text,
      size,
      top: lineTop(s.line2Y !== undefined ? s.line2Y : DEFAULT_LINE2_Y, size),
      font: s.line2Font || DEFAULT_FONT_FAMILY,
      fill: s.colorize === false
        ? (colors.value || DEFAULT_LINE1_COLOR)
        : (ping.ok ? colorFor(ping.ms, s) : colors.red)
    });
  }

  if (s.showLine3 !== false) {
    const text = line3Text(s);
    if (text) {
      const size = fitFontSize(text, Number(s.line3Size) || DEFAULT_LINE3_FONT_SIZE);
      lines.push({
        text,
        size,
        top: lineTop(s.line3Y !== undefined ? s.line3Y : DEFAULT_LINE3_Y, size),
        font: s.line3Font || DEFAULT_FONT_FAMILY,
        fill: s.line3Color || DEFAULT_LINE3_COLOR
      });
    }
  }

  // Оптическая посадка строки: базовая линия на 0.8 кегля ниже верха строки.
  const nodes = lines.map((line) => {
    const baseline = Math.round(line.top + line.size * 0.8);
    const stack = `${escapeXml(line.font)}, Segoe UI, Arial, sans-serif`;
    const common = `x="${CARD.width / 2}" y="${baseline}" text-anchor="middle" ` +
      `font-family="${stack}" font-weight="700"`;
    return { common, sizeAttr: ` font-size="${line.size}"`, inner: escapeXml(line.text), fill: line.fill };
  });

  // Своя картинка-фон: рисуется под строками. Так же поступают плагины вроде
  // System Vitals — фон становится частью картинки клавиши, поэтому текст
  // всегда виден поверх него. Картинку, поставленную на клавишу средствами
  // Stream Deck, этим путём не перебить: своя картинка клавиши имеет
  // приоритет над setImage (документация SDK, «Display Precedence»).
  const background = typeof s.background === 'string' ? s.background : '';
  const backgroundNode = background
    ? `<image x="0" y="0" width="${CARD.width}" height="${CARD.height}" ` +
      `preserveAspectRatio="xMidYMid slice" href="${background}" xlink:href="${background}"/>`
    : '';

  // На фотографии строкам нужна тёмная обводка, иначе они теряются.
  const text = nodes.map((node) => {
    const shadow = background
      ? `<text ${node.common}${node.sizeAttr} fill="#0b0f14" fill-opacity="0.5" stroke="#0b0f14" ` +
        'stroke-opacity="0.5" stroke-width="6" stroke-linejoin="round">' + `${node.inner}</text>`
      : '';
    return `${shadow}<text ${node.common}${node.sizeAttr} fill="${node.fill}">${node.inner}</text>`;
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
