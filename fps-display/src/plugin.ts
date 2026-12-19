import streamDeck from "@elgato/streamdeck";
import { FpsDisplayAction } from "./actions/fps-display";
import { readBackgroundFile } from "./background";

/**
 * Запрос от property inspector: прочитать файл картинки фона по пути
 * (используется при перетаскивании файла в панель из проводника).
 */
streamDeck.ui.onSendToPlugin(async (ev) => {
  const payload = (ev.payload ?? {}) as { command?: string; path?: string };
  if (payload.command !== "readBackground") {
    return;
  }

  const result = await readBackgroundFile(payload.path);
  await streamDeck.ui.sendToPropertyInspector({
    command: "backgroundFile",
    path: payload.path ?? "",
    dataUri: result.dataUri ?? "",
    error: result.error ?? "",
  });
});

/**
 * Регистрация действия и подключение к Stream Deck.
 * Точка входа собирается в com.bubuka.fpsdisplay.sdPlugin/bin/plugin.js
 */
streamDeck.actions.registerAction(new FpsDisplayAction());
streamDeck.connect();
