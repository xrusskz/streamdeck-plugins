// Тесты SVG-рендера клавиши LanInOut (без Stream Deck).
// Запуск: node --experimental-strip-types tools/test-renderer.mjs
import { DEFAULT_SETTINGS, normalizeSettings } from "../src/settings.ts";
import { renderSvg, fitToWidth, textWidthFactor, buildLabel, buildUnit } from "../src/svg-renderer.ts";

let failures = 0;
const check = (name, actual, expected) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  console.log(`${ok ? "PASS" : "FAIL"}  ${name} -> ${JSON.stringify(actual)}${ok ? "" : ` (ожидалось ${JSON.stringify(expected)})`}`);
  if (!ok) failures++;
};

const settings = normalizeSettings({});
check("настройки по умолчанию совпадают с DEFAULT_SETTINGS", settings, DEFAULT_SETTINGS);

const lan = {
  mode: "lan",
  rxBps: 245 * 1024,
  txBps: 48 * 1024,
  lanTotalBps: 293 * 1024,
  wifiTotalBps: 0,
};
const wifi = {
  mode: "wifi",
  rxBps: 1.5 * 1024 * 1024,
  txBps: 0.25 * 1024 * 1024,
  lanTotalBps: 0,
  wifiTotalBps: 1.75 * 1024 * 1024,
};

const texts = (svg) => [...svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]);
const textEls = (svg) => [...svg.matchAll(/<text([^>]*)>([^<]*)<\/text>/g)].map((m) => ({ attrs: m[1], text: m[2] }));
const attr = (attrs, name) => {
  const m = attrs.match(new RegExp(`\\b${name}="([^"]*)"`));
  return m ? m[1] : undefined;
};
const fills = (svg) => textEls(svg).map((t) => attr(t.attrs, "fill"));
const fonts = (svg) => textEls(svg).map((t) => attr(t.attrs, "font-family"));
const polygons = (svg) => [...svg.matchAll(/<polygon points="([^"]+)"[^>]*fill="([^"]+)"\/>/g)].map((m) => ({ points: m[1], fill: m[2] }));
const ey = (fromTop, size) => String(Math.round((fromTop + size * 0.35) * 100) / 100);

// --- Базовая отрисовка LAN ---
const svg = renderSvg(lan, settings);
check("LAN: 4 строки", texts(svg), ["Lan", "245", "48", "KB/s"]);
check("LAN: метка Lan", buildLabel(lan, settings), "Lan");
check("WiFi: метка всегда WiFi", buildLabel(wifi, { ...settings, line1Text: "Ethernet" }), "WiFi");
check("LAN: своя метка", buildLabel(lan, { ...settings, line1Text: "Ethernet" }), "Ethernet");
check("без данных: метка Lan", buildLabel(null, settings), "Lan");

// --- WiFi ---
const wifiSvg = renderSvg(wifi, settings);
check("WiFi: метка WiFi", texts(wifiSvg), ["WiFi", "1536", "256", "KB/s"]);

// --- Единицы MB/s ---
const mbSettings = { ...settings, speedMB: true };
check("MB/s: число и единица", texts(renderSvg(wifi, mbSettings)), ["WiFi", "1.50", "0.25", "MB/s"]);
check("buildUnit: KB/s", buildUnit(settings), "KB/s");
check("buildUnit: MB/s", buildUnit(mbSettings), "MB/s");
check("buildUnit: свой текст", buildUnit({ ...settings, line4Text: "Speed" }), "Speed");
const customUnit = renderSvg(lan, { ...settings, line4Text: "Net" });
check("свой текст 4-й строки вместо единицы", texts(customUnit), ["Lan", "245", "48", "Net"]);

// --- Скрытие строк ---
check("showLine1=false скрывает метку", texts(renderSvg(lan, { ...settings, showLine1: false })), ["245", "48", "KB/s"]);
check("showLine4=false скрывает единицу", texts(renderSvg(lan, { ...settings, showLine4: false })), ["Lan", "245", "48"]);
check("пустая метка LAN не рисуется", texts(renderSvg(lan, { ...settings, line1Text: "" })), ["245", "48", "KB/s"]);
check("пустая метка LAN, но WiFi рисуется", texts(renderSvg(wifi, { ...settings, line1Text: "" }))[0], "WiFi");
check("без данных: нули и Lan", texts(renderSvg(null, settings)), ["Lan", "0", "0", "KB/s"]);

