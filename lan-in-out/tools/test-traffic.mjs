// Тесты логики трафика LanInOut: классификация адаптеров, расчёт скоростей,
// выбор LAN/WiFi по порогу и форматирование.
// Запуск: node --experimental-strip-types tools/test-traffic.mjs
import {
  classifyAdapter,
  parseTrafficSample,
  computeRates,
  selectStream,
  formatSpeed,
  unitLabel,
} from "../src/traffic.ts";

let failures = 0;
const check = (name, actual, expected) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  console.log(`${ok ? "PASS" : "FAIL"}  ${name} -> ${JSON.stringify(actual)}${ok ? "" : ` (ожидалось ${JSON.stringify(expected)})`}`);
  if (!ok) failures++;
};
const near = (a, b, eps = 0.01) => Math.abs(a - b) <= eps;

/* -------------------- Классификация адаптеров -------------------- */
const eth = (over = {}) => ({
  name: "Ethernet",
  description: "Realtek Gaming GbE Family Controller",
  status: "Up",
  mediaType: "802.3",
  physicalMediaType: "802.3",
  ...over,
});
const wifiAdapter = (over = {}) => ({
  name: "Wi-Fi",
  description: "Intel(R) Wi-Fi 6 AX200 160MHz",
  status: "Up",
  mediaType: "Native 802.11",
  physicalMediaType: "Native 802.11",
  ...over,
});

check("Ethernet Realtek Up -> lan", classifyAdapter(eth()), "lan");
check("Ethernet без описания, 802.3 -> lan", classifyAdapter(eth({ name: "Ethernet 2", description: "" })), "lan");
check("USB Gigabit Ethernet Up -> lan", classifyAdapter(eth({ name: "Ethernet 3", description: "ASIX AX88179 USB 3.0 to Gigabit Ethernet Adapter" })), "lan");
check("Ethernet Down -> other", classifyAdapter(eth({ status: "Disconnected" })), "other");
check("Ethernet Disabled -> other", classifyAdapter(eth({ status: "Disabled" })), "other");
check("Wi-Fi Intel -> wifi", classifyAdapter(wifiAdapter()), "wifi");
check("Беспроводная сеть (рус.) -> wifi", classifyAdapter(wifiAdapter({ name: "Беспроводная сеть", description: "Qualcomm Atheros QCA9377 Wireless Network Adapter" })), "wifi");
check("Wi-Fi без 802.11 в полях, по описанию -> wifi", classifyAdapter(wifiAdapter({ mediaType: "", physicalMediaType: "", description: "Realtek 8822CE Wireless LAN 802.11ac PCI-E NIC" })), "wifi");
check("Wi-Fi Direct Virtual Adapter -> other", classifyAdapter({ name: "Local Area Connection* 1", description: "Microsoft Wi-Fi Direct Virtual Adapter", status: "Up", mediaType: "Native 802.11", physicalMediaType: "Native 802.11" }), "other");
check("Hyper-V Virtual Ethernet Adapter -> other", classifyAdapter(eth({ name: "vEthernet (Default Switch)", description: "Hyper-V Virtual Ethernet Adapter" })), "other");
check("OpenVPN TAP-Windows -> other", classifyAdapter(eth({ name: "OpenVPN TAP-Windows6", description: "TAP-Windows Adapter V9", status: "Disconnected", physicalMediaType: "Unspecified" })), "other");
check("OpenVPN Data Channel Offload -> other", classifyAdapter(eth({ name: "OpenVPN Data Channel Offload", description: "OpenVPN Data Channel Offload", status: "Disconnected", mediaType: "IP", physicalMediaType: "Unspecified" })), "other");
check("TAP-Windows Up -> other (виртуальный)", classifyAdapter(eth({ name: "Ethernet 4", description: "TAP-Windows Adapter V9", physicalMediaType: "Unspecified" })), "other");
check("VMware VMnet -> other", classifyAdapter(eth({ name: "VMware Network Adapter VMnet8", description: "VMware Virtual Ethernet Adapter for VMnet8" })), "other");
check("Bluetooth PAN -> other", classifyAdapter(eth({ name: "Bluetooth Network Connection", description: "Bluetooth Device (Personal Area Network)" })), "other");
check("Loopback -> other", classifyAdapter({ name: "Loopback Pseudo-Interface 1", description: "Microsoft KM-TEST Loopback Adapter", status: "Up", mediaType: "802.3", physicalMediaType: "802.3" }), "other");
check("Неизвестный адаптер -> other", classifyAdapter({ name: "Npcap Loopback Adapter", description: "Npcap Loopback Adapter", status: "Up", mediaType: "802.3", physicalMediaType: "802.3" }), "other");

