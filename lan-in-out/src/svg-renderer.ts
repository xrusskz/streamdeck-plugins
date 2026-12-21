/**
 * Генерация SVG-изображения клавиши LanInOut (144×144 px).
 *
 * Четыре строки:
 *   1. Метка «Lan» (или текст пользователя) / «WiFi» при работе через Wi-Fi.
 *   2. Входящая скорость: слева стрелка вниз (или надпись «In»), число — по центру
 *      свободного места справа от маркера.
 *   3. Исходящая скорость: слева стрелка вверх (или надпись «Out»), число — по центру
 *      свободного места справа от маркера.
 *   4. Единица скорости «KB/s» / «MB/s» (или свой текст).
 *
 * Положение каждой строки по вертикали — вертикальный центр строки в px от верха
 * клавиши: 0 — верх, 72 — середина, 144 — низ.
 */

import type { LanInOutSettings } from "./settings.ts";
import { formatSpeed, unitLabel, type TrafficReading } from "./traffic.ts";

const WIDTH = 144;
const HEIGHT = 144;
const MAX_TEXT_WIDTH = 132;
const MIN_FITTED_SIZE = 10;
const PANEL_FILL = "#0e1319";
const PANEL_STROKE = "#2b3542";
const BASELINE_OFFSET = 0.35;
const DEFAULT_FONT = "Segoe UI";
const FONT_FALLBACKS = ["Segoe UI", "Arial", "sans-serif"];

const MARGIN_LEFT = 8;
const MARGIN_RIGHT = 6;
const MAX_MARKER_WIDTH = 60;
const ARROW_WIDTH_RATIO = 0.68;
const ARROW_HEIGHT_RATIO = 0.58;
const MARKER_GAP_RATIO = 0.22;

/**
 * Собирает SVG клавиши.
 * @param reading выбранный поток (LAN или Wi-Fi) и скорости; null — данных ещё нет
 * @param settings настройки отображения
 */
export function renderSvg(reading: TrafficReading | null, settings: LanInOutSettings): string {
  // Фон: либо картинка (data-URI), либо сплошная панель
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
    // Панель как в StatusWoT / PingSWoT / FPS Display: скруглённый прямоугольник с рамкой
    parts.push(
      `<rect x="3" y="3" width="${WIDTH - 6}" height="${HEIGHT - 6}" rx="16" fill="${PANEL_FILL}" stroke="${PANEL_STROKE}" stroke-width="2"/>`,
    );
  }

  // --- 1-я строка: метка Lan / WiFi ---
  const label = buildLabel(reading, settings);
  if (settings.showLine1 && label) {
    parts.push(
      centeredText(
        label,
        settings.line1Color,
        settings.line1FontSize,
        settings.line1Font,
        settings.line1Y,
        MAX_TEXT_WIDTH,
        WIDTH / 2,
        hasImage,
        "#FFFFFF",
      ),
    );
  }

  // --- 2-я и 3-я строки: входящая и исходящая скорость ---
  // Маркеры обеих строк занимают общую левую колонку, поэтому числа скорости
  // выравниваются по одной оси X и центрируются в оставшемся свободном месте.
  const size2 = clampFontSize(settings.line2FontSize, 28);
  const size3 = clampFontSize(settings.line3FontSize, 28);
  const marker2 = measureMarker(settings.line2Arrow !== false, settings.line2Text ?? "", size2);
  const marker3 = measureMarker(settings.line3Arrow !== false, settings.line3Text ?? "", size3);
  const markerWidth = Math.max(marker2.width, marker3.width);
  const gap = Math.max(4, Math.max(size2, size3) * MARKER_GAP_RATIO);
  const freeLeft = markerWidth > 0 ? MARGIN_LEFT + markerWidth + gap : MARGIN_LEFT;
  const freeRight = WIDTH - MARGIN_RIGHT;
  const freeWidth = Math.max(24, freeRight - freeLeft);
  const freeCenter = freeLeft + freeWidth / 2;

  parts.push(
    speedLine({
      speedText: formatSpeed(reading?.rxBps ?? 0, settings.speedMB),
      marker: marker2,
      color: settings.line2Color,
      requestedSize: size2,
      font: settings.line2Font,
      y: settings.line2Y,
      freeWidth,
      freeCenter,
      arrowUp: false,
      withOutline: hasImage,
      defaultColor: "#00E5FF",
    }),
  );

  parts.push(
    speedLine({
      speedText: formatSpeed(reading?.txBps ?? 0, settings.speedMB),
      marker: marker3,
      color: settings.line3Color,
      requestedSize: size3,
      font: settings.line3Font,
      y: settings.line3Y,
      freeWidth,
      freeCenter,
      arrowUp: true,
      withOutline: hasImage,
      defaultColor: "#FFD166",
    }),
  );

  // --- 4-я строка: единица скорости или свой текст ---
  const unit = buildUnit(settings);
  if (settings.showLine4 && unit) {
    parts.push(
      centeredText(
        unit,
        settings.line4Color,
        settings.line4FontSize,
        settings.line4Font,
        settings.line4Y,
        MAX_TEXT_WIDTH,
        WIDTH / 2,
        hasImage,
        "#93A1B5",
      ),
    );
  }

  parts.push("</svg>");
  // Одна строка без переносов: некоторые парсеры Stream Deck не принимают SVG с \n
  return parts.join("");
}

