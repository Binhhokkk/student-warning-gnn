@echo off
chcp 65001 >nul
setlocal ENABLEDELAYEDEXPANSION

echo ==========================================================
echo  KHOI CHAY HE THONG: EduTrack AI - Academic Warning System
echo  React (5173) + ASP.NET Core (5000) + FastAPI (8000)
echo ==========================================================
echo.

:: --- Kiem tra SQL Server ---
echo [0/3] Kiem tra SQL Server SQLEXPRESS...
sc query "MSSQL$SQLEXPRESS" | findstr "RUNNING" >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo [WARN] SQL Server SQLEXPRESS chua chay. Dang khoi dong...
    net start "MSSQL$SQLEXPRESS" >nul 2>&1
    timeout /t 3 /nobreak >nul
) else (
    echo [OK] SQL Server SQLEXPRESS dang chay.
)

:: --- Kiem tra Python venv ---
if not exist "%~dp0venv\Scripts\uvicorn.exe" (
    echo.
    echo [LOI] Khong tim thay Python venv tai: %~dp0venv
    echo       Chay lenh sau de tao venv:
    echo       cd %~dp0 && python -m venv venv && venv\Scripts\pip install -r ai-service\requirements.txt
    pause
    exit /b 2
)
echo [OK] Python venv tim thay.

:: --- Kiem tra node_modules ---
if not exist "%~dp0frontend\node_modules" (
    echo [WARN] Chua cai npm packages. Dang chay npm install...
    cd /d "%~dp0frontend"
    call npm install
    cd /d "%~dp0"
)

:: --- Kiem tra port ---
netstat -ano | findstr ":8000 " | findstr "LISTENING" >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    echo [WARN] Port 8000 (AI Service) da bi chiem. Dich vu co the bi xung dot.
)
netstat -ano | findstr ":5000 " | findstr "LISTENING" >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    echo [WARN] Port 5000 (Backend API) da bi chiem. Dich vu co the bi xung dot.
)

echo.

:: --- 1. AI Service (FastAPI) ---
echo [1/3] Khoi chay AI Service (FastAPI) tai http://127.0.0.1:8000 ...
start "AI Service (FastAPI)" cmd /k "cd /d %~dp0ai-service && title AI Service FastAPI && echo AI SERVICE STARTING... && ..\venv\Scripts\uvicorn src.api:app --host 127.0.0.1 --port 8000 --reload || (echo [LOI] Khoi chay AI Service that bai! && pause)"

timeout /t 2 /nobreak >nul

:: --- 2. Backend ASP.NET Core ---
echo [2/3] Khoi chay Backend ASP.NET Core tai http://localhost:5000 ...
start "Backend ASP.NET Core" cmd /k "cd /d %~dp0backend && title Backend ASP.NET Core && echo BACKEND STARTING... && dotnet run || (echo [LOI] Khoi chay Backend that bai! && pause)"

timeout /t 1 /nobreak >nul

:: --- 3. Frontend React ---
echo [3/3] Khoi chay Frontend React tai http://localhost:5173 ...
start "Frontend React (Vite)" cmd /k "cd /d %~dp0frontend && title Frontend React && echo FRONTEND STARTING... && npm run dev || (echo [LOI] Khoi chay Frontend that bai! && pause)"

echo.
echo ==========================================================
echo  DA KHOI DONG TAT CA DICH VU!
echo ==========================================================
echo   Frontend:     http://localhost:5173
echo   Backend API:  http://localhost:5000
echo   AI Swagger:   http://127.0.0.1:8000/docs
echo   Backend Docs: http://localhost:5000/swagger
echo.
echo   Tai khoan demo:
echo     Admin:       admin / Admin@123
echo     Giang vien:  teacher1 / Teacher@123
echo     Sinh vien:   sv2026101 / Student@123
echo.
echo   Cho ~10-15 giay de tat ca dich vu san sang.
echo ==========================================================
pause
