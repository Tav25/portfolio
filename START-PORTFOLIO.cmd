@echo off
cd /d "%~dp0"
where node >nul 2>nul || (
  echo Node.js 24 or later is required. Install it first from nodejs.org.
  pause
  exit /b 1
)
echo Starting local portfolio on http://127.0.0.1:8090/
node --env-file-if-exists=.env server.mjs
if errorlevel 1 pause
