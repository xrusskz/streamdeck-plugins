// Тесты выбора FPS из JSON агента PresentMon.
// Запуск: node --experimental-strip-types tools/test-presentmon.mjs
import { pickFps, readFps, readFpsReading, defaultAgentPath } from "../src/fps-reader.ts";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

let failures = 0;
const check = (name, actual, expected) => {
  const ok = actual === expected;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name} → ${actual}${ok ? "" : ` (ожидалось ${expected})`}`);
  if (!ok) failures++;
};

const payload = {
  foregroundPid: 23804,
  apps: [
    { app: "dwm.exe", pid: 1620, fps: 120 },
    { app: "CaesarIV.exe", pid: 23804, fps: 59.9 },
    { app: "chrome.exe", pid: 7432, fps: 60.1 },
  ],
};

// 1. Явно заданный процесс
check("по имени процесса", pickFps(payload, "CaesarIV.exe"), 59.9);
check("имя без .exe", pickFps(payload, "CaesarIV"), 59.9);
check("имя в другом регистре", pickFps(payload, "caesariv.EXE"), 59.9);

// 2. Без имени — активное окно
check("активное окно", pickFps(payload, ""), 59.9);

// 3. Активного окна нет → самый быстрый не-системный
const noFg = {
  foregroundPid: 999,
  apps: [
    { app: "dwm.exe", pid: 1620, fps: 144 },
    { app: "explorer.exe", pid: 500, fps: 90 },
    { app: "game.exe", pid: 700, fps: 61 },
  ],
};
check("без активного окна → не системный", pickFps(noFg, ""), 61);

// 4. Активное окно — системный процесс
const onlySystem = {
  foregroundPid: 1620,
  apps: [{ app: "dwm.exe", pid: 1620, fps: 144 }],
};
check("активное окно = dwm", pickFps(onlySystem, ""), 144);

// 5. Пустой список
check("пустой список", pickFps({ apps: [] }, ""), null);

// 6. Указанный процесс отсутствует → активное окно
check("нет указанного процесса → активное окно", pickFps(payload, "notrunning.exe"), 59.9);

// 7. readFps из реального файла
const dir = mkdtempSync(join(tmpdir(), "pm-json-"));
try {
  const file = join(dir, "fps.json");
  writeFileSync(file, JSON.stringify(payload), "utf8");
  check("readFps", await readFps({ path: file }), 59.9);
  check("readFps + процесс", await readFps({ path: file, processName: "chrome.exe" }), 60.1);

  // Битый JSON (момент записи)
  const broken = join(dir, "broken.json");
  writeFileSync(broken, '{"foregroundPid":1,"apps":[{"app":"g', "utf8");
  check("битый JSON → null", await readFps({ path: broken }), null);

  // Отсутствующий файл
  check("нет файла → null", await readFps({ path: join(dir, "none.json") }), null);

  // Различение «нет данных» и «ошибка чтения»
  const onlyDesktop = join(dir, "desktop.json");
  writeFileSync(onlyDesktop, JSON.stringify({ foregroundPid: 777, apps: [{ app: "dwm.exe", pid: 1680, fps: 60 }] }), "utf8");
  const r1 = await readFpsReading({ path: onlyDesktop });
  check("только dwm: value = null", r1.value, null);
  check("только dwm: error = null (штатно)", r1.error, null);

  const r2 = await readFpsReading({ path: file });
  check("есть игра: value = 59.9", r2.value, 59.9);
  check("есть игра: error = null", r2.error, null);

  const r3 = await readFpsReading({ path: join(dir, "none.json") });
  check("нет файла: value = null", r3.value, null);
  check("нет файла: error задан", typeof r3.error === "string" && r3.error.length > 0, true);

  const r4 = await readFpsReading({ path: broken });
  check("битый JSON: error задан", typeof r4.error === "string" && r4.error.length > 0, true);
} finally {
  rmSync(dir, { recursive: true, force: true });
}

// 8. Путь по умолчанию
check("путь агента по умолчанию", defaultAgentPath().endsWith("\\FPSMonitor\\fps.json"), true);

console.log(failures === 0 ? "\nВсе тесты прошли" : `\nОшибок: ${failures}`);
process.exit(failures === 0 ? 0 : 1);
