@echo off
cd /d "%~dp0"
node "%~dp0scripts\git-push.mjs" %*
echo.
pause
