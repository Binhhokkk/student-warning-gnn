# Khoi chay he thong AI Canh bao hoc vu
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "KHOI CHAY HE THONG: React + ASP.NET Core + SQL Server + FastAPI" -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Cyan

# 1. AI Service
Write-Host "Khoi chay AI Service tai http://127.0.0.1:8000..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$PSScriptRoot\ai-service'; ..\venv\Scripts\uvicorn src.api:app --host 127.0.0.1 --port 8000 --reload"

# 2. Backend ASP.NET Core
Write-Host "Khoi chay Backend ASP.NET Core tai http://localhost:5000..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$PSScriptRoot\backend'; dotnet run"

# 3. Frontend React
Write-Host "Khoi chay Frontend React tai http://localhost:5173..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$PSScriptRoot\frontend'; npm run dev"

Write-Host "Da khoi dong tat ca dich vu!" -ForegroundColor Green
