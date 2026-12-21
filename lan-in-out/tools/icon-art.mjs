// Общие SVG-макеты иконок LanInOut (используются генераторами иконок и изображений).

/** Цветная иконка приложения/плагина (квадрат со скруглением, стрелки и название). */
export function appIconHtml(size) {
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><style>
html, body { margin: 0; padding: 0; width: ${size}px; height: ${size}px; background: transparent; overflow: hidden; }
svg { display: block; width: ${size}px; height: ${size}px; }
</style></head><body>
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 288 288">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#1c2b3f"/>
      <stop offset="1" stop-color="#0b1017"/>
    </linearGradient>
    <linearGradient id="edge" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#00e5ff"/>
      <stop offset="1" stop-color="#00a3bd"/>
    </linearGradient>
    <linearGradient id="down" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#4df0ff"/>
      <stop offset="1" stop-color="#00c4e0"/>
    </linearGradient>
    <linearGradient id="up" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffe08a"/>
      <stop offset="1" stop-color="#ffc23d"/>
    </linearGradient>
  </defs>
  <rect x="9" y="9" width="270" height="270" rx="62" fill="url(#bg)" stroke="url(#edge)" stroke-width="8"/>
  <!-- Входящий трафик: стрелка вниз (слева) -->
  <g fill="url(#down)">
    <rect x="80" y="50" width="28" height="58" rx="5"/>
    <polygon points="60,100 128,100 94,144"/>
  </g>
  <!-- Исходящий трафик: стрелка вверх (справа) -->
  <g fill="url(#up)">
    <rect x="180" y="84" width="28" height="58" rx="5"/>
    <polygon points="160,90 228,90 194,46"/>
  </g>
  <text x="144" y="221" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-weight="800"
        font-size="45" fill="#ffffff" letter-spacing="-0.5">LanInOut</text>
</svg>
</body></html>`;
}

/** Монохромная белая иконка для списка действий/категории (прозрачный фон). */
export function monoIconHtml(size) {
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><style>
html, body { margin: 0; padding: 0; width: ${size}px; height: ${size}px; background: transparent; overflow: hidden; }
svg { display: block; width: ${size}px; height: ${size}px; }
</style></head><body>
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64">
  <!-- Входящая скорость: стрелка вниз -->
  <g fill="#ffffff">
    <rect x="15.5" y="7" width="7" height="27" rx="1.5"/>
    <polygon points="8,29 30,29 19,53"/>
  </g>
  <!-- Исходящая скорость: стрелка вверх -->
  <g fill="#ffffff">
    <rect x="41.5" y="30" width="7" height="27" rx="1.5"/>
    <polygon points="34,35 56,35 45,11"/>
  </g>
</svg>
</body></html>`;
}

/** HTML-страница с готовым SVG клавиши (для рендера PNG-иконки клавиши). */
export function svgPageHtml(svg, size) {
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><style>
html, body { margin: 0; padding: 0; width: ${size}px; height: ${size}px; background: transparent; overflow: hidden; }
svg { display: block; width: ${size}px; height: ${size}px; }
</style></head><body>${svg}</body></html>`;
}
