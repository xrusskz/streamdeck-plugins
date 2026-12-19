/**
 * Генерация SVG-изображения клавиши с тремя строками.
 * Stream Deck принимает SVG-строки напрямую (см. setImage).
 *
 * Координатная система клавиши — 144×144 px. Для каждой строки задаются текст,
 * цвет, шрифт, размер и положение по вертикали в пикселях (line1Y / line2Y / line3Y):
 * это вертикальный центр строки, отсчитанный ОТ ВЕРХА клавиши:
 * 0 — верх клавиши, 72 — середина, 144 — низ.
 */

export interface RenderSettings {
  /** Показывать ли первую строку. */
  showLine1: boolean;
  /** Текст первой строки (заголовок), по умолчанию "FPS". */
  line1Text: string;
  line1Color: string;
  line1FontSize: number;
  /** Шрифт первой строки (имя семейства, например "Arial"). */
  line1Font: string;
  /** Положение первой строки по вертикали, px от верха (0 — верх, 144 — низ). */
  line1Y: number;

  /** Префикс перед значением во второй строке (может быть пустым). */
  line2Text: string;
  line2Color: string;
  line2FontSize: number;
  /** Шрифт второй строки. */
  line2Font: string;
  /** Положение второй строки по вертикали, px от верха (0 — верх, 144 — низ). */
  line2Y: number;

  /** Показывать ли третью строку ("ms"). */
  showMs: boolean;
  /** Текст третьей строки, по умолчанию "ms". */
  line3Text: string;
  line3Color: string;
  line3FontSize: number;
  /** Шрифт третьей строки. */
  line3Font: string;
  /** Положение третьей строки по вертикали, px от верха (0 — верх, 144 — низ). */
  line3Y: number;

  /** Фон клавиши: data-URI изображения (PNG/JPEG/WEBP) или пустая строка. */
  background: string;
}

const WIDTH = 144;
const HEIGHT = 144;
/** Внутренняя ширина панели: текст автоматически ужимается, чтобы влезть в неё. */
const MAX_TEXT_WIDTH = 132;
const MIN_FITTED_SIZE = 10;
const PANEL_FILL = "#0e1319";
const PANEL_STROKE = "#2b3542";
/** Доля размера шрифта от центра строки до базовой линии (≈ высота заглавных / 2). */
const BASELINE_OFFSET = 0.35;
const DEFAULT_FONT = "Segoe UI";
/** Запасные семейства, если выбранный шрифт не найден в системе. */
const FONT_FALLBACKS = ["Segoe UI", "Arial", "sans-serif"];

/**
 * Собирает SVG для клавиши.
 * @param value текущее значение FPS (null — данные недоступны)
 * @param settings настройки отображения
 */
export function renderSvg(value: number | null, settings: RenderSettings): string {
  const line1 = settings.line1Text || "";
  const line2 = buildSecondLine(value, settings);
  const line3 = settings.line3Text || "";

  // Фон: либо картинка (data-URI), либо сплошная заливка
  const background = typeof settings.background === "string" ? settings.background.trim() : "";
  const hasImage = /^data:image\//i.test(background);

  const parts: string[] = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">`,
  );

  if (hasImage) {
    const href = escapeXml(background);
    parts.push(
      `<image x="0" y="0" width="${WIDTH}" height="${HEIGHT}" preserveAspectRatio="xMidYMid slice" href="${href}" xlink:href="${href}"/>`,
    );
  } else {
    // Панель как в StatusWoT: скруглённый прямоугольник с рамкой
    parts.push(
      `<rect x="3" y="3" width="${WIDTH - 6}" height="${HEIGHT - 6}" rx="16" fill="${PANEL_FILL}" stroke="${PANEL_STROKE}" stroke-width="2"/>`,
    );
  }

  if (settings.showLine1 !== false && line1) {
    parts.push(textSvg(line1, settings.line1Color, settings.line1FontSize, settings.line1Font, settings.line1Y, hasImage));
  }

  if (line2) {
    parts.push(textSvg(line2, settings.line2Color, settings.line2FontSize, settings.line2Font, settings.line2Y, hasImage));
  }

  if (settings.showMs !== false && line3) {
    parts.push(textSvg(line3, settings.line3Color, settings.line3FontSize, settings.line3Font, settings.line3Y, hasImage));
  }

  parts.push("</svg>");
  // Одна строка без переносов: некоторые парсеры Stream Deck не принимают SVG с \n
  return parts.join("");
}

