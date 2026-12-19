@echo off
rem ---------------------------------------------------------------------------
rem  Установка агента PresentMon для плагина FPS Display.
rem  Запускать от имени администратора (скрипт сам запросит повышение прав).
rem
rem  Что делает:
rem    1. Копирует PresentMon и агент в %LOCALAPPDATA%\FPSMonitor
rem    2. Создаёт задачу планировщика "FPSMonitor PresentMon Agent",
rem       которая запускает агент при входе в систему с максимальными правами
rem       (PresentMon требует прав администратора для ETW).
rem    3. Запускает задачу сразу.
rem ---------------------------------------------------------------------------
setlocal

rem --- самоповышение прав через PowerShell ---
net session >nul 2>&1
if %errorlevel% neq 0 (
    echo Требуются права администратора, запрашиваю...
    powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
    exit /b
)

set "SRC=%~dp0..\bin\presentmon"
set "DST=%LOCALAPPDATA%\FPSMonitor"

if not exist "%SRC%\PresentMon-x64.exe" (
    echo ОШИБКА: не найден "%SRC%\PresentMon-x64.exe"
    pause
    exit /b 1
)

if not exist "%DST%" mkdir "%DST%"
copy /y "%SRC%\PresentMon-x64.exe" "%DST%\PresentMon-x64.exe" >nul
copy /y "%SRC%\PresentMonAgent.exe" "%DST%\PresentMonAgent.exe" >nul

set "TR=\"%DST%\PresentMonAgent.exe\" --presentmon \"%DST%\PresentMon-x64.exe\" --out \"%DST%\fps.json\" --log \"%DST%\agent.log\""

schtasks /Create /TN "FPSMonitor PresentMon Agent" /TR "%TR%" /SC ONLOGON /RL HIGHEST /F
if %errorlevel% neq 0 (
    echo ОШИБКА: не удалось создать задачу планировщика.
    pause
    exit /b 1
)

schtasks /Run /TN "FPSMonitor PresentMon Agent"

echo.
echo Готово. Агент установлен и запущен.
echo Данные: %DST%\fps.json
echo Лог:    %DST%\agent.log
echo.
pause
