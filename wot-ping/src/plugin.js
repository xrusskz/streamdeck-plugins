/*
  WoT Ping — плагин Stream Deck (SDK 3, @elgato/streamdeck).

  Клавиша состоит из трёх строк:
    1. Штатный заголовок (Title) — по умолчанию выключен в манифесте.
    2. Надпись: по умолчанию имя выбранного сервера, свой шрифт/размер/цвет.
    3. Пинг: свой шрифт и размер, окраска по порогам, включается чекбоксом.

  Обе нижние строки плагин рисует в картинке клавиши (SVG data-URI),
  пинг измеряется ICMP через штатный ping.exe Windows.
*/

import streamDeck from '@elgato/streamdeck';

import { getServer, normalizeSettings } from './servers.js';
import { pingHost } from './ping.js';
import { buildSvg, buildTitle, svgDataUri } from './key.js';
import { readImageFile } from './background.js';

const ACTION_UUID = 'com.bubuka.wotping.ping';

/** @type {Map<string, {settings: object, timer: NodeJS.Timeout|null, busy: boolean, last: {ok: boolean, ms: number|null}|null, removed: boolean, title: string|null, titleParams: object}>} */
const contexts = new Map();

function log(...args) {
  console.log('[WoT Ping]', ...args);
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
    title: null,
    titleParams: { showTitle: false, titleAlignment: 'top', titleFontSize: 12 }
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

  const svg = buildSvg(state.last, state.settings, {
    serverName: server.name,
    showTitle: state.titleParams.showTitle,
    titleAlignment: state.titleParams.titleAlignment,
    titleFontSize: state.titleParams.titleFontSize
  });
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
    refresh(ev, state);
  }, state.settings.interval * 1000);
}

async function refresh(ev, state) {
  if (state.removed) return;
  if (state.busy) {
    schedule(ev, state);
    return;
  }

  state.busy = true;
  const server = getServer(state.settings.server);
  try {
    const result = await pingHost(server.host);
    // за время пинга настройки могли поменяться — результат уже неактуален
    if (state.removed) return;
    if (state.settings.server !== server.id) return;

    const previous = state.last;
    state.last = result;
    if (!previous || previous.ok !== result.ok || previous.ms !== result.ms) {
      log(`${server.name} (${server.host}) -> ${result.ok ? result.ms + ' мс' : 'недоступен'}`);
    }
    await render(ev);
  } catch (err) {
    log('refresh failed:', err && err.message);
  } finally {
    state.busy = false;
    schedule(ev, state);
  }
}

// ---------------------------------------------------------------------------
// События
// ---------------------------------------------------------------------------

streamDeck.actions.onWillAppear(async (ev) => {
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
  await render(ev);
  refresh(ev, current);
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
    refresh(ev, contexts.get(ev.action.id));
    return;
  }

  const serverChanged = state.settings.server !== settings.server;
  state.settings = settings;
  if (serverChanged) state.last = null;

  await render(ev);
  if (serverChanged) {
    refresh(ev, state);
  } else {
    schedule(ev, state);
  }
});

streamDeck.actions.onTitleParametersDidChange(async (ev) => {
  const state = contexts.get(ev.action.id);
  if (!state) return;

  const params = ev.payload.titleParameters || {};
  const next = {
    showTitle: params.showTitle !== false,
    titleAlignment: params.titleAlignment || 'top',
    titleFontSize: Number(params.fontSize) || 12
  };
  if (JSON.stringify(state.titleParams) === JSON.stringify(next)) return;
  state.titleParams = next;
  await render(ev);
});

streamDeck.actions.onKeyDown((ev) => {
  // принудительное обновление по нажатию
  const state = contexts.get(ev.action.id);
  if (state) refresh(ev, state);
});

// ---------------------------------------------------------------------------
// Property inspector: чтение файла-фона по пути
// ---------------------------------------------------------------------------

streamDeck.ui.onSendToPlugin(async (ev) => {  const payload = ev.payload || {};
  if (payload.command !== 'readBackground') return;

  const result = await readImageFile(payload.path);
  log('чтение фона по пути:', payload.path, result.error ? `ошибка: ${result.error}` : `ок, ${Math.round(result.size / 1024)} КБ, ${result.mime}`);

  await streamDeck.ui.sendToPropertyInspector({
    command: 'backgroundFile',
    path: payload.path,
    dataUri: result.dataUri || '',
    error: result.error || ''
  });
});

streamDeck.connect();
