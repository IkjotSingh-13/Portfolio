@echo off
cd /d "%~dp0"
echo Starting Ikjot Singh WebGL Portfolio...
start "" "http://localhost:5173"
npm run dev -- --port 5173
pause