// --- Стрелки (по умолчанию) ---
const arrows = polygons(svg);
check("две стрелки (вниз и вверх)", arrows.length, 2);
check("стрелка 2-й строки — цвет строки 2", arrows[0].fill, "#00E5FF");
check("стрелка 3-й строки — цвет строки 3", arrows[1].fill, "#FFD166");
const triY = (points) => points.split(" ").map((p) => Number(p.split(",")[1]));
const downY = triY(arrows[0].points);
const upY = triY(arrows[1].points);
check("входящая: стрелка вниз (вершина ниже основания)", Math.max(...downY) - Math.min(...downY) > 0 && downY[2] === Math.max(...downY), true);
check("исходящая: стрелка вверх (вершина выше основания)", upY[2] === Math.min(...upY), true);
const triX = (points) => points.split(" ").map((p) => Number(p.split(",")[0]));
check("треугольники смещены влево (x < 30)", triX(arrows[0].points).every((x) => x >= 8 && x < 30), true);

// --- Надпись In / Out вместо стрелки ---
const labelSettings = { ...settings, line2Arrow: false, line3Arrow: false };
const labelSvg = renderSvg(lan, labelSettings);
check("In/Out: без стрелок", polygons(labelSvg).length, 0);
check("In/Out: надписи и числа", texts(labelSvg), ["Lan", "In", "245", "Out", "48", "KB/s"]);
const labelEls = textEls(labelSvg);
const inEl = labelEls.find((t) => t.text === "In");
const outEl = labelEls.find((t) => t.text === "Out");
const rxEl = labelEls.find((t) => t.text === "245");
const txEl = labelEls.find((t) => t.text === "48");
check("In: слева (text-anchor=start, x=8)", attr(inEl.attrs, "text-anchor") === "start" && attr(inEl.attrs, "x") === "8", true);
check("Out: слева (text-anchor=start, x=8)", attr(outEl.attrs, "text-anchor") === "start" && attr(outEl.attrs, "x") === "8", true);
check("число входящей центрируется (text-anchor=middle)", attr(rxEl.attrs, "text-anchor"), "middle");
check("центр свободного места справа от маркера (x > 72)", Number(attr(rxEl.attrs, "x")) > 72, true);
check("число входящей и исходящей на одной оси X", attr(rxEl.attrs, "x"), attr(txEl.attrs, "x"));
const onlyOut = renderSvg(lan, { ...settings, line3Arrow: false });
check("стрелка вниз + надпись Out", polygons(onlyOut).length === 1 && texts(onlyOut).includes("Out"), true);
const onlyIn = renderSvg(lan, { ...settings, line2Arrow: false });
check("надпись In + стрелка вверх", polygons(onlyIn).length === 1 && texts(onlyIn).includes("In"), true);
const emptyMarker = renderSvg(lan, { ...settings, line2Arrow: false, line2Text: "", line3Arrow: false });
check("пустая надпись без стрелки: только число", texts(emptyMarker), ["Lan", "245", "Out", "48", "KB/s"]);

// --- Вертикальное положение (центр строки, px от верха) ---
check("строка 1: y = 18, 20px", attr(textEls(svg)[0].attrs, "y"), ey(18, 20));
check("строка 2: y = 56, 28px", attr(textEls(svg)[1].attrs, "y"), ey(56, 28));
check("строка 3: y = 90, 28px", attr(textEls(svg)[2].attrs, "y"), ey(90, 28));
check("строка 4: y = 126, 18px", attr(textEls(svg)[3].attrs, "y"), ey(126, 18));
const custom = renderSvg(lan, { ...settings, line1Y: 100, line2Y: 40, line3Y: 10, line4Y: 0 });
const customEls = textEls(custom);
check("своё положение строки 1 (100)", attr(customEls[0].attrs, "y"), ey(100, 20));
check("своё положение строки 2 (40)", attr(customEls[1].attrs, "y"), ey(40, 28));
check("своё положение строки 3 (10)", attr(customEls[2].attrs, "y"), ey(10, 28));
check("своё положение строки 4 (0)", attr(customEls[3].attrs, "y"), ey(0, 18));
const low = renderSvg(lan, { ...settings, line2Y: 20 });
const high = renderSvg(lan, { ...settings, line2Y: 120 });
check("ниже по Y — ниже на клавише", Number(attr(textEls(high)[1].attrs, "y")) > Number(attr(textEls(low)[1].attrs, "y")), true);
const outOfRange = renderSvg(lan, { ...settings, line1Y: -50, line2Y: 500, line3Y: 999 });
check("Y ограничивается 0–144 (строка 1)", attr(textEls(outOfRange)[0].attrs, "y"), ey(0, 20));
check("Y ограничивается 0–144 (строка 2)", attr(textEls(outOfRange)[1].attrs, "y"), ey(144, 28));

