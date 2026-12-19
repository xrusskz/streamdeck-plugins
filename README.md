# Stream Deck plugins


| WoT Ping |
|---|
| ![WoT Ping](wot-ping/images/hero.jpg) |

| Что делает | Платформа | Папка |
|---|---|---|
| ICMP-пинг до игрового сервера World of Tanks / «Мир танков» на клавише: три строки (заголовок, надпись, пинг), цвет по порогам, свой фон | Windows | [`переход`](wot-ping/) |



| StatusWoT |
|---|
| ![StatusWoT](status-wot/images/image.png) |

| Что делает | Платформа | Папка |
|---|---|---|
| Число игроков онлайн на серверах World of Tanks на клавише: четыре строки (заголовок, надпись, число, «игроков»), цвет по порогам игроков (30 000 / 20 000 / 10 000), свой фон. Данные — wgstatus.com | Windows | [`переход`](status-wot/) |


## Требования

Все плагины в этом репозитории собраны на **Stream Deck SDK 3**:

- **Stream Deck 7.1 или выше**;
- **Node.js 24 или выше** — отдельно ставить не нужно, используется встроенный
  в Stream Deck Node.js.

Платформа: Windows 10+ (WoT Ping измеряет пинг штатным `ping.exe`; StatusWoT
работает на встроенном в Node.js `fetch`; macOS не поддерживается).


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
