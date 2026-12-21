// Сборка плагина в папку dist (только .streamDeckPlugin) и замена установленной копии в Stream Deck.
// Запуск: npm run deploy  (или: node tools/deploy.mjs)
//
// Шаги:
//   1. rollup -c                     → com.bubuka.laninout.sdPlugin/bin/plugin.js
//   2. проверка типов tsc --noEmit
//   3. streamdeck validate + pack    → dist/com.bubuka.laninout.streamDeckPlugin
//   4. замена установленного плагина → %APPDATA%\Elgato\StreamDeck\Plugins\...
//   5. streamdeck restart            → перезапуск плагина в Stream Deck
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const PLUGIN_UUID = "com.bubuka.laninout";
const PLUGIN_FOLDER = `${PLUGIN_UUID}.sdPlugin`;
const PACKAGE_NAME = `${PLUGIN_UUID}.streamDeckPlugin`;
const SRC_DIR = path.join(ROOT, PLUGIN_FOLDER);
const DIST_DIR = path.join(ROOT, "dist");
// Stream Deck ищет установленный плагин по папке <uuid>.sdPlugin
const INSTALLED_DIR = path.join(process.env.APPDATA ?? "", "Elgato", "StreamDeck", "Plugins", PLUGIN_FOLDER);

/** Путь к JS-точке входа CLI Stream Deck (глобальный пакет @elgato/cli). */
function findStreamDeckEntry() {
  const candidates = [
    path.join(process.env.APPDATA ?? "", "npm", "node_modules", "@elgato", "cli", "bin", "streamdeck.mjs"),
    path.join(ROOT, "node_modules", "@elgato", "cli", "bin", "streamdeck.mjs"),
  ];
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }
  return null;
}

/** Запуск команды; при ошибке — выход с тем же кодом. */
function run(label, command, args) {
  console.log(`\n[deploy] ${label}`);
  console.log(`         ${path.basename(command)} ${args.join(" ")}`);
  const result = spawnSync(command, args, { stdio: "inherit", shell: false });
  if (result.error) {
    console.error(`[deploy] ОШИБКА запуска: ${result.error.message}`);
    process.exit(1);
  }
  if (result.status !== 0) {
    console.error(`[deploy] ОШИБКА: команда завершилась с кодом ${result.status}`);
    process.exit(result.status ?? 1);
  }
}

// --- 1. Сборка бандла (rollup) ---
const rollupBin = path.join(ROOT, "node_modules", "rollup", "dist", "bin", "rollup");
run("Сборка rollup", process.execPath, [rollupBin, "-c"]);

// --- 2. Проверка типов ---
const tscBin = path.join(ROOT, "node_modules", "typescript", "bin", "tsc");
run("Проверка типов tsc", process.execPath, [tscBin, "--noEmit"]);

// --- 3. dist: очистка (в папке будет только собранный .streamDeckPlugin) ---
console.log("\n[deploy] Подготовка dist");
if (!existsSync(SRC_DIR)) {
  console.error(`[deploy] ОШИБКА: не найдена папка ${SRC_DIR}`);
  process.exit(1);
}
rmSync(DIST_DIR, { recursive: true, force: true });
mkdirSync(DIST_DIR, { recursive: true });
console.log(`         ${DIST_DIR}`);

// --- 4. Валидация и упаковка .streamDeckPlugin в dist ---
const cli = findStreamDeckEntry();
if (!cli) {
  console.error("[deploy] ОШИБКА: не найден Stream Deck CLI (@elgato/cli). Установите: npm i -g @elgato/cli");
  process.exit(1);
}
run("Валидация плагина", process.execPath, [cli, "validate", SRC_DIR]);
run("Упаковка .streamDeckPlugin", process.execPath, [
  cli,
  "pack",
  SRC_DIR,
  "--force",
  "--output",
  DIST_DIR,
  "--no-update-check",
]);

// --- 5. Замена установленной копии в Stream Deck ---
// Папку плагина нельзя удалить целиком: Stream Deck держит работающий процесс.
// Поэтому обновляем файлы поверх, а устаревшие (кроме logs) удаляем.
function syncInstalled(fromDir, toDir) {
  mkdirSync(toDir, { recursive: true });

  for (const entry of readdirSync(fromDir, { withFileTypes: true })) {
    const src = path.join(fromDir, entry.name);
    const dst = path.join(toDir, entry.name);
    if (entry.isDirectory()) {
      syncInstalled(src, dst);
    } else {
      try {
        copyFileSync(src, dst);
      } catch (error) {
        console.error(`[deploy] ОШИБКА: не удалось обновить ${dst}: ${error.message}`);
        process.exit(1);
      }
    }
  }

  for (const entry of readdirSync(toDir, { withFileTypes: true })) {
    if (entry.name === "logs") {
      continue; // логи работающего плагина не трогаем
    }
    const src = path.join(fromDir, entry.name);
    const dst = path.join(toDir, entry.name);
    if (!existsSync(src)) {
      try {
        rmSync(dst, { recursive: true, force: true });
      } catch {
        // файл занят — оставляем, при следующем запуске не помешает
      }
    }
  }
}

console.log("\n[deploy] Замена установленного плагина");
if (!process.env.APPDATA) {
  console.error("[deploy] ОШИБКА: не задана переменная APPDATA");
  process.exit(1);
}
mkdirSync(path.dirname(INSTALLED_DIR), { recursive: true });
syncInstalled(SRC_DIR, INSTALLED_DIR);
console.log(`         ${INSTALLED_DIR}`);

// --- 6. Перезапуск плагина в Stream Deck ---
run("Перезапуск плагина", process.execPath, [cli, "restart", PLUGIN_UUID]);

console.log("\n[deploy] Готово.");
console.log(`         dist: ${DIST_DIR}`);
console.log(`         пакет: ${path.join(DIST_DIR, PACKAGE_NAME)}`);
console.log(`         установлен: ${INSTALLED_DIR}`);
