@echo off
rem Build LanInOut plugin into dist and deploy it to the local Stream Deck.
setlocal

where node >nul 2>&1
if %errorlevel% neq 0 (
  if exist "%LOCALAPPDATA%\pi-node\current\node.exe" set "PATH=%LOCALAPPDATA%\pi-node\current;%PATH%"
)

cd /d "%~dp0"
node tools\deploy.mjs
if %errorlevel% neq 0 (
  echo.
  echo Build or deploy failed.
  exit /b %errorlevel%
)
echo.
echo Done.
exit /b 0
