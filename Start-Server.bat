@echo off
setlocal
cd /d "%~dp0"
title Journal - Local Server
if not exist "index.html" (
    echo ERROR: Put this file inside the Journal website folder.
    pause
    exit /b 1
)
where py >nul 2>&1
if not errorlevel 1 (
    py -3 --version >nul 2>&1
    if not errorlevel 1 goto use_py
)
python --version >nul 2>&1
if not errorlevel 1 goto use_python
echo ERROR: Python 3 is not installed or not available in PATH.
pause
exit /b 1
:use_py
set "PY=py -3"
goto run
:use_python
set "PY=python"
:run
 echo Website: http://127.0.0.1:8000
 echo Keep this window open. Press Ctrl+C to stop the server.
start "" /b powershell -NoProfile -Command "Start-Sleep -Seconds 1; Start-Process 'http://127.0.0.1:8000'"
%PY% -m http.server 8000 --bind 127.0.0.1
pause
