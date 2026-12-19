/*
  Данные о состоянии серверов World of Tanks с wgstatus.com.

  Запрос: https://api.wgstatus.com/api/data/wot (открытый, без ключа).
  Ответ: { results: [ [кластеры…], [итоги…] ] }

    результаты[0] — элементы type: "cluster":
        { type:"cluster", data:{ title:"МТ RUBY", servers:[
            { name:"RU1", status:"online", online:40661, majority:"good",
              recommendation:"recommended" }, … ] } }

    результаты[1] — элемент type: "online":
        { type:"online", data:[ { title:"WoT ALL", online:450232 }, … ] }

  Все клавиши плагина ходят через общий кэш: одновременные обновления
  обходятся одним HTTP-запросом.
*/

const API_URL = 'https://api.wgstatus.com/api/data/wot';
const REQUEST_TIMEOUT = 10000; // мс
const CACHE_TTL = 5000; // мс, минимальный интервал между запросами

/** @type {{at: number, data: object|null}} */
let cache = { at: 0, data: null };
/** @type {Promise<object>|null} */
let inflight = null;

async function request() {
	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);
	try {
		const response = await fetch(API_URL, {
			method: 'GET',
			headers: { accept: 'application/json' },
			signal: controller.signal
		});
		if (!response.ok) throw new Error(`HTTP ${response.status}`);
		return await response.json();
	} finally {
		clearTimeout(timer);
	}
}

function toInt(value) {
	return Number.isFinite(value) ? Math.trunc(value) : null;
}

function parse(payload) {
	const clusters = new Map();
	const totals = new Map();
	const groups = Array.isArray(payload && payload.results) ? payload.results : [];

	for (const group of groups) {
		const items = Array.isArray(group) ? group : [group];
		for (const item of items) {
			if (!item || typeof item !== 'object') continue;
			const data = item.data;
			if (!data) continue;

			if (item.type === 'cluster' && typeof data.title === 'string' && Array.isArray(data.servers)) {
				const servers = new Map();
				for (const server of data.servers) {
					if (!server || typeof server.name !== 'string') continue;
					servers.set(server.name, {
						status: typeof server.status === 'string' ? server.status : '',
						majority: typeof server.majority === 'string' ? server.majority : '',
						recommendation: typeof server.recommendation === 'string' ? server.recommendation : '',
						online: toInt(server.online)
					});
				}
				clusters.set(data.title, servers);
			} else if (item.type === 'online' && Array.isArray(data)) {
				for (const row of data) {
					if (!row || typeof row.title !== 'string') continue;
					totals.set(row.title, toInt(row.online));
				}
			}
		}
	}

	if (!clusters.size && !totals.size) throw new Error('unexpected response');
	return { clusters, totals };
}

/**
 * Возвращает разобранные данные wgstatus.com, при необходимости — из кэша.
 * @param {{force?: boolean, ttl?: number}} [options] force — игнорировать кэш.
 */
async function getStatusData(options) {
	const opts = options || {};
	const ttl = Number.isFinite(opts.ttl) ? Math.max(CACHE_TTL, opts.ttl) : CACHE_TTL;
	const now = Date.now();

	if (!opts.force && cache.data && now - cache.at < ttl) return cache.data;
	if (inflight) return inflight;

	inflight = (async () => {
		try {
			const payload = await request();
			const data = parse(payload);
			cache = { at: Date.now(), data };
			return data;
		} finally {
			inflight = null;
		}
	})();

	return inflight;
}

/**
 * Достаёт состояние выбранной записи из разобранных данных.
 * @param {object} entry запись из SERVERS (servers.js)
 * @param {object|null} data результат getStatusData()
 * @returns {{state: string, online: number|null, status: string}|null}
 *          state: good | minor | major | offline | unknown
 */
function lookup(entry, data) {
	if (!entry || !data) return null;

	if (entry.kind === 'total') {
		if (!data.totals.has(entry.total)) return null;
		const online = data.totals.get(entry.total);
		return { state: online === null ? 'unknown' : 'good', online, status: 'online' };
	}

	const servers = data.clusters.get(entry.cluster);
	if (!servers) return null;
	const info = servers.get(entry.server);
	if (!info) return null;

	if (info.status !== 'online') return { state: 'offline', online: null, status: info.status || 'offline' };

	let state = 'good';
	if (info.majority === 'minor') state = 'minor';
	else if (info.majority === 'major') state = 'major';

	return { state, online: info.online, status: info.status };
}

export { API_URL, getStatusData, lookup };