/* -------------------- Разбор JSON-строки -------------------- */
const sampleJson = JSON.stringify({
  t: 1700000000000,
  adapters: [
    { name: "Ethernet", description: "Realtek", status: "Up", mediaType: "802.3", physicalMediaType: "802.3", rx: 1000, tx: 500 },
    { name: "Wi-Fi", description: "Intel", status: "Up", mediaType: "Native 802.11", physicalMediaType: "Native 802.11", rx: 2000, tx: 300 },
  ],
});
const parsed = parseTrafficSample(sampleJson);
check("parse: время", parsed?.t, 1700000000000);
check("parse: число адаптеров", parsed?.adapters.length, 2);
check("parse: счётчики Ethernet", [parsed?.adapters[0].rx, parsed?.adapters[0].tx], [1000, 500]);
check("parse: BOM и пробелы", parseTrafficSample("\uFEFF  " + sampleJson + "\r\n")?.adapters.length, 2);
check("parse: битый JSON -> null", parseTrafficSample("{oops"), null);
check("parse: нет adapters -> null", parseTrafficSample('{"t":123}'), null);
check("parse: нет времени -> null", parseTrafficSample('{"adapters":[]}'), null);
check("parse: адаптеры без счётчиков пропускаются", parseTrafficSample('{"t":1,"adapters":[{"name":"X","rx":"bad","tx":1}]}')?.adapters.length, 0);
const ruSample = parseTrafficSample(JSON.stringify({ t: 5, adapters: [{ name: "Беспроводная сеть", rx: 10, tx: 20 }] }));
check("parse: кириллица", ruSample?.adapters[0].name, "Беспроводная сеть");

/* -------------------- Расчёт скоростей -------------------- */
const mk = (t, list) => ({ t, adapters: list.map((a) => ({ ...a })) });
const aEth = (rx, tx, over = {}) => ({ ...eth(over), rx, tx });
const aWifi = (rx, tx, over = {}) => ({ ...wifiAdapter(over), rx, tx });

const s1 = mk(1000, [aEth(1_000_000, 2_000_000), aWifi(10_000_000, 20_000_000)]);
const s2 = mk(2000, [aEth(1_000_000 + 204_800, 2_000_000 + 102_400), aWifi(10_000_000 + 1_048_576, 20_000_000 + 524_288)]);
const rates = computeRates([s1, s2], 1000);
check("LAN rx = 200 КБ/с", near(rates.lan.rxBps, 204_800), true);
check("LAN tx = 100 КБ/с", near(rates.lan.txBps, 102_400), true);
check("Wi-Fi rx = 1 МБ/с", near(rates.wifi.rxBps, 1_048_576), true);
check("Wi-Fi tx = 0.5 МБ/с", near(rates.wifi.txBps, 524_288), true);
check("один снимок -> null", computeRates([s1], 1000), null);
check("пустой массив -> null", computeRates([], 1000), null);

// Выбор окна: последний снимок сравнивается с ближайшим к (latest - 1000)
const m0 = mk(0, [aEth(0, 0)]);
const m1 = mk(500, [aEth(500 * 1000, 0)]);
const m2 = mk(1000, [aEth(1_000 * 1000, 0)]);
const m3 = mk(1500, [aEth(1_500 * 1000, 0)]);
const m4 = mk(2000, [aEth(2_000 * 1000, 0)]);
const windowRates = computeRates([m4, m0, m2, m1, m3], 1000);
check("окно 1 с: скорость за последнюю секунду (1000 КБ/с)", near(windowRates.lan.rxBps, 1_000_000), true);
const shortRates = computeRates([m3, m4], 1000);
check("два снимка через 500 мс -> средняя за 500 мс (1000 КБ/с)", near(shortRates.lan.rxBps, 1_000_000), true);
check("слишком близкие снимки (<200 мс) -> null", computeRates([mk(1000, [aEth(0, 0)]), mk(1100, [aEth(1000, 0)])], 1000), null);

// Виртуальные и неизвестные адаптеры не учитываются
const v1 = mk(1000, [aEth(0, 0), aWifi(0, 0), aEth(0, 0, { name: "vEthernet", description: "Hyper-V Virtual Ethernet Adapter" })]);
const v2 = mk(2000, [aEth(1000, 1000), aWifi(0, 0), aEth(5_000_000, 5_000_000, { name: "vEthernet", description: "Hyper-V Virtual Ethernet Adapter" })]);
const vr = computeRates([v1, v2], 1000);
check("виртуальный адаптер не попадает в LAN", [vr.lan.rxBps, vr.lan.txBps], [1000, 1000]);

