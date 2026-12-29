@echo off
set PATH=%APPDATA%\nvm\v22.20.0;C:\Users\Admin\AppData\Roaming\nvm\v22.20.0;%PATH%
cd /d %~dp0
if not exist server\node_modules npm run setup
start "GreenImpact API" cmd /k "cd /d %~dp0server && node src\index.js"
start "GreenImpact UI" cmd /k "cd /d %~dp0client && npm run dev"
timeout /t 3 >nul
start http://127.0.0.1:5173