// --- Шрифт, размер, цвет ---
check("шрифт по умолчанию: Segoe UI + запасные", fonts(svg)[0], "Segoe UI, Arial, sans-serif");
const styled = renderSvg(lan, {
  ...settings,
  line1Font: "Georgia",
  line1FontSize: 16,
  line1Color: "#FF0000",
  line2Font: "Consolas",
  line2FontSize: 32,
  line2Color: "#00FF00",
  line3Font: "Tahoma",
  line3Color: "#0000FF",
  line4Font: "Verdana",
  line4Color: "#ABCDEF",
});
const styledEls = textEls(styled);
check("строка 1: шрифт", fonts(styled)[0], "Georgia, Segoe UI, Arial, sans-serif");
check("строка 1: цвет", fills(styled)[0], "#FF0000");
check("строка 1: размер", attr(styledEls[0].attrs, "font-size"), "16");
check("строка 2: шрифт", fonts(styled)[1], "Consolas, Segoe UI, Arial, sans-serif");
check("строка 2: цвет", fills(styled)[1], "#00FF00");
check("строка 2: размер", attr(styledEls[1].attrs, "font-size"), "32");
check("строка 3: цвет", fills(styled)[2], "#0000FF");
check("строка 4: цвет", fills(styled)[3], "#ABCDEF");
check("жирность 700", styled.includes('font-weight="700"'), true);
const badColor = renderSvg(lan, { ...settings, line2Color: "red" });
check("некорректный цвет заменяется цветом по умолчанию", fills(badColor)[1], "#00E5FF");
const emptyFont = renderSvg(lan, { ...settings, line1Font: "", line2Font: "", line4Font: "" });
check("пустой шрифт -> Segoe UI", fonts(emptyFont), [
  "Segoe UI, Arial, sans-serif",
  "Segoe UI, Arial, sans-serif",
  "Segoe UI, Arial, sans-serif",
  "Segoe UI, Arial, sans-serif",
]);
const stack = renderSvg(lan, { ...settings, line1Font: "Tahoma, Verdana, sans-serif" });
check("готовый стек шрифтов не дублируется", fonts(stack)[0], "Tahoma, Verdana, sans-serif");

// --- Автоподгонка ---
check("fitToWidth: короткое число не ужимается", fitToWidth("245", 28, 105), 28);
check("fitToWidth: длинное число ужимается", fitToWidth("1234567890", 28, 105) < 28, true);
check("fitToWidth: не ниже 10", fitToWidth("1".repeat(80), 28, 105), 10);
check("fitToWidth: пустой текст", fitToWidth("", 28, 105), 28);
check("textWidthFactor: 'Lan' = 1.78", Math.round(textWidthFactor("Lan") * 100) / 100, 1.78);
const huge = renderSvg(
  { ...lan, rxBps: 123456789 * 1024, txBps: 987654321 * 1024 },
  { ...settings, line2FontSize: 64, line3FontSize: 64 },
);
check("очень большие скорости ужимаются под ширину", Number(attr(textEls(huge)[1].attrs, "font-size")) < 64, true);
const longMarker = renderSvg(lan, { ...settings, line2Arrow: false, line2Text: "Incoming" });
check("длинная надпись Incoming ужимается", Number(attr(textEls(longMarker).find((t) => t.text === "Incoming").attrs, "font-size")) < 28, true);

// --- Панель и фон ---
const panel = '<rect x="3" y="3" width="138" height="138" rx="16" fill="#0e1319" stroke="#2b3542" stroke-width="2"/>';
check("панель по умолчанию", svg.includes(panel), true);
check("SVG одной строкой без переносов", svg.includes("\n"), false);
check("SVG начинается и заканчивается тегом svg", svg.startsWith("<svg") && svg.endsWith("</svg>"), true);

const PNG_TINY = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
const withBg = renderSvg(lan, { ...settings, background: PNG_TINY });
check("фон: <image> с href и xlink:href", withBg.includes(`<image x="0" y="0" width="144" height="144" preserveAspectRatio="xMidYMid slice" href="${PNG_TINY}" xlink:href="${PNG_TINY}"/>`), true);
check("фон: панель не рисуется", withBg.includes("<rect"), false);
check("фон: текст с тенью-обводкой (удвоенные строки)", texts(withBg), ["Lan", "Lan", "245", "245", "48", "48", "KB/s", "KB/s"]);
check("фон: стрелки с обводкой", (withBg.match(/<polygon /g) || []).length, 4);
check("фон: тень рисуется перед основным текстом", withBg.indexOf('fill="#0b0f14"') < withBg.indexOf('fill="#FFFFFF"'), true);
const badBg = renderSvg(lan, { ...settings, background: "javascript:alert(1)" });
check("некорректный фон игнорируется", badBg.includes("<image"), false);

// --- Экранирование XML ---
const escaped = renderSvg(lan, { ...settings, line1Text: "<&\"'", line4Text: "<Net>" });
check("XML-экранирование метки", escaped.includes("&lt;&amp;&quot;&apos;"), true);
check("XML-экранирование 4-й строки", escaped.includes("&lt;Net&gt;"), true);
check("XML-экранирование не ломает теги", (escaped.match(/<text /g) || []).length, 4);

console.log(failures === 0 ? "\nВсе тесты рендера прошли" : `\nОшибок: ${failures}`);
process.exit(failures === 0 ? 0 : 1);