// Несколько LAN-адаптеров суммируются
const multi1 = mk(1000, [aEth(0, 0), aEth(0, 0, { name: "Ethernet 2" })]);
const multi2 = mk(2000, [aEth(1000, 2000), aEth(3000, 4000, { name: "Ethernet 2" })]);
const mr = computeRates([multi1, multi2], 1000);
check("несколько LAN складываются", [mr.lan.rxBps, mr.lan.txBps], [4000, 6000]);

// Сброс счётчиков (адаптер переподключился) — скачок не учитывается
const reset1 = mk(1000, [aEth(1_000_000, 2_000_000)]);
const reset2 = mk(2000, [aEth(100, 200)]);
const rr = computeRates([reset1, reset2], 1000);
check("сброс счётчика -> 0, без отрицательной скорости", [rr.lan.rxBps, rr.lan.txBps], [0, 0]);

// Новый адаптер без базового снимка пропускается
const new1 = mk(1000, [aEth(0, 0)]);
const new2 = mk(2000, [aEth(0, 0), aWifi(5_000_000, 5_000_000)]);
const nr = computeRates([new1, new2], 1000);
check("новый адаптер без базового снимка пропускается", [nr.wifi.rxBps, nr.wifi.txBps], [0, 0]);

/* -------------------- Выбор LAN / Wi-Fi по порогу -------------------- */
const lanFast = { lan: { rxBps: 200 * 1024, txBps: 100 * 1024 }, wifi: { rxBps: 50 * 1024, txBps: 50 * 1024 } };
const selDefault = selectStream(lanFast, 10);
check("LAN 300 КБ/с >= 10 КБ/с -> режим lan", selDefault.mode, "lan");
check("режим lan: скорости LAN", [selDefault.rxBps, selDefault.txBps], [200 * 1024, 100 * 1024]);
check("режим lan: lanTotalBps / wifiTotalBps", [selDefault.lanTotalBps, selDefault.wifiTotalBps], [300 * 1024, 100 * 1024]);

const selHigh = selectStream(lanFast, 500);
check("LAN 300 КБ/с < порога 500 КБ/с -> режим wifi", selHigh.mode, "wifi");
check("режим wifi: скорости Wi-Fi", [selHigh.rxBps, selHigh.txBps], [50 * 1024, 50 * 1024]);

check("ровно на пороге (300 >= 300) -> lan", selectStream(lanFast, 300).mode, "lan");
check("чуть ниже порога -> wifi", selectStream(lanFast, 301).mode, "wifi");

const lanIdle = { lan: { rxBps: 0, txBps: 0 }, wifi: { rxBps: 1234, txBps: 5678 } };
check("LAN 0 -> wifi", selectStream(lanIdle, 10).mode, "wifi");
check("LAN 0 -> показываются скорости Wi-Fi", (() => { const r = selectStream(lanIdle, 10); return [r.rxBps, r.txBps]; })(), [1234, 5678]);
check("порог 0 и LAN 0 -> всё равно wifi", selectStream(lanIdle, 0).mode, "wifi");
check("порог 0 и LAN > 0 -> lan", selectStream({ lan: { rxBps: 1, txBps: 0 }, wifi: { rxBps: 0, txBps: 0 } }, 0).mode, "lan");
check("нет скоростей -> null", selectStream(null, 10), null);
check("отрицательный порог трактуется как 0", selectStream({ lan: { rxBps: 10, txBps: 0 }, wifi: { rxBps: 0, txBps: 0 } }, -5).mode, "lan");

/* -------------------- Форматирование -------------------- */
check("KB/s: 0", formatSpeed(0, false), "0");
check("KB/s: 245 КБ/с", formatSpeed(245 * 1024, false), "245");
check("KB/s: округление до целого", formatSpeed(1.6 * 1024, false), "2");
check("KB/s: 1.5 МБ/с -> 1536", formatSpeed(1.5 * 1024 * 1024, false), "1536");
check("MB/s: 0 -> 0.00", formatSpeed(0, true), "0.00");
check("MB/s: 1.5 МБ/с -> 1.50", formatSpeed(1.5 * 1024 * 1024, true), "1.50");
check("MB/s: 0.25 МБ/с -> 0.25", formatSpeed(0.25 * 1024 * 1024, true), "0.25");
check("MB/s: 256 КБ/с -> 0.25", formatSpeed(256 * 1024, true), "0.25");
check("отрицательная скорость -> 0", formatSpeed(-500, false), "0");
check("NaN -> 0", formatSpeed(Number.NaN, true), "0.00");
check("unitLabel false", unitLabel(false), "KB/s");
check("unitLabel true", unitLabel(true), "MB/s");

console.log(failures === 0 ? "\nВсе тесты трафика прошли" : `\nОшибок: ${failures}`);
process.exit(failures === 0 ? 0 : 1);
