/**
 * Нормализация настроек действия.
 *
 * Stream Deck хранит ровно то, что пришлёт property inspector. Ранее PI отправлял
 * настройки обёрнутыми в { settings: {...} }, поэтому старые сохранения могут
 * иметь вложенную структуру. Функция поддерживает оба вида.
 */

/** Разворачивает возможную обёртку { settings: {...} }. */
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
