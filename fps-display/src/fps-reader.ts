import fs from "node:fs";
import os from "node:os";
import path from "node:path";

/**
 * Получение значения FPS от агента PresentMonAgent.
 *
 * Агент запускает PresentMon (нужны права администратора) и раз в секунду
 * обновляет JSON вида:
 *   { "foregroundPid": 1234, "apps": [ { "app": "game.exe", "pid": 1234, "fps": 59.9 } ] }
 */

export interface FpsSource {
  /** Имя процесса игры (exe), необязательно. */
  processName?: string;
  /** Путь к JSON агента; пусто — путь по умолчанию. */
  path?: string;
}

/** Служебные процессы, которые не считаем «игрой» (имена без .exe). */
const SYSTEM_APPS = [
  "dwm",
  "explorer",
  "searchhost",
  "textinputhost",
  "shellexperiencehost",
  "startmenuexperiencehost",
];

/** Путь по умолчанию к JSON агента. */
export function defaultAgentPath(): string {
  const localAppData = process.env.LOCALAPPDATA ?? path.join(os.homedir(), "AppData", "Local");
  return path.join(localAppData, "FPSMonitor", "fps.json");
}

interface AgentEntry {
  app: string;
  pid: number;
  fps: number;
}

interface AgentPayload {
  foregroundPid?: number;
  apps?: AgentEntry[];
}

/** Результат чтения: значение и техническая ошибка (если файл не прочитан). */
export interface FpsReading {
  /** FPS или null, если данных нет. */
  value: number | null;
  /** Текст ошибки, если файл агента не прочитан/повреждён; иначе null. */
  error: string | null;
}

/**
 * Читает FPS вместе с причиной отсутствия данных.
 * Отличает штатное «нет подходящего процесса» (error = null) от сбоя чтения файла.
 */
export async function readFpsReading(source: FpsSource = {}): Promise<FpsReading> {
  const jsonPath = source.path?.trim() || defaultAgentPath();
  const payload = await readAgentJson(jsonPath);

  if (payload === null) {
    return { value: null, error: `файл агента не найден или повреждён: ${jsonPath}` };
  }

  const value = pickFps(payload, source.processName);
  // value === null здесь — штатная ситуация: активных приложений с кадрами нет
  return { value, error: null };
}

/**
 * Читает текущее значение FPS из JSON агента.
 * @returns число FPS или null, если данных нет
 */
export async function readFps(source: FpsSource = {}): Promise<number | null> {
  return (await readFpsReading(source)).value;
}

/** Читает и разбирает JSON агента. Повторы с паузой — на случай кратковременной замены файла. */
async function readAgentJson(filePath: string): Promise<AgentPayload | null> {
  const attempts = 3;
  for (let attempt = 0; attempt < attempts; attempt++) {
    try {
      const text = await fs.promises.readFile(filePath, "utf8");
      const parsed = JSON.parse(text) as AgentPayload;
      if (parsed && Array.isArray(parsed.apps)) {
        return parsed;
      }
    } catch {
      // нет файла / занят / файл прочитан в момент записи — пробуем ещё раз
    }

    if (attempt < attempts - 1) {
      await sleep(40);
    }
  }
  return null;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Выбирает FPS: сначала по имени процесса, затем по активному окну,
 * затем самый высокий FPS среди не-системных процессов.
 */
export function pickFps(payload: AgentPayload, processName?: string): number | null {
  const apps = payload.apps ?? [];
  if (apps.length === 0) {
    return null;
  }

  const wanted = normalizeAppName(processName ?? "");
  if (wanted) {
    const match = apps.find((entry) => normalizeAppName(entry.app) === wanted);
    if (match) {
      return round2(match.fps);
    }
  }

  if (payload.foregroundPid) {
    const fg = apps.find((entry) => entry.pid === payload.foregroundPid);
    if (fg) {
      return round2(fg.fps);
    }
  }

  const candidates = apps.filter((entry) => !SYSTEM_APPS.includes(normalizeAppName(entry.app)));
  if (candidates.length === 0) {
    return null;
  }

  const best = candidates.reduce((a, b) => (b.fps > a.fps ? b : a));
  return round2(best.fps);
}

/** Приводит имя процесса к нижнему регистру без .exe. */
function normalizeAppName(name: string): string {
  return name.trim().toLowerCase().replace(/\.exe$/, "");
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}
