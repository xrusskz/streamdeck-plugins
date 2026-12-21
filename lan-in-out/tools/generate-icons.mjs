// Генератор PNG-иконок плагина LanInOut через headless Chrome.
//
// Запуск: node --experimental-strip-types tools/generate-icons.mjs
//
// Создаёт:
//   com.bubuka.laninout.sdPlugin/imgs/plugin/marketplace.png       256x256
//   com.bubuka.laninout.sdPlugin/imgs/plugin/marketplace@2x.png    512x512
//   com.bubuka.laninout.sdPlugin/imgs/plugin/category-icon.png      28x28
//   com.bubuka.laninout.sdPlugin/imgs/plugin/category-icon@2x.png   56x56
//   com.bubuka.laninout.sdPlugin/imgs/actions/traffic/icon.png      20x20
//   com.bubuka.laninout.sdPlugin/imgs/actions/traffic/icon@2x.png   40x40
//   com.bubuka.laninout.sdPlugin/imgs/actions/traffic/key.png       72x72
//   com.bubuka.laninout.sdPlugin/imgs/actions/traffic/key@2x.png   144x144
import { mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { withChromePage } from "./chrome.mjs";
import { appIconHtml, monoIconHtml, svgPageHtml } from "./icon-art.mjs";
import { DEFAULT_SETTINGS } from "../src/settings.ts";
import { renderSvg } from "../src/svg-renderer.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, "..");
const IMGS = path.join(ROOT, "com.bubuka.laninout.sdPlugin", "imgs");

const targets = [
  { file: "plugin/marketplace.png", size: 256, kind: "app" },
  { file: "plugin/marketplace@2x.png", size: 512, kind: "app" },
  { file: "plugin/category-icon.png", size: 28, kind: "mono" },
  { file: "plugin/category-icon@2x.png", size: 56, kind: "mono" },
  { file: "actions/traffic/icon.png", size: 20, kind: "mono" },
  { file: "actions/traffic/icon@2x.png", size: 40, kind: "mono" },
  { file: "actions/traffic/key.png", size: 72, kind: "key" },
  { file: "actions/traffic/key@2x.png", size: 144, kind: "key" },
];

const defaultKeySvg = renderSvg(
  { mode: "lan", rxBps: 0, txBps: 0, lanTotalBps: 0, wifiTotalBps: 0 },
  DEFAULT_SETTINGS,
);

await withChromePage(async (api) => {
  for (const t of targets) {
    const outPath = path.join(IMGS, t.file);
    mkdirSync(path.dirname(outPath), { recursive: true });
    const html =
      t.kind === "app" ? appIconHtml(t.size) : t.kind === "mono" ? monoIconHtml(t.size) : svgPageHtml(defaultKeySvg, t.size);
    await api.capture({ html, width: t.size, height: t.size, outPath });
    console.log(`OK ${t.file} (${t.size}x${t.size})`);
  }
});

console.log("Готово.");
