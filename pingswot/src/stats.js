/*
  Онлайн World of Tanks по серверам.

  Источник — wgstatus.com (сервис мониторинга серверов WG), публичное API:
    GET https://api.wgstatus.com/api/data/wot
  Ответ: { results: [ [ { data: { title, servers: [ { name: "RU1",
  online: 40516, status: "online", majority: "good" } ] } } ] ] }

  Данные на сайте обновляются раз в 15 секунд, поэтому ответ кэшируется:
  один HTTP-запрос обслуживает все клавиши плагина. При ошибке сети или
  разборе возвращается пустой результат, на клавише выводится прочерк.
*/

const STATS_URL = 'https://api.wgstatus.com/api/data/wot';
const CACHE_TTL_MS = 15000; // совпадает с периодом обновления у wgstatus
const REQUEST_TIMEOUT_MS = 8000;

/** @type {{at: number, data: Map<string, {online: number|null, status: string}>}|null} */
let cache = null;
/** @type {Promise<Map<string, {online: number|null, status: string}>>|null} */
let pending = null;

function toNumber(value) {
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

// Разбирает ответ API в карту вида "RU1" -> { online, status }.
export function parseStats(json) {
  const map = new Map();
  const groups = json && Array.isArray(json.results) ? json.results : [];

  for (const group of groups) {
    if (!Array.isArray(group)) continue;
    for (const item of group) {
      const data = item && item.data;
      const servers = data && data.servers;
      if (!Array.isArray(servers)) continue;
      for (const server of servers) {
        const name = typeof server.name === 'string' ? server.name.trim().toUpperCase() : '';
        if (!name) continue;
        map.set(name, {
          online: toNumber(server.online),
          status: typeof server.status === 'string' ? server.status : ''
        });
      }
    }
  }
  return map;
}

async function fetchStats() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(STATS_URL, {
      headers: { accept: 'application/json', 'user-agent': 'PingSWoT Stream Deck plugin' },
      signal: controller.signal
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return parseStats(await response.json());
  } finally {
    clearTimeout(timer);
  }
}

// Возвращает карту онлайна, используя кэш. Ошибки не пробрасываются:
// при сбое отдаётся пустая карта, клавиша покажет прочерк.
export async function getStatsMap(force = false) {
  const now = Date.now();
  if (!force && cache && now - cache.at < CACHE_TTL_MS) return cache.data;
  if (pending) return pending;

  pending = (async () => {
    try {
      const data = await fetchStats();
      cache = { at: Date.now(), data };
      return data;
    } catch (err) {
      console.log('[PingSWoT] онлайн недоступен:', err && err.message);
      // держим прошлые данные, но не дольше пяти минут
      if (cache && Date.now() - cache.at < 5 * 60 * 1000) return cache.data;
      return new Map();
    } finally {
      pending = null;
    }
  })();

  return pending;
}

// Онлайн конкретного сервера по его имени (RU1, EU3, ...).
export async function getServerOnline(serverName, force = false) {
  const map = await getStatsMap(force);
  const key = String(serverName || '').trim().toUpperCase();
  const entry = map.get(key);
  if (!entry) return { online: null, status: '' };
  return entry;
}