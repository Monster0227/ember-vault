@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0" || exit /b 1
where.exe node.exe >nul 2>&1 || goto :missing
node.exe -e "process.exit(Number(process.versions.node.split('.')[0]) >= 18 ? 0 : 1)" || goto :missing
set "PORT=8844"
set "EMBER_IDLE_MINUTES=0"
node.exe tools\serve-local.cjs --open
if not errorlevel 1 exit /b 0
pause
exit /b 1
:missing
rem Keep UTF-8 text after the last jump. Older cmd can skip the next bytes.
echo 本地服务需要 Node.js 18 或更高版本。也可直接打开 dist\index.html 离线游玩。 & pause & exit /b 1
