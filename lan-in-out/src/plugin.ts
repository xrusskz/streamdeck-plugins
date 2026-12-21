import streamDeck from "@elgato/streamdeck";
import { LanInOutAction } from "./actions/lan-in-out.ts";
import { readBackgroundFile } from "./background.ts";

/**
 * Команда от property inspector: прочитать файл картинки фона по пути
 * (используется для drag&drop файла из проводника).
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
 * Регистрация действия в Stream Deck.
 */
streamDeck.actions.registerAction(new LanInOutAction());
streamDeck.connect();
