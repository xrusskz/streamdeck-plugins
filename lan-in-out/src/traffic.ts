/**
 * Логика сетевого трафика LanInOut: классификация адаптеров, расчёт скоростей
 * по счётчикам байт, выбор источника (LAN или Wi-Fi) и форматирование чисел.
 *
 * Модуль не зависит от Stream Deck и PowerShell — его легко тестировать.
 */

export interface AdapterCounters {
  name: string;
  description: string;
  status: string;
  mediaType: string;
  physicalMediaType: string;
  /** Всего принято байт с момента запуска адаптера. */
  rx: number;
  /** Всего отправлено байт с момента запуска адаптера. */
  tx: number;
}

export interface TrafficSample {
  /** Время снятия показаний, мс Unix. */
  t: number;
  adapters: AdapterCounters[];
}

export interface KindRates {
  rxBps: number;
  txBps: number;
}

export interface TrafficRates {
  lan: KindRates;
  wifi: KindRates;
}

export type TrafficMode = "lan" | "wifi";

export interface TrafficReading {
  mode: TrafficMode;
  rxBps: number;
  txBps: number;
  /** Суммарная скорость LAN (вх.+исх.), байт/с. */
  lanTotalBps: number;
  /** Суммарная скорость Wi-Fi (вх.+исх.), байт/с. */
  wifiTotalBps: number;
}

export type AdapterKind = "lan" | "wifi" | "other";

const WIFI_RE = /802\.11|wi-?fi|wireless|wlan|беспровод/i;
const ETHERNET_RE = /802\.3|ethernet|gigabit|gbe\b/i;
const VIRTUAL_RE =
  /virtual|hyper-v|vmware|virtualbox|vbox|tap-windows|\btap\b|\btun\b|vpn|loopback|wintun|wireguard|openvpn|tailscale|zerotier|bluetooth|npcap|\bbridge\b|docker|\bwsl\b|teredo|isatap|pseudo|kernel debug/i;

/**
 * Определяет тип адаптера по метаданным Get-NetAdapter.
 * LAN — физический Ethernet (802.3) в состоянии Up; Wi-Fi — беспроводной адаптер.
 * Виртуальные адаптеры (VPN, Hyper-V, TAP и т.п.) игнорируются.
 */
export function classifyAdapter(adapter: Pick<AdapterCounters, "name" | "description" | "status" | "mediaType" | "physicalMediaType">): AdapterKind {
  const name = String(adapter.name ?? "");
  const description = String(adapter.description ?? "");
  const mediaType = String(adapter.mediaType ?? "");
  const physicalMediaType = String(adapter.physicalMediaType ?? "");
  const status = String(adapter.status ?? "").trim().toLowerCase();
  const combined = `${name} ${description} ${mediaType} ${physicalMediaType}`;

  if (VIRTUAL_RE.test(combined)) {
    return "other";
  }

  if (WIFI_RE.test(`${mediaType} ${physicalMediaType} ${description} ${name}`)) {
    return "wifi";
  }

  if (status === "up" && ETHERNET_RE.test(`${mediaType} ${physicalMediaType} ${description}`)) {
    return "lan";
  }

  return "other";
}

/**
 * Разбирает строку JSON от netstats.ps1 в TrafficSample.
 * Возвращает null, если строка не является корректным снимком.
 */
export function parseTrafficSample(line: string): TrafficSample | null {
  let raw: unknown;
  try {
    raw = JSON.parse(line.replace(/^\uFEFF/, ""));
  } catch {
    return null;
  }
  if (!raw || typeof raw !== "object") {
    return null;
  }
  const obj = raw as { t?: unknown; adapters?: unknown };
  if (!Array.isArray(obj.adapters)) {
    return null;
  }
  const t = Number(obj.t);
  if (!Number.isFinite(t) || t <= 0) {
    return null;
  }

  const adapters: AdapterCounters[] = [];
  for (const item of obj.adapters) {
    if (!item || typeof item !== "object") {
      continue;
    }
    const a = item as Record<string, unknown>;
    const rx = Number(a.rx);
    const tx = Number(a.tx);
    if (!Number.isFinite(rx) || !Number.isFinite(tx)) {
      continue;
    }
    adapters.push({
      name: String(a.name ?? ""),
      description: String(a.description ?? ""),
      status: String(a.status ?? ""),
      mediaType: String(a.mediaType ?? ""),
      physicalMediaType: String(a.physicalMediaType ?? ""),
      rx: Math.max(0, rx),
      tx: Math.max(0, tx),
    });
  }

  return { t, adapters };
}

