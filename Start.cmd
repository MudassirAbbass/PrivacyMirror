@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js 24 first & pause & exit /b 1)
set "PORT=4317"
start "" /b powershell.exe -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Seconds 2; Start-Process http://127.0.0.1:4317"
node server.mjs
pause
