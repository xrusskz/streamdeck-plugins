/*
  Отрисовка клавиши: картинка 144×144 в виде SVG data-URI.

  Строки клавиши:
    1. Штатный заголовок (Title) — рисует сам Stream Deck, по умолчанию выключен.
    2. Надпись: по умолчанию имя сервера (скрывается чекбоксом).
    3. Пинг: свой шрифт и размер, окраска по порогам.
    4. Игроки: онлайн сервера с wgstatus.com (скрывается чекбоксом).
*/

import {
  DEFAULT_COLORS,
  DEFAULT_FONT_FAMILY,
  DEFAULT_NAME_COLOR,
  DEFAULT_NAME_FONT_SIZE,
  DEFAULT_PING_FONT_SIZE,
  DEFAULT_PLAYERS_COLOR,
  DEFAULT_PLAYERS_FONT_SIZE,
  LINE_Y_MIN,
  LINE_Y_MAX,
  PLAYERS_PLACEHOLDER
} from './servers.js';

// Подписи, зависящие от выбранного языка клавиши.
export const LABELS = {
  ru: { unavailable: 'нет сети', unit: 'мс', players: 'игроков' },
  en: { unavailable: 'offline', unit: 'ms', players: 'players' }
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
    else if (/[.,:;!|—–-]/.test(char)) em += 0.42;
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

// Область для строк: заголовок рисует сам Stream Deck,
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

// Текст четвёртой строки: онлайн сервера. null — данных нет.
export function playersText(online) {
  if (!Number.isFinite(online) || online === null) return { text: PLAYERS_PLACEHOLDER, ok: false };
  return { text: formatCount(online), ok: true };
}

// Положение строки по вертикали: число 0–144 либо null (авто-раскладка).
export function lineY(value) {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  if (!Number.isFinite(num)) return null;
  return Math.min(LINE_Y_MAX, Math.max(LINE_Y_MIN, Math.round(num)));
}

// 59195 -> "59 195"; на клавише пробел читается лучше, чем слитные цифры.
export function formatCount(value) {
  const num = Math.round(Number(value));
  if (!Number.isFinite(num)) return PLAYERS_PLACEHOLDER;
  return String(num).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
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

export function buildSvg(last, online, settings, options) {
  const s = settings || {};
  const opts = options || {};
  const colors = Object.assign({}, DEFAULT_COLORS, s.colors || {});
  const labels = LABELS[s.language === 'en' ? 'en' : 'ru'];

  const area = valueArea(opts);
  const areaHeight = area.bottom - area.top;

  const lines = [];

  // Вторая строка — надпись (скрывается чекбоксом).
  const nameLabel = nameText(opts.serverName || '', s);
  if (s.showName !== false && nameLabel) {
    lines.push({
      text: nameLabel,
      size: fitFontSize(nameLabel, Number(s.nameFontSize) || DEFAULT_NAME_FONT_SIZE, Infinity, CONTENT_MAX_WIDTH),
      font: s.nameFontFamily || DEFAULT_FONT_FAMILY,
      fill: s.nameColor || DEFAULT_NAME_COLOR,
      y: lineY(s.nameY)
    });
  }

  // Третья строка — пинг.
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
      digits: ping.ok ? String(last.ms === null ? '?' : last.ms) : ping.text,
      y: lineY(s.pingY)
    });
  }

  // Четвёртая строка — игроки (показывается всегда).
  {
    const players = playersText(online);
    lines.push({
      text: players.text,
      size: fitFontSize(players.text, Number(s.playersFontSize) || DEFAULT_PLAYERS_FONT_SIZE, Infinity, CONTENT_MAX_WIDTH),
      font: s.playersFontFamily || DEFAULT_FONT_FAMILY,
      fill: players.ok ? (s.playersColor || DEFAULT_PLAYERS_COLOR) : colors.unit,
      unit: '',
      digits: players.text,
      y: lineY(s.playersY)
    });
  }

  // Раскладка строк по фактическим метрикам Segoe UI Bold.
  //
  // getBBox() текста в SVG отдаёт высоту em-бокса шрифта, а не глифов:
  // над базовой линией ~1.08 кегля, под ней ~0.25. Если считать «по кеглю»,
  // строки наезжают друг на друга (проверено в браузере), поэтому позиции
  // базовых линий считаются по этим коэффициентам, а зазор задаётся явно.
  const ASCENT = 1.08;
  const DESCENT = 0.25;

  const layout = (gapPx) => {
    const baselines = [];
    let cursor = 0;
    lines.forEach((line, i) => {
      if (i === 0) {
        cursor = ASCENT * line.size;
      } else {
        cursor += DESCENT * lines[i - 1].size + gapPx + ASCENT * line.size;
      }
      baselines.push(cursor);
    });
    const height = cursor + DESCENT * (lines.length ? lines[lines.length - 1].size : 0);
    return { baselines, height };
  };

  let gap = 6;
  let { baselines, height: blockHeight } = layout(gap);
  // Автоподгонка по высоте нужна только строкам без своего Y: если все строки
  // расставлены вручную (абсолютные Y), размеры шрифтов не уменьшаем.
  const hasAutoLines = lines.some((line) => !Number.isFinite(line.y));
  if (hasAutoLines && lines.length && blockHeight > areaHeight) {
    const scale = areaHeight / blockHeight;
    lines.forEach((line) => { line.size = Math.max(10, Math.floor(line.size * scale)); });
    ({ baselines, height: blockHeight } = layout(gap));
    if (blockHeight > areaHeight) {
      // последний шанс: убираем зазор
      gap = 0;
      ({ baselines, height: blockHeight } = layout(gap));
    }
  }

  // Блок строк всегда по центру свободной от заголовка части клавиши.
  const blockTop = area.top + (areaHeight - blockHeight) / 2;

  const nodes = lines.map((line, index) => {
    // Авто-позиция: верх em-бокса строки из блочной раскладки.
    // Если для строки задана абсолютная координата Y (0–144) — берём её.
    const autoTop = blockTop + baselines[index] - ASCENT * line.size;
    const lineTop = Number.isFinite(line.y) ? line.y : autoTop;
    const baseline = Math.round(lineTop + line.size * ASCENT);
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

  // Своя картинка-фон: рисуется под строками, текст всегда поверх неё.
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