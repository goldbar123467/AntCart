@echo off
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
 echo Node.js is required. Use the current LTS from nodejs.org.
 pause
 exit /b 1
)
node launch.mjs
if errorlevel 1 pause