/** Метка 1-й строки: в режиме Wi-Fi всегда «WiFi», в режиме LAN — текст настройки. */
export function buildLabel(reading: TrafficReading | null, settings: Pick<LanInOutSettings, "line1Text">): string {
  if (reading && reading.mode === "wifi") {
    return "WiFi";
  }
  return String(settings.line1Text ?? "");
}

/** Текст 4-й строки: свой текст, иначе единица измерения (KB/s или MB/s). */
export function buildUnit(settings: Pick<LanInOutSettings, "line4Text" | "speedMB">): string {
  const custom = String(settings.line4Text ?? "").trim();
  return custom || unitLabel(settings.speedMB === true);
}

interface MarkerLayout {
  arrow: boolean;
  text: string;
  fontSize: number;
  width: number;
}

interface SpeedLineOptions {
  speedText: string;
  marker: MarkerLayout;
  color: string;
  requestedSize: number;
  font: string;
  y: number;
  freeWidth: number;
  freeCenter: number;
  arrowUp: boolean;
  withOutline: boolean;
  defaultColor: string;
}

/** Размер шрифта строки в допустимых пределах. */
function clampFontSize(value: number, fallback: number): number {
  return clamp(Number.isFinite(value) ? value : fallback, 6, 64);
}

/**
 * Измеряет левый маркер строки скорости: стрелку или надпись.
 * Длинная надпись ужимается, чтобы справа осталось место для числа.
 */
function measureMarker(arrow: boolean, text: string, requested: number): MarkerLayout {
  if (arrow) {
    return { arrow: true, text: "", fontSize: requested, width: requested * ARROW_WIDTH_RATIO };
  }
  const trimmed = text.trim();
  if (!trimmed) {
    return { arrow: false, text: "", fontSize: requested, width: 0 };
  }
  const factor = textWidthFactor(trimmed);
  const fontSize = factor > 0 ? Math.max(6, Math.min(requested, Math.floor(MAX_MARKER_WIDTH / factor))) : requested;
  return { arrow: false, text: trimmed, fontSize, width: factor * fontSize };
}

