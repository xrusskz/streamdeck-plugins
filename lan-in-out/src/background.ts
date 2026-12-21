import fs from "node:fs";

/**
 * Фон клавиши: хранение и загрузка изображения.
 *
 * В настройках действия хранится data-URI (PNG / JPEG / WEBP), подготовленный
 * property inspector: изображение масштабируется до 144 px и кодируется в base64.
 * Плагин проверяет строку и подставляет её в SVG как <image>.
 */

export const BACKGROUND_MAX_LENGTH = 400000;
const BACKGROUND_RE = /^data:image\/(?:png|jpeg|jpg|webp);base64,[a-z0-9+/=]+$/i;
const MAX_FILE_SIZE = 8 * 1024 * 1024;

/** Проверяет и нормализует значение фона из настроек. Некорректное → "". */
export function normalizeBackground(value: unknown): string {
  if (typeof value !== "string") {
    return "";
  }
  const text = value.trim();
  if (!text || text.length > BACKGROUND_MAX_LENGTH) {
    return "";
  }
  return BACKGROUND_RE.test(text) ? text : "";
}

/** Определяет MIME-тип изображения по первым байтам. */
export function sniffImageMime(buffer: Buffer): string {
  if (buffer.length > 8 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
    return "image/png";
  }
  if (buffer.length > 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }
  if (buffer.length >= 6 && buffer.toString("latin1", 0, 4) === "GIF8") {
    return "image/gif";
  }
  if (buffer.length > 2 && buffer[0] === 0x42 && buffer[1] === 0x4d) {
    return "image/bmp";
  }
  if (
    buffer.length > 12 &&
    buffer.toString("latin1", 0, 4) === "RIFF" &&
    buffer.toString("latin1", 8, 12) === "WEBP"
  ) {
    return "image/webp";
  }
  const head = buffer.toString("utf8", 0, Math.min(1024, buffer.length)).trim().toLowerCase();
  if (head.startsWith("<") && head.includes("<svg")) {
    return "image/svg+xml";
  }
  return "";
}

export interface BackgroundFileResult {
  dataUri?: string;
  mime?: string;
  size?: number;
  error?: string;
}

/** Читает файл изображения по пути (для drag&drop из проводника) и возвращает data-URI. */
export async function readBackgroundFile(filePath: unknown): Promise<BackgroundFileResult> {
  if (typeof filePath !== "string" || !filePath.trim()) {
    return { error: "empty path" };
  }
  const path = filePath.trim();

  let stat: fs.Stats;
  try {
    stat = await fs.promises.stat(path);
  } catch {
    return { error: "not found" };
  }
  if (!stat.isFile()) {
    return { error: "not a file" };
  }
  if (stat.size > MAX_FILE_SIZE) {
    return { error: "too large" };
  }

  let buffer: Buffer;
  try {
    buffer = await fs.promises.readFile(path);
  } catch {
    return { error: "read failed" };
  }

  const mime = sniffImageMime(buffer);
  if (!mime) {
    return { error: "not an image" };
  }

  return {
    dataUri: `data:${mime};base64,${buffer.toString("base64")}`,
    mime,
    size: stat.size,
  };
}