/** Формирует содержимое второй строки: [префикс] значение. FPS — целое число. */
function buildSecondLine(value: number | null, settings: RenderSettings): string {
  const valueText = value === null ? "—" : String(Math.round(value));
  const prefix = settings.line2Text ? `${settings.line2Text} ` : "";
  return `${prefix}${valueText}`;
}

/**
 * Подгонка размера шрифта под ширину клавиши (как в StatusWoT):
 * приблизительная ширина строки считается по категориям символов; если не влезает
 * в MAX_TEXT_WIDTH — размер уменьшается (не ниже MIN_FITTED_SIZE).
 */
export function fitFontSize(text: string, requested: number): number {
  const size = clamp(Number.isFinite(requested) ? requested : 24, 6, 64);
  const factor = textWidthFactor(text);
  if (factor <= 0) {
    return size;
  }
  const byWidth = Math.floor(MAX_TEXT_WIDTH / factor);
  return Math.max(Math.min(MIN_FITTED_SIZE, size), Math.min(size, byWidth));
}

/** Суммарная ширина текста в долях размера шрифта (по категориям символов). */
export function textWidthFactor(text: string): number {
  let total = 0;
  for (const ch of String(text)) {
    if (ch === " ") {
      total += 0.3;
    } else if (/[0-9]/.test(ch)) {
      total += 0.58;
    } else if (/[.,:;!|]/.test(ch)) {
      total += 0.3;
    } else if (/[A-ZА-ЯЁ]/.test(ch)) {
      total += 0.66;
    } else {
      total += 0.56;
    }
  }
  return total;
}

/**
 * Элемент <text> с положением по вертикали (центр строки, px от верха клавиши).
 * Размер автоматически подгоняется под ширину клавиши.
 * При фоновом изображении добавляется тёмная обводка-тень, чтобы текст читался.
 */
function textSvg(
  text: string,
  color: string,
  fontSize: number,
  font: string,
  fromTop: number,
  withOutline: boolean,
): string {
  const size = fitFontSize(text, fontSize);
  // Координата строки уже отсчитывается от верха клавиши
  const centerTop = clamp(Number.isFinite(fromTop) ? fromTop : HEIGHT / 2, 0, HEIGHT);
  const baseline = Math.round((centerTop + size * BASELINE_OFFSET) * 100) / 100;
  const x = WIDTH / 2;

  const family = fontStack(font);
  const common = `x="${x}" y="${baseline}" font-family="${escapeXml(family)}" font-size="${size}" font-weight="700" text-anchor="middle"`;
  const content = escapeXml(text);

  let result = "";
  if (withOutline) {
    // Тень-обводка (как в StatusWoT / WOT_Ping): рисуется под основным текстом
    result += `<text ${common} fill="#0b0f14" fill-opacity="0.5" stroke="#0b0f14" stroke-opacity="0.5" stroke-width="6" stroke-linejoin="round">${content}</text>`;
  }
  result += `<text ${common} fill="${escapeXml(color)}">${content}</text>`;
  return result;
}

/** Формирует список шрифтов для SVG: выбранный + запасные (как в StatusWoT). */
function fontStack(font: string | undefined): string {
  const name = (font ?? "").trim() || DEFAULT_FONT;
  if (name.includes(",")) {
    return name; // уже готовый список семейств
  }
  const parts = [name, ...FONT_FALLBACKS];
  return parts.filter((item, index) => parts.indexOf(item) === index).join(", ");
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Преобразует старое выравнивание top/middle/bottom в положение от верха (px).
 * Используется только при миграции старых сохранений.
 */
export function alignToY(align: "top" | "middle" | "bottom", fontSize: number): number {
  const size = clamp(Number.isFinite(fontSize) ? fontSize : 24, 6, 64);
  switch (align) {
    case "top":
      return Math.round(0.65 * size);
    case "bottom":
      return HEIGHT - Math.round(0.65 * size);
    case "middle":
    default:
      return HEIGHT / 2;
  }
}

/** Экранирование XML-спецсимволов, чтобы текст пользователя не ломал SVG. */
function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}
