import { normalizeBackground } from "./background.ts";

/**
 * Настройки действия «LanInOut» и их нормализация.
 *
 * Stream Deck хранит настройки как плоский объект и присылает их в событиях
 * willAppear / didReceiveSettings. Панель свойств пишет те же поля, что и
 * плагин, поэтому значения дополнительно проверяются и ограничиваются.
 */

export type Language = "ru" | "en";

export interface LanInOutSettings {
  /** Индексная сигнатура — требование JsonObject из @elgato/streamdeck. */
  [key: string]: string | number | boolean;

  language: Language;

  /** 1-я строка: метка LAN (в режиме Wi-Fi всегда показывается «WiFi»). */
  showLine1: boolean;
  line1Text: string;
  line1Color: string;
  line1FontSize: number;
  line1Font: string;
  /** Положение по вертикали: px от верха клавиши (0 — верх, 144 — низ). */
  line1Y: number;

  /** 2-я строка: входящая скорость. Слева стрелка вниз или надпись «In». */
  line2Text: string;
  line2Arrow: boolean;
  line2Color: string;
  line2FontSize: number;
  line2Font: string;
  line2Y: number;

  /** 3-я строка: исходящая скорость. Слева стрелка вверх или надпись «Out». */
  line3Text: string;
  line3Arrow: boolean;
  line3Color: string;
  line3FontSize: number;
  line3Font: string;
  line3Y: number;

  /** 4-я строка: единица скорости (KB/s / MB/s) или свой текст. */
  showLine4: boolean;
  /** Свой текст вместо единицы; пусто — показывать KB/s или MB/s. */
  line4Text: string;
  line4Color: string;
  line4FontSize: number;
  line4Font: string;
  line4Y: number;

  /** Единица скорости: true — MB/s, false — KB/s. */
  speedMB: boolean;

  /** Порог переключения LAN → Wi-Fi, КБ/с (по умолчанию 10). */
  thresholdKbps: number;

  /** Интервал обновления, секунды (1–100). */
  updateInterval: number;

  /** Фон клавиши: data-URI изображения или "". */
  background: string;
}

export const DEFAULT_SETTINGS: LanInOutSettings = {
  language: "en",

  showLine1: true,
  line1Text: "Lan",
  line1Color: "#FFFFFF",
  line1FontSize: 20,
  line1Font: "Segoe UI",
  line1Y: 18,

  line2Text: "In",
  line2Arrow: true,
  line2Color: "#00E5FF",
  line2FontSize: 28,
  line2Font: "Segoe UI",
  line2Y: 56,

  line3Text: "Out",
  line3Arrow: true,
  line3Color: "#FFD166",
  line3FontSize: 28,
  line3Font: "Segoe UI",
  line3Y: 90,

  showLine4: true,
  line4Text: "",
  line4Color: "#93A1B5",
  line4FontSize: 18,
  line4Font: "Segoe UI",
  line4Y: 126,

  speedMB: false,
  thresholdKbps: 10,
  updateInterval: 1,
  background: "",
};

export const FONT_MIN = 6;
export const FONT_MAX = 64;
export const Y_MIN = 0;
export const Y_MAX = 144;
export const INTERVAL_MIN = 1;
export const INTERVAL_MAX = 100;
export const THRESHOLD_MIN = 0;
export const THRESHOLD_MAX = 1048576;
export const DEFAULT_FONT = "Segoe UI";

/** Поддерживаются сохранения как плоские, так и в обёртке { settings: {...} }. */
export function unwrapSettings<T extends object>(raw: unknown): Partial<T> {
  if (!raw || typeof raw !== "object") {
    return {};
  }

  const candidate = raw as { settings?: unknown };
  if (candidate.settings && typeof candidate.settings === "object") {
    return candidate.settings as Partial<T>;
  }

  return raw as Partial<T>;
}

function toNumber(value: unknown, fallback: number): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function clampInt(value: unknown, fallback: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(toNumber(value, fallback))));
}

function normalizeText(value: unknown, fallback: string): string {
  if (value === undefined || value === null) {
    return fallback;
  }
  return String(value).trim();
}

function normalizeFont(value: unknown): string {
  const text = typeof value === "string" ? value.trim() : "";
  return text || DEFAULT_FONT;
}

function normalizeColor(value: unknown, fallback: string): string {
  const text = typeof value === "string" ? value.trim() : "";
  return /^#[0-9a-f]{6}$/i.test(text) ? text.toUpperCase() : fallback;
}

/** Приводит сырые настройки из Stream Deck к полному корректному объекту. */
export function normalizeSettings(raw: unknown): LanInOutSettings {
  const source = unwrapSettings<LanInOutSettings>(raw);
  const d = DEFAULT_SETTINGS;

  const language = source.language === "ru" || source.language === "en" ? source.language : d.language;

  return {
    language,

    showLine1: source.showLine1 !== false,
    line1Text: source.line1Text === undefined ? d.line1Text : String(source.line1Text).trim().slice(0, 32),
    line1Color: normalizeColor(source.line1Color, d.line1Color),
    line1FontSize: clampInt(source.line1FontSize, d.line1FontSize, FONT_MIN, FONT_MAX),
    line1Font: normalizeFont(source.line1Font),
    line1Y: clampInt(source.line1Y, d.line1Y, Y_MIN, Y_MAX),

    line2Text: source.line2Text === undefined ? d.line2Text : String(source.line2Text).trim().slice(0, 16),
    line2Arrow: source.line2Arrow !== false,
    line2Color: normalizeColor(source.line2Color, d.line2Color),
    line2FontSize: clampInt(source.line2FontSize, d.line2FontSize, FONT_MIN, FONT_MAX),
    line2Font: normalizeFont(source.line2Font),
    line2Y: clampInt(source.line2Y, d.line2Y, Y_MIN, Y_MAX),

    line3Text: source.line3Text === undefined ? d.line3Text : String(source.line3Text).trim().slice(0, 16),
    line3Arrow: source.line3Arrow !== false,
    line3Color: normalizeColor(source.line3Color, d.line3Color),
    line3FontSize: clampInt(source.line3FontSize, d.line3FontSize, FONT_MIN, FONT_MAX),
    line3Font: normalizeFont(source.line3Font),
    line3Y: clampInt(source.line3Y, d.line3Y, Y_MIN, Y_MAX),

    showLine4: source.showLine4 !== false,
    line4Text: normalizeText(source.line4Text, d.line4Text).slice(0, 24),
    line4Color: normalizeColor(source.line4Color, d.line4Color),
    line4FontSize: clampInt(source.line4FontSize, d.line4FontSize, FONT_MIN, FONT_MAX),
    line4Font: normalizeFont(source.line4Font),
    line4Y: clampInt(source.line4Y, d.line4Y, Y_MIN, Y_MAX),

    speedMB: source.speedMB === true,
    thresholdKbps: clampInt(source.thresholdKbps, d.thresholdKbps, THRESHOLD_MIN, THRESHOLD_MAX),
    updateInterval: clampInt(source.updateInterval, d.updateInterval, INTERVAL_MIN, INTERVAL_MAX),
    background: normalizeBackground(source.background),
  };
}
