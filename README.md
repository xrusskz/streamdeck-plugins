# Stream Deck plugins

![WoT Ping](wot-ping/images/hero.jpg)

Плагины для Elgato Stream Deck: исходники и готовые к установке пакеты.

| Плагин | Что делает | Платформа | Папка |
|---|---|---|---|
| **WoT Ping** | ICMP-пинг до игрового сервера World of Tanks / «Мир танков» на клавише: три строки (заголовок, надпись, пинг), цвет по порогам, свой фон | Windows | [`wot-ping/`](wot-ping/) |

## Установка плагинов

1. Скачайте файл `*.streamDeckPlugin` из папки плагина (`<плагин>/dist/`) или из
   раздела [Releases](../../releases).
2. Откройте файл двойным кликом — Stream Deck установит плагин.
3. Перетащите действие на клавишу.

## Требования

Все плагины в этом репозитории собраны на **Stream Deck SDK 3**:

- **Stream Deck 7.1 или выше**;
- **Node.js 24 или выше** — отдельно ставить не нужно, используется встроенный
  в Stream Deck Node.js.

Платформа: Windows 10+ (пинг измеряется штатным `ping.exe`, macOS не
поддерживается).

## Сборка из исходников

Общая схема для каждого плагина (исходники — ES-модули в `src/`, сборка бандла
через rollup, `@elgato/streamdeck` упаковывается внутрь):

```powershell
cd wot-ping
npm install
npm run build      # src/ -> com.bubuka.wotping.sdPlugin/bin/plugin.js
npm run validate   # проверка манифеста официальным валидатором
npm run pack       # dist/<uuid>.streamDeckPlugin
```

Подробности, грабли и заметки по отладке — в `README.md` соответствующего
плагина.

## Скриншоты

WoT Ping — клавиша с пингом в интерфейсе Stream Deck:

| Настройки | Клавиша на устройстве |
|---|---|
| ![Настройки](wot-ping/images/screenshot-2.png) | ![Клавиша](wot-ping/images/screenshot-3.jpg) |

Ещё: [скриншот 1](wot-ping/images/screenshot-1.jpg) · [скриншот 4](wot-ping/images/screenshot-4.jpg)

## Структура репозитория

```
wot-ping/                            # один плагин — одна папка
├─ src/                              # исходники (ESM)
├─ com.bubuka.wotping.sdPlugin/      # готовый плагин: манифест, бандл, PI, иконки
├─ dist/                             # собранный .streamDeckPlugin
├─ images/                           # hero.jpg для шапки README и скриншоты
├─ rollup.config.mjs
└─ package.json
```

## Лицензия

[MIT](LICENSE) — можно свободно использовать, изменять и распространять,
в том числе в коммерческих целях, при сохранении текста лицензии.
