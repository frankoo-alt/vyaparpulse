@echo off
echo Starting VyaparPulse Backend (FastAPI on port 8000)...
start "VyaparPulse Backend" cmd /k "cd /d %~dp0backend && .venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload"
echo Starting VyaparPulse Frontend (Vite on port 5173)...
start "VyaparPulse Frontend" cmd /k "cd /d %~dp0frontend && npm run dev"
echo.
echo Open http://localhost:5173 in your browser.