/** Строка скорости: маркер слева (стрелка или текст), число — по центру свободной части. */
function speedLine(opts: SpeedLineOptions): string {
  const color = safeColor(opts.color, opts.defaultColor);
  const requested = clampFontSize(opts.requestedSize, 24);
  const centerTop = clamp(Number.isFinite(opts.y) ? opts.y : HEIGHT / 2, 0, HEIGHT);
  const marker = opts.marker;
  const freeWidth = opts.freeWidth;
  const freeCenter = opts.freeCenter;

  const font = fontStack(opts.font);
  const parts: string[] = [];

  // Маркер слева
  if (marker.arrow) {
    const w = requested * ARROW_WIDTH_RATIO;
    const h = requested * ARROW_HEIGHT_RATIO;
    const cx = MARGIN_LEFT + w / 2;
    const cy = centerTop;
    const points = opts.arrowUp
      ? `${cx - w / 2},${cy + h / 2} ${cx + w / 2},${cy + h / 2} ${cx},${cy - h / 2}`
      : `${cx - w / 2},${cy - h / 2} ${cx + w / 2},${cy - h / 2} ${cx},${cy + h / 2}`;
    if (opts.withOutline) {
      parts.push(
        `<polygon points="${points}" fill="none" stroke="#0b0f14" stroke-opacity="0.5" stroke-width="4" stroke-linejoin="round"/>`,
      );
    }
    parts.push(`<polygon points="${points}" fill="${escapeXml(color)}"/>`);
  } else if (marker.text) {
    const mSize = marker.fontSize;
    const baseline = round2(centerTop + mSize * BASELINE_OFFSET);
    const common = `x="${MARGIN_LEFT}" y="${baseline}" font-family="${escapeXml(font)}" font-size="${mSize}" font-weight="700" text-anchor="start"`;
    if (opts.withOutline) {
      parts.push(
        `<text ${common} fill="#0b0f14" fill-opacity="0.5" stroke="#0b0f14" stroke-opacity="0.5" stroke-width="6" stroke-linejoin="round">${escapeXml(marker.text)}</text>`,
      );
    }
    parts.push(`<text ${common} fill="${escapeXml(color)}">${escapeXml(marker.text)}</text>`);
  }

  // Число скорости по центру свободного места
  const speedSize = fitToWidth(opts.speedText, requested, freeWidth);
  const speedBaseline = round2(centerTop + speedSize * BASELINE_OFFSET);
  const common = `x="${round2(freeCenter)}" y="${speedBaseline}" font-family="${escapeXml(font)}" font-size="${speedSize}" font-weight="700" text-anchor="middle"`;
  if (opts.withOutline) {
    parts.push(
      `<text ${common} fill="#0b0f14" fill-opacity="0.5" stroke="#0b0f14" stroke-opacity="0.5" stroke-width="6" stroke-linejoin="round">${escapeXml(opts.speedText)}</text>`,
    );
  }
  parts.push(`<text ${common} fill="${escapeXml(color)}">${escapeXml(opts.speedText)}</text>`);

  return parts.join("");
}

/** Центрированная строка (1-я и 4-я) с автоподгонкой размера под ширину клавиши. */
function centeredText(
  text: string,
  color: string,
  fontSize: number,
  font: string,
  fromTop: number,
  maxWidth: number,
  x: number,
  withOutline: boolean,
  defaultColor: string,
): string {
  const size = fitToWidth(text, fontSize, maxWidth);
  const centerTop = clamp(Number.isFinite(fromTop) ? fromTop : HEIGHT / 2, 0, HEIGHT);
  const baseline = round2(centerTop + size * BASELINE_OFFSET);
  const family = fontStack(font);
  const fill = escapeXml(safeColor(color, defaultColor));
  const common = `x="${round2(x)}" y="${baseline}" font-family="${escapeXml(family)}" font-size="${size}" font-weight="700" text-anchor="middle"`;
  const content = escapeXml(text);

  let result = "";
  if (withOutline) {
    // Тень-обводка (как в StatusWoT / PingSWoT / FPS Display): под основным текстом
    result += `<text ${common} fill="#0b0f14" fill-opacity="0.5" stroke="#0b0f14" stroke-opacity="0.5" stroke-width="6" stroke-linejoin="round">${content}</text>`;
  }
  result += `<text ${common} fill="${fill}">${content}</text>`;
  return result;
}

/**
 * Подгонка размера шрифта под ширину (как в StatusWoT / FPS Display):
 * приблизительная ширина строки считается по категориям символов; если не влезает
 * в maxWidth — размер уменьшается (не ниже MIN_FITTED_SIZE).
 */
export function fitToWidth(text: string, requested: number, maxWidth: number): number {
  const size = clamp(Number.isFinite(requested) ? requested : 24, 6, 64);
  const factor = textWidthFactor(text);
  if (factor <= 0) {
    return size;
  }
  const byWidth = Math.floor(maxWidth / factor);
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

/** Формирует список шрифтов для SVG: выбранный + запасные. */
function fontStack(font: string | undefined): string {
  const name = (font ?? "").trim() || DEFAULT_FONT;
  if (name.includes(",")) {
    return name;
  }
  const parts = [name, ...FONT_FALLBACKS];
  return parts.filter((item, index) => parts.indexOf(item) === index).join(", ");
}

function safeColor(value: string | undefined, fallback: string): string {
  const text = typeof value === "string" ? value.trim() : "";
  return /^#[0-9a-f]{6}$/i.test(text) ? text : fallback;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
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