/**
 * Считает скорости по истории снимков: последний снимок сравнивается со снимком,
 * ближайшим к (последний − windowMs). Если данных недостаточно — null.
 */
export function computeRates(samples: TrafficSample[], windowMs = 1000): TrafficRates | null {
  if (!Array.isArray(samples) || samples.length < 2) {
    return null;
  }

  const sorted = samples
    .filter((s) => s && Number.isFinite(s.t) && Array.isArray(s.adapters))
    .slice()
    .sort((a, b) => a.t - b.t);
  if (sorted.length < 2) {
    return null;
  }

  const latest = sorted[sorted.length - 1];
  const target = latest.t - Math.max(100, windowMs);

  let baseline: TrafficSample | null = null;
  for (let i = 0; i < sorted.length - 1; i++) {
    const candidate = sorted[i];
    if (latest.t - candidate.t < 200) {
      continue; // слишком маленький интервал — скорость получится шумной
    }
    if (!baseline || Math.abs(candidate.t - target) < Math.abs(baseline.t - target)) {
      baseline = candidate;
    }
  }
  if (!baseline) {
    return null;
  }

  const dt = (latest.t - baseline.t) / 1000;
  if (!(dt > 0)) {
    return null;
  }

  const previous = new Map<string, AdapterCounters>();
  for (const adapter of baseline.adapters) {
    previous.set(adapter.name, adapter);
  }

  const totals: Record<AdapterKind, { rx: number; tx: number }> = {
    lan: { rx: 0, tx: 0 },
    wifi: { rx: 0, tx: 0 },
    other: { rx: 0, tx: 0 },
  };

  for (const adapter of latest.adapters) {
    const kind = classifyAdapter(adapter);
    if (kind === "other") {
      continue;
    }
    const before = previous.get(adapter.name);
    if (!before) {
      continue;
    }
    // Сброс счётчика (перезапуск/переподключение адаптера) — пропускаем скачок.
    const deltaRx = adapter.rx >= before.rx ? adapter.rx - before.rx : 0;
    const deltaTx = adapter.tx >= before.tx ? adapter.tx - before.tx : 0;
    totals[kind].rx += deltaRx / dt;
    totals[kind].tx += deltaTx / dt;
  }

  return {
    lan: { rxBps: totals.lan.rx, txBps: totals.lan.tx },
    wifi: { rxBps: totals.wifi.rx, txBps: totals.wifi.tx },
  };
}

/**
 * Выбирает отображаемый поток: LAN, если суммарная скорость LAN (вх.+исх.)
 * не меньше порога (КБ/с) и больше нуля; иначе — Wi-Fi.
 */
export function selectStream(rates: TrafficRates | null, thresholdKbps: number): TrafficReading | null {
  if (!rates) {
    return null;
  }
  const threshold = Number.isFinite(thresholdKbps) ? Math.max(0, thresholdKbps) : 0;
  const thresholdBps = threshold * 1024;
  const lanTotal = rates.lan.rxBps + rates.lan.txBps;
  const wifiTotal = rates.wifi.rxBps + rates.wifi.txBps;
  const useLan = lanTotal > 0 && lanTotal >= thresholdBps;

  return useLan
    ? {
        mode: "lan",
        rxBps: rates.lan.rxBps,
        txBps: rates.lan.txBps,
        lanTotalBps: lanTotal,
        wifiTotalBps: wifiTotal,
      }
    : {
        mode: "wifi",
        rxBps: rates.wifi.rxBps,
        txBps: rates.wifi.txBps,
        lanTotalBps: lanTotal,
        wifiTotalBps: wifiTotal,
      };
}

/**
 * Форматирует скорость для клавиши (без единицы измерения):
 * KB/s — целое число; MB/s — два знака после запятой (1 МБ = 1024 КБ).
 */
export function formatSpeed(bytesPerSec: number, unitMB: boolean): string {
  const value = Number.isFinite(bytesPerSec) && bytesPerSec > 0 ? bytesPerSec : 0;
  if (unitMB) {
    const mb = value / (1024 * 1024);
    return mb.toFixed(2);
  }
  const kb = value / 1024;
  return String(Math.round(kb));
}

/** Единица измерения по настройке speedMB. */
export function unitLabel(unitMB: boolean): string {
  return unitMB ? "MB/s" : "KB/s";
}
