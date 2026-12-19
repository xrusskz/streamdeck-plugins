# Сторонние компоненты

## PresentMon (Intel)

- Проект: https://github.com/GameTechDev/PresentMon
- Версия: 2.6.1 (консольная сборка `PresentMon-2.6.1-x64.exe`)
- Лицензия: MIT
- Назначение: получение времени между кадрами (Present) через ETW
- Расположение: `bin/presentmon/PresentMon-x64.exe`

SHA-256 загруженного файла совпадает с официальным ассетом релиза:
`809C339627136CB618B1C702A330045614D90BED42A9A4C74F0D817D8142845A`

## PresentMonAgent (этот проект)

- Исходник: `tools/PresentMonAgent.cs`
- Сборка: `csc /target:winexe /optimize+ /platform:anycpu /out:PresentMonAgent.exe PresentMonAgent.cs`
- Лицензия: MIT (как и плагин)
- Назначение: мост между PresentMon (требует прав администратора) и плагином,
  который работает без прав. Агент запускается задачей планировщика и пишет
  `%LOCALAPPDATA%\FPSMonitor\fps.json`.

MIT-лицензия PresentMon разрешает распространение в составе других продуктов
при сохранении уведомления об авторских правах.
