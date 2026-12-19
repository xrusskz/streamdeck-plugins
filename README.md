# Stream Deck plugins

| WoT Ping |
|---|
| ![WoT Ping](wot-ping/images/hero.jpg) |

| StatusWoT |
|---|
| ![StatusWoT](status-wot/images/image.png) |

Плагины для Elgato Stream Deck: исходники и готовые к установке пакеты.

| Плагин | Что делает | Платформа | Папка |
|---|---|---|---|
| **WoT Ping** | ICMP-пинг до игрового сервера World of Tanks / «Мир танков» на клавише: три строки (заголовок, надпись, пинг), цвет по порогам, свой фон | Windows | [`переход`](wot-ping/) |
| **StatusWoT** | Число игроков онлайн на серверах World of Tanks на клавише: четыре строки (заголовок, надпись, число, «игроков»), цвет по порогам игроков (30 000 / 20 000 / 10 000), свой фон. Данные — wgstatus.com | Windows | [`переход`](status-wot/) |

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

Платформа: Windows 10+ (WoT Ping измеряет пинг штатным `ping.exe`; StatusWoT
работает на встроенном в Node.js `fetch`; macOS не поддерживается).

## Сборка из исходников

Общая схема для каждого плагина (исходники — ES-модули в `src/`, сборка бандла
через rollup, `@elgato/streamdeck` упаковывается внутрь):

```powershell
cd wot-ping            # или: cd status-wot
npm install
npm run build          # src/ -> <uuid>.sdPlugin/bin/plugin.js
npm run validate       # проверка манифеста официальным валидатором
npm run pack           # dist/<uuid>.streamDeckPlugin
```

Подробности, грабли и заметки по отладке — в `README.md` соответствующего
плагина.

## Скриншоты

**WoT Ping** — клавиша с пингом в интерфейсе Stream Deck:

| Настройки | Клавиша на устройстве |
|---|---|
| ![Настройки](wot-ping/images/screenshot-2.png) | ![Клавиша](wot-ping/images/screenshot-3.jpg) |

Ещё: [скриншот 1](wot-ping/images/screenshot-1.jpg) · [скриншот 4](wot-ping/images/screenshot-4.jpg)

**StatusWoT** — онлайн серверов в интерфейсе Stream Deck:

| Настройки | Клавиши на устройстве |
|---|---|
| ![Настройки](status-wot/images/screenshot-1.png) | ![Клавиши](status-wot/images/gallery-1.png) |

Ещё: [цвета состояния](status-wot/images/gallery-2.png) · [примеры оформления](status-wot/images/gallery-3.png)

## Изображения для карточек в Elgato Marketplace

Для каждого плагина — три изображения галереи (PNG, 1920 × 960) и иконка
карточки (PNG, 288 × 288) в папке `images/`:

**WoT Ping** (`wot-ping/images/`):

| Обзор устройства | Цветовые пороги | Настройки |
|---|---|---|
| ![Обзор](wot-ping/images/gallery-1.png) | ![Пороги](wot-ping/images/gallery-2.png) | ![Настройки](wot-ping/images/gallery-3.png) |

- `gallery-1.png` — устройство с 14 серверами (также используется как thumbnail);
- `gallery-2.png` — четыре уровня порогов: 45 / 90 / 140 мс и выше;
- `gallery-3.png` — property inspector и примеры кастомных клавиш;
- `icon-288.png` — иконка карточки продукта.

**StatusWoT** (`status-wot/images/`):

| Обзор устройства | Цвета состояния | Настройки и примеры |
|---|---|---|
| ![Обзор](status-wot/images/gallery-1.png) | ![Состояния](status-wot/images/gallery-2.png) | ![Настройки](status-wot/images/gallery-3.png) |

- `gallery-1.png` — Stream Deck с 15 клавишами: RU1–RU9, EU1–EU5, ASIA (также
  используется как thumbnail);
- `gallery-2.png` — «Цвета и пороги»: зелёный > 30 000, жёлтый > 20 000,
  оранжевый > 10 000, красный < 10 000 игроков;
- `gallery-3.png` — property inspector и примеры оформления клавиш;
- `icon-288.png` — иконка карточки продукта;
- `hero.png` — шапка README.

Фон галереи и шапки StatusWoT прозрачный (PNG с альфа-каналом): заголовки
`#00B8D4`, названия, подсказки и примечания — серый `#748295`, поэтому
изображения читаются на тёмной и светлой теме.

## Структура репозитория

```
wot-ping/                            # один плагин — одна папка
├─ src/                              # исходники (ESM)
├─ com.bubuka.wotping.sdPlugin/      # готовый плагин: манифест, бандл, PI, иконки
├─ dist/                             # собранный .streamDeckPlugin
├─ images/                           # hero.jpg, скриншоты и изображения Marketplace
├─ rollup.config.mjs
└─ package.json
status-wot/                          # второй плагин — по той же схеме
├─ src/
├─ com.bubuka.statuswot.sdPlugin/
├─ dist/
├─ images/
├─ rollup.config.mjs
└─ package.json
```

## Лицензия

[MIT](LICENSE) — можно свободно использовать, изменять и распространять,
в том числе в коммерческих целях, при сохранении текста лицензии.
