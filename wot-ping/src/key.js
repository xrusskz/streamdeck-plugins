/*
  Отрисовка клавиши: картинка 144×144 в виде SVG data-URI.

  Вторая строка — надпись (по умолчанию имя сервера), третья — пинг.
  Обе рисует плагин, поэтому фон и цвета полностью под нашим контролем.
*/

import {
  DEFAULT_COLORS,
  DEFAULT_FONT_FAMILY,
  DEFAULT_NAME_COLOR,
  DEFAULT_NAME_FONT_SIZE,
  DEFAULT_PING_FONT_SIZE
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

function fitFontSize(text, fontSize, maxHeight, maxWidth) {
  const em = textWidthEm(text);
  const widthLimit = Number.isFinite(maxWidth) ? maxWidth : CONTENT_MAX_WIDTH;
  const byWidth = em ? widthLimit / em : fontSize;
  const byHeight = Number.isFinite(maxHeight) ? maxHeight : fontSize;
  // Ниже 10 px текст нечитаем, поэтому дальше не уменьшаем.
  return Math.max(10, Math.min(fontSize, Math.floor(byWidth), Math.floor(byHeight)));
}

// Область для нижних строк: заголовок рисует сам Stream Deck,
// поэтому позиция зависит от его выравнивания и размера шрифта.
function valueArea(options) {
  const opts = options || {};
  if (opts.showTitle === false) return { top: 8, bottom: CARD.height - 6 };

  const titleSize = Number(opts.titleFontSize) || 12;
  const titleHeight = Math.min(76, Math.max(24, Math.round(titleSize * 2.5)));
  const alignment = opts.titleAlignment || 'top';

  if (alignment === 'bottom') {
    return { top: 6, bottom: CARD.height - 6 - titleHeight };
  }
  if (alignment === 'middle') {
    return { top: Math.min(72 + Math.round(titleHeight / 2) + 2, CARD.height - 24), bottom: CARD.height - 6 };
  }
  return { top: titleHeight + 4, bottom: CARD.height - 6 };
}

// Текст второй строки: имя выбранного сервера либо своя надпись.
export function nameText(serverName, settings) {
  const s = settings || {};
  const custom = typeof s.nameText === 'string' ? s.nameText.trim() : '';
  return custom || serverName;
}
// Текст третьей строки: измеренный пинг.
export function pingText(last, settings) {
  const s = settings || {};
  const labels = LABELS[s.language === 'en' ? 'en' : 'ru'];
  if (!last) return { text: '…', ok: false };
  if (!last.ok) return { text: labels.unavailable, ok: false };
  const digits = String(last.ms === null ? '?' : last.ms);
  return { text: s.showUnit === false ? digits : `${digits} ${labels.unit}`, ok: true, ms: last.ms };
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
  const labels = LABELS[s.language === 'en' ? 'en' : 'ru'];

  const area = valueArea(opts);
  const areaHeight = area.bottom - area.top;

  // Вторая строка — надпись (скрывается чекбоксом), третья — пинг (всегда).
  // Обе рисует плагин, обе располагаются вместе по выбранному выравниванию.
  const lines = [];

  const nameLabel = nameText(opts.serverName || '', s);
  if (s.showName !== false && nameLabel) {
    lines.push({
      text: nameLabel,
      size: fitFontSize(nameLabel, Number(s.nameFontSize) || DEFAULT_NAME_FONT_SIZE, Infinity, CONTENT_MAX_WIDTH),
      font: s.nameFontFamily || DEFAULT_FONT_FAMILY,
      fill: s.nameColor || DEFAULT_NAME_COLOR
    });
  }

  {
    const ping = pingText(last, s);
    lines.push({
      text: ping.text,
      size: fitFontSize(ping.text, Number(s.pingFontSize) || DEFAULT_PING_FONT_SIZE, Infinity, CONTENT_MAX_WIDTH),
      font: s.pingFontFamily || DEFAULT_FONT_FAMILY,
      fill: ping.ok
        ? (s.colorize === false ? colors.value : colorFor(ping.ms, s))
        : colors.red,
      unit: ping.ok && s.showUnit !== false ? labels.unit : '',
      digits: ping.ok ? String(last.ms === null ? '?' : last.ms) : ping.text
    });
  }

  // Блок из двух строк должен влезть в свободную от заголовка часть клавиши:
  // если не влезает — уменьшаем обе строки одинаково, пропорции сохраняются.
  let gap = 6;
  let blockHeight = lines.reduce((sum, line) => sum + line.size, 0) + gap * Math.max(0, lines.length - 1);
  if (lines.length && blockHeight > areaHeight) {
    const scale = areaHeight / blockHeight;
    lines.forEach((line) => { line.size = Math.max(12, Math.floor(line.size * scale)); });
    const sum = lines.reduce((acc, line) => acc + line.size, 0);
    gap = Math.max(0, Math.min(gap, Math.floor(areaHeight - sum)));
    blockHeight = sum + gap * Math.max(0, lines.length - 1);
  }

  const valign = s.valign === 'top' || s.valign === 'bottom' ? s.valign : 'middle';
  let top = valign === 'top' ? area.top + 4
    : valign === 'bottom' ? area.bottom - blockHeight - 4
      : area.top + (areaHeight - blockHeight) / 2;

  // Оптическая посадка строки: базовая линия на 0.8 кегля ниже верха строки.
  const nodes = lines.map((line) => {
    const baseline = Math.round(top + line.size * 0.8);
    top += line.size + gap;
    const stack = `${escapeXml(line.font)}, Segoe UI, Arial, sans-serif`;
    const common = `x="${CARD.width / 2}" y="${baseline}" text-anchor="middle" ` +
      `font-family="${stack}" font-weight="700"`;
    if (line.unit) {
      const unitSize = Math.max(9, Math.round(line.size * 0.42));
      return {
        common,
        sizeAttr: '',
        inner: `<tspan font-size="${line.size}">${escapeXml(line.digits)}</tspan>` +
          `<tspan font-size="${unitSize}" fill="${colors.unit}"> ${escapeXml(line.unit)}</tspan>`,
        fill: line.fill
      };
    }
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
