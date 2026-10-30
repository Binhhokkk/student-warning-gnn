@echo off
chcp 65001 > nul
echo ==========================================================
echo KHOI CHAY HE THONG AI CANH BAO HOC VU
echo React Frontend (5173) + ASP.NET Core API (5000) + SQL Server + FastAPI (8000)
echo ==========================================================

echo [1/3] Khoi chay AI Service (FastAPI) tai http://127.0.0.1:8000 ...
start "AI Service (FastAPI)" cmd /k "cd /d %~dp0ai-service && ..\venv\Scripts\uvicorn src.api:app --host 127.0.0.1 --port 8000 --reload"

echo [2/3] Khoi chay Backend ASP.NET Core tai http://localhost:5000 ...
start "Backend ASP.NET Core API" cmd /k "cd /d %~dp0backend && dotnet run"

echo [3/3] Khoi chay Frontend React tai http://localhost:5173 ...
start "Frontend React" cmd /k "cd /d %~dp0frontend && npm run dev"

echo ==========================================================
echo DA KHOI CHAY TAT CA DICH VU!
echo Frontend: http://localhost:5173
echo Backend API: http://localhost:5000
echo AI Swagger: http://127.0.0.1:8000/docs
echo ==========================================================
pause
