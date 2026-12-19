@echo off
rem ---------------------------------------------------------------------------
rem  Сборка плагина FPS Display в dist и замена установленной копии в Stream Deck.
rem  Аналог "npm run deploy"; сам добавляет локальный node в PATH, если его нет.
rem ---------------------------------------------------------------------------
setlocal

where node >nul 2>&1
if %errorlevel% neq 0 (
  if exist "%LOCALAPPDATA%\pi-node\current\node.exe" set "PATH=%LOCALAPPDATA%\pi-node\current;%PATH%"
)

cd /d "%~dp0"
node tools\deploy.mjs
if %errorlevel% neq 0 (
  echo.
  echo ОШИБКА сборки/развёртывания.
  pause
  exit /b %errorlevel%
)
echo.
echo Готово.
exit /b 0
