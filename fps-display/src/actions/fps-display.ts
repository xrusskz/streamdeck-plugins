import {
  action,
  SingletonAction,
  streamDeck,
  type DidReceiveSettingsEvent,
  type KeyAction,
  type WillAppearEvent,
  type WillDisappearEvent,
} from "@elgato/streamdeck";
import { normalizeBackground } from "../background";
import { readFpsReading } from "../fps-reader";
import { unwrapSettings } from "../settings";
import { alignToY, renderSvg } from "../svg-renderer";

/** Старое выравнивание (до перехода на числовые координаты). */
type LegacyAlign = "top" | "middle" | "bottom";

/** Настройки действия (хранятся в Stream Deck и редактируются в панели свойств). */
type FpsSettings = {
  language: "ru" | "en";

  processName: string; // имя процесса игры (необязательно)

  /** Отсчёт положения строк: "top" — px от верха клавиши (0 — верх, 144 — низ). */
  yOrigin: "top";

  showLine1: boolean; // показывать первую строку
  line1Text: string;
  line1Color: string;
  line1FontSize: number;
  line1Font: string; // имя шрифта, например "Segoe UI"
  line1Y: number; // положение по вертикали, px от верха (0–144)

  line2Text: string;
  line2Color: string;
  line2FontSize: number;
  line2Font: string;
  line2Y: number; // положение по вертикали, px от верха (0–144)

  showMs: boolean; // показывать третью строку
  line3Text: string; // текст третьей строки, по умолчанию "ms"
  line3Color: string;
  line3FontSize: number;
  line3Font: string;
  line3Y: number; // положение по вертикали, px от верха (0–144)

  background: string; // фон клавиши: data-URI изображения или ""

  updateInterval: number; // секунды, 1–99
};

const DEFAULT_SETTINGS: FpsSettings = {
  language: "en",
  processName: "",
  yOrigin: "top",
  showLine1: true,
  line1Text: "FPS",
  line1Color: "#FFFFFF",
  line1FontSize: 24,
  line1Font: "Segoe UI",
  line1Y: 16,
  line2Text: "",
  line2Color: "#00E5FF",
  line2FontSize: 36,
  line2Font: "Segoe UI",
  line2Y: 72,
  showMs: true,
  line3Text: "ms",
  line3Color: "#00E5FF",
  line3FontSize: 24,
  line3Font: "Segoe UI",
  line3Y: 132,
  background: "",
  updateInterval: 1,
};

/** Преобразует значение в число; если не получилось — возвращает fallback. */
function toNumber(value: unknown, fallback: number): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function clampInt(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(value)));
}

function clampY(value: number): number {
  return clampInt(value, 0, 144);
}

/** Инверсия координаты: px от низа → px от верха. */
function invertY(y: number): number {
  return 144 - clampY(y);
}

/** Числовое значение Y (px от верха) или значение по умолчанию. */
function resolveY(rawY: unknown, fallback: number): number {
  if (rawY !== undefined && rawY !== null && rawY !== "" && Number.isFinite(Number(rawY))) {
    return clampY(Number(rawY));
  }
  return fallback;
}

/** Перевод старых px от низа в px от верха. */
function fromBottomToTop(rawY: unknown, fallbackTop: number): number {
  if (rawY === undefined || rawY === null || rawY === "" || !Number.isFinite(Number(rawY))) {
    return fallbackTop;
  }
  return invertY(Number(rawY));
}

/**
 * Миграция самого старого формата: px от верха без маркера yOrigin
 * либо выравнивания top/middle/bottom (переводятся в px от верха).
 */
function resolveLegacyY(rawY: unknown, legacyAlign: string | undefined, fontSize: number, fallback: number): number {
  if (rawY !== undefined && rawY !== null && rawY !== "" && Number.isFinite(Number(rawY))) {
    return clampY(Number(rawY));
  }
  if (legacyAlign === "top" || legacyAlign === "middle" || legacyAlign === "bottom") {
    return alignToY(legacyAlign, fontSize);
  }
  return fallback;
}

/** Состояние одного экземпляра действия (клавиши). */
interface Instance {
  timer: ReturnType<typeof setInterval> | null;
  settings: FpsSettings;
}

@action({ UUID: "com.bubuka.fpsdisplay.fps" })
export class FpsDisplayAction extends SingletonAction<FpsSettings> {
  /** Состояние по каждой клавише: у каждого экземпляра свой таймер. */
  private readonly instances = new Map<string, Instance>();
  /** Время последнего предупреждения о нечитаемых данных (антиспам лога). */
  private lastWarnAt = 0;

  /** Клавиша появилась на холсте — начинаем обновление. */
  override onWillAppear(ev: WillAppearEvent<FpsSettings>): void {
    const settings = this.normalize(ev.payload.settings);
    this.start(ev.action as KeyAction<FpsSettings>, settings);
  }

  /** Клавиша исчезла — останавливаем её таймер. */
  override onWillDisappear(ev: WillDisappearEvent<FpsSettings>): void {
    this.stop(ev.action.id);
  }

  /** Настройки изменены в панели свойств — применяем и перезапускаем таймер. */
  override onDidReceiveSettings(ev: DidReceiveSettingsEvent<FpsSettings>): void {
    const settings = this.normalize(ev.payload.settings);
    this.start(ev.action as KeyAction<FpsSettings>, settings);
  }

