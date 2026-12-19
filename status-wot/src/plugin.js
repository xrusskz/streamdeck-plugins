/*
  StatusWoT — плагин Stream Deck (SDK 3, @elgato/streamdeck).

  Клавиша состоит из трёх строк:
    1. Штатный заголовок (Title) — по умолчанию выключен в манифесте.
    2. Надпись: по умолчанию имя выбранного сервера, свой шрифт/размер/цвет.
    3. Число игроков онлайн: свой шрифт и размер, окраска по состоянию сервера.

  Обе нижние строки плагин рисует в картинке клавиши (SVG data-URI).
  Данные о онлайне берутся с wgstatus.com (https://api.wgstatus.com/api/data/wot).
*/

import streamDeck from '@elgato/streamdeck';

import { getServer, normalizeSettings } from './servers.js';
import { getStatusData, lookup } from './status.js';
import { buildSvg, buildTitle, svgDataUri } from './key.js';
import { readImageFile } from './background.js';

const ACTION_UUID = 'com.bubuka.statuswot.status';

/** @type {Map<string, {settings: object, timer: NodeJS.Timeout|null, busy: boolean, last: object|null, removed: boolean, title: string|null}>} */
const contexts = new Map();

function log(...args) {
	console.log('[StatusWoT]', ...args);
}

function clearTimer(state) {
	if (state.timer) {
		clearTimeout(state.timer);
		state.timer = null;
	}
}

function createState(settings) {
	return {
		settings,
		timer: null,
		busy: false,
		last: null,
		removed: false,
		title: null
	};
}

// ---------------------------------------------------------------------------
// Отрисовка
// ---------------------------------------------------------------------------

async function render(ev) {
	const state = contexts.get(ev.action.id);
	if (!state || !ev.action.isKey()) return;

	const server = getServer(state.settings.server);

	// Первая строка — штатный заголовок клавиши. По умолчанию он выключен,
	// поэтому текст не виден, пока пользователь не включит Title в приложении.
	const title = buildTitle(server.name, state.settings);
	if (state.title !== title) {
		state.title = title;
		await ev.action.setTitle(title);
	}

	const svg = buildSvg(state.last, state.settings, { serverName: server.name });
	await ev.action.setImage(svgDataUri(svg));
}

// ---------------------------------------------------------------------------
// Опрос
// ---------------------------------------------------------------------------

function schedule(ev, state) {
	if (state.removed) return;
	clearTimer(state);
	state.timer = setTimeout(() => {
		state.timer = null;
		refresh(ev, state, false);
	}, state.settings.interval * 1000);
}

async function refresh(ev, state, force) {
	if (state.removed) return;
	if (state.busy) {
		schedule(ev, state);
		return;
	}

	state.busy = true;
	const server = getServer(state.settings.server);
	try {
		const data = await getStatusData({
			force: force === true,
			ttl: state.settings.interval * 1000
		});
		// за время запроса настройки могли поменяться — результат уже неактуален
		if (state.removed) return;
		if (state.settings.server !== server.id) return;

		const info = lookup(server, data);
		const previous = state.last;
		state.last = info || { error: 'no entry' };

		const before = previous && !previous.error ? `${previous.state}:${previous.online}` : 'n/a';
		const after = info ? `${info.state}:${info.online}` : 'no data';
		if (before !== after) {
			log(`${server.name} -> ${after}`);
		}

		await render(ev);
	} catch (err) {
		if (!state.removed) {
			state.last = { error: err && err.message ? err.message : 'request failed' };
			log('refresh failed:', err && err.message);
			await render(ev);
		}
	} finally {
		state.busy = false;
		schedule(ev, state);
	}
}

// ---------------------------------------------------------------------------
// События
// ---------------------------------------------------------------------------

streamDeck.actions.onWillAppear(async (ev) => {
	log('willAppear', ev.action.id);
	const settings = normalizeSettings(ev.payload.settings);
	const state = contexts.get(ev.action.id);
	if (state) {
		clearTimer(state);
		state.settings = settings;
		state.last = null;
		state.removed = false;
		state.title = null; // заголовок переустанавливаем
	} else {
		contexts.set(ev.action.id, createState(settings));
	}

	const current = contexts.get(ev.action.id);
	try {
		await render(ev);
	} catch (err) {
		log('render failed:', err && err.message ? err.message : err);
	}
	refresh(ev, current, false);
});

streamDeck.actions.onWillDisappear((ev) => {
	const state = contexts.get(ev.action.id);
	if (!state) return;
	state.removed = true;
	clearTimer(state);
	contexts.delete(ev.action.id);
});

streamDeck.settings.onDidReceiveSettings(async (ev) => {
	const settings = normalizeSettings(ev.payload.settings);
	const state = contexts.get(ev.action.id);

	if (!state) {
		contexts.set(ev.action.id, createState(settings));
		await render(ev);
		refresh(ev, contexts.get(ev.action.id), false);
		return;
	}

	const serverChanged = state.settings.server !== settings.server;
	state.settings = settings;
	if (serverChanged) state.last = null;

	await render(ev);
	if (serverChanged) {
		refresh(ev, state, false);
	} else {
		schedule(ev, state);
	}
});

streamDeck.actions.onKeyDown((ev) => {
	// принудительное обновление по нажатию
	const state = contexts.get(ev.action.id);
	if (state) refresh(ev, state, true);
});

// ---------------------------------------------------------------------------
// Property inspector: чтение файла-фона по пути
// ---------------------------------------------------------------------------

streamDeck.ui.onSendToPlugin(async (ev) => {
	const payload = ev.payload || {};
	if (payload.command !== 'readBackground') return;

	const result = await readImageFile(payload.path);
	log('read background by path:', payload.path, result.error ? `error: ${result.error}` : `ok, ${Math.round(result.size / 1024)} KB, ${result.mime}`);

	await streamDeck.ui.sendToPropertyInspector({
		command: 'backgroundFile',
		path: payload.path,
		dataUri: result.dataUri || '',
		error: result.error || ''
	});
});

log(`starting, action ${ACTION_UUID}`);
streamDeck.connect().catch((err) => {
	log('connect failed:', err && err.message ? err.message : err);
});
