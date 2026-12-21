// Запуск всех тестов проекта.
// Запуск: node --experimental-strip-types tools/test-all.mjs
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const tests = [
  "test-renderer.mjs",
  "test-traffic.mjs",
  "test-settings.mjs",
  "test-background.mjs",
  "test-netstats.mjs",
  "test-pi.mjs",
  "test-e2e.mjs",
];

let failed = 0;
for (const name of tests) {
  const file = path.join(here, name);
  console.log(`\n${"=".repeat(70)}\n${name}\n${"=".repeat(70)}`);
  const result = spawnSync(process.execPath, ["--experimental-strip-types", file], { stdio: "inherit" });
  if (result.status !== 0) {
    failed++;
    console.log(`*** ${name}: код ${result.status}`);
  }
}

console.log(failed === 0 ? "\nВСЕ ТЕСТЫ ПРОШЛИ" : `\nПРОВАЛЕНО ФАЙЛОВ: ${failed}`);
process.exit(failed === 0 ? 0 : 1);