  /** Запускает (или перезапускает) обновление для конкретной клавиши. */
  private start(action: KeyAction<FpsSettings>, settings: FpsSettings): void {
    const id = action.id;
    this.stop(id);

    const intervalMs = settings.updateInterval * 1000;
    const timer = setInterval(() => {
      void this.refresh(action, settings);
    }, intervalMs);

    this.instances.set(id, { timer, settings });
    void this.refresh(action, settings);
  }

  /** Останавливает обновление конкретной клавиши. */
  private stop(id: string): void {
    const instance = this.instances.get(id);
    if (instance?.timer) {
      clearInterval(instance.timer);
    }
    this.instances.delete(id);
  }

  /** Заполняет недостающие поля настроек значениями по умолчанию. */
  private normalize(raw?: Partial<FpsSettings>): FpsSettings {
    // Поддержка старых сохранений вида { settings: {...} }
    const source = unwrapSettings<FpsSettings>(raw) as Omit<Partial<FpsSettings>, "yOrigin"> & {
      yOrigin?: "top" | "bottom";
      line1Align?: LegacyAlign;
      line2Align?: LegacyAlign;
    };
    const merged: FpsSettings = { ...DEFAULT_SETTINGS, ...source, yOrigin: "top" };

    merged.updateInterval = clampInt(toNumber(merged.updateInterval, 1), 1, 99);
    merged.line1FontSize = clampInt(toNumber(merged.line1FontSize, 24), 6, 64);
    merged.line2FontSize = clampInt(toNumber(merged.line2FontSize, 36), 6, 64);
    merged.line3FontSize = clampInt(toNumber(merged.line3FontSize, 24), 6, 64);
    merged.showLine1 = merged.showLine1 !== false;
    merged.line1Font = String(merged.line1Font || "Segoe UI");
    merged.line2Font = String(merged.line2Font || "Segoe UI");
    merged.line3Font = String(merged.line3Font || "Segoe UI");
    merged.background = normalizeBackground(merged.background);

    // Положение по вертикали.
    // Новый формат: px от верха клавиши (yOrigin = "top"; 0 — верх, 144 — низ).
    // Сохранения с yOrigin = "bottom" хранят px от низа — инвертируем (144 - y).
    // Самые старые сохранения (без yOrigin): px от верха либо выравнивания top/middle/bottom.
    const origin = source.yOrigin;
    const legacy1 = source.line1Align === "middle" && source.line2Align === "middle" ? "top" : source.line1Align;

    if (origin === "bottom") {
      merged.line1Y = fromBottomToTop(source.line1Y, DEFAULT_SETTINGS.line1Y);
      merged.line2Y = fromBottomToTop(source.line2Y, DEFAULT_SETTINGS.line2Y);
      merged.line3Y = fromBottomToTop(source.line3Y, DEFAULT_SETTINGS.line3Y);
    } else if (origin === "top") {
      merged.line1Y = resolveY(source.line1Y, DEFAULT_SETTINGS.line1Y);
      merged.line2Y = resolveY(source.line2Y, DEFAULT_SETTINGS.line2Y);
      merged.line3Y = resolveY(source.line3Y, DEFAULT_SETTINGS.line3Y);
    } else {
      merged.line1Y = resolveLegacyY(source.line1Y, legacy1, merged.line1FontSize, DEFAULT_SETTINGS.line1Y);
      merged.line2Y = resolveLegacyY(source.line2Y, source.line2Align, merged.line2FontSize, DEFAULT_SETTINGS.line2Y);
      merged.line3Y = resolveY(source.line3Y, DEFAULT_SETTINGS.line3Y);
    }
    merged.yOrigin = "top";

    // Устаревшие поля выравнивания больше не нужны
    delete (merged as unknown as Record<string, unknown>).line1Align;
    delete (merged as unknown as Record<string, unknown>).line2Align;

    return merged;
  }

  /** Читает показание и перерисовывает клавишу. */
  private async refresh(action: KeyAction<FpsSettings>, settings: FpsSettings): Promise<void> {
    const reading = await readFpsReading({ processName: settings.processName });
    const value = reading.value;

    if (reading.error) {
      // Техническая проблема с файлом агента — предупреждаем не чаще раза в 30 секунд
      const now = Date.now();
      if (now - this.lastWarnAt > 30000) {
        this.lastWarnAt = now;
        streamDeck.logger.warn(`FPS не прочитан: ${reading.error}`);
      }
    } else if (value === null) {
      // Штатно: файл прочитан, но активных приложений с кадрами сейчас нет
      streamDeck.logger.debug("FPS: нет активных приложений с кадрами");
    } else {
      this.lastWarnAt = 0;
      streamDeck.logger.info(`FPS: ${value}`);
    }

    try {
      const svg = renderSvg(value, settings);
      // data URI с base64 — максимально совместимый формат для Stream Deck
      const image = `data:image/svg+xml;base64,${Buffer.from(svg, "utf8").toString("base64")}`;
      await action.setImage(image);
    } catch (error) {
      streamDeck.logger.error(`Не удалось установить изображение: ${String(error)}`);
    }
  }
}
