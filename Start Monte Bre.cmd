@echo off
setlocal
title Monte Bre - Italian in English
pushd "%~dp0" || exit /b 1

set "MONTE_BRE_NODE=node.exe"
where.exe node.exe >nul 2>&1
if errorlevel 1 (
    if not exist "%ProgramFiles%\nodejs\node.exe" (
        echo Node.js was not found. Install it from https://nodejs.org and try again.
        pause
        popd
        exit /b 1
    )
    set "MONTE_BRE_NODE=%ProgramFiles%\nodejs\node.exe"
)

set "PORT=4174"
"%MONTE_BRE_NODE%" server.mjs --open
set "MONTE_BRE_RESULT=%ERRORLEVEL%"
if not "%MONTE_BRE_RESULT%"=="0" pause
popd
exit /b %MONTE_BRE_RESULT%
