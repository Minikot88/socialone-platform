@echo off
setlocal
cd /d "%~dp0" || exit /b 1
powershell.exe -NoProfile -File "%~dp0start-local.ps1" %*
set "exitCode=%errorlevel%"
if not "%exitCode%"=="0" if "%~1"=="" pause
exit /b %exitCode%

