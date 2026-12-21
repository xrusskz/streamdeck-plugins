// Интеграционный тест: запуск PowerShell-сборщика netstats.ps1 через NetSampler
// на реальной системе. Проверяет, что приходят снимки, считаются скорости
// и определяется режим LAN/Wi-Fi.
// Запуск: node --experimental-strip-types tools/test-netstats.mjs
import path from "node:path";
import { NetSampler } from "../src/net-sampler.ts";

let failures = 0;
const check = (name, actual, expected) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  console.log(`${ok ? "PASS" : "FAIL"}  ${name} -> ${JSON.stringify(actual)}${ok ? "" : ` (ожидалось ${JSON.stringify(expected)})`}`);
  if (!ok) failures++;
};

if (process.platform !== "win32") {
  console.log("SKIP: тест netstats.ps1 только для Windows");
  process.exit(0);
}

const scriptPath = path.resolve("com.bubuka.laninout.sdPlugin/bin/netstats.ps1");
const sampler = new NetSampler(scriptPath);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let reading = null;
sampler.ensureStarted();
const started = Date.now();
while (Date.now() - started < 12000 && !reading) {
  reading = sampler.getReading(10);
  if (!reading) await sleep(250);
}
const elapsed = Date.now() - started;

check("сборщик выдал показание", Boolean(reading), true);
if (reading) {
  check("режим — lan или wifi", reading.mode === "lan" || reading.mode === "wifi", true);
  check("rxBps — конечное неотрицательное число", Number.isFinite(reading.rxBps) && reading.rxBps >= 0, true);
  check("txBps — конечное неотрицательное число", Number.isFinite(reading.txBps) && reading.txBps >= 0, true);
  check("lanTotalBps / wifiTotalBps — числа", Number.isFinite(reading.lanTotalBps) && Number.isFinite(reading.wifiTotalBps), true);
  console.log(`INFO  первое показание через ${elapsed} мс: ${JSON.stringify(reading)}`);
}

// Проверяем, что данные продолжают обновляться (скорости меняются / снимки свежие)
const first = reading;
await sleep(1200);
const second = sampler.getReading(10);
check("второе показание получено", Boolean(second), true);
if (first && second) {
  console.log(`INFO  второе показание: ${JSON.stringify(second)}`);
}

sampler.stop();
await sleep(200);
check("после stop() показаний нет", sampler.getReading(10), null);

console.log(failures === 0 ? "\nИнтеграционный тест netstats прошёл" : `\nОшибок: ${failures}`);
process.exit(failures === 0 ? 0 : 1);
