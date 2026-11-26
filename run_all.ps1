# ============================================================
# EduTrack AI — Khởi chạy toàn bộ hệ thống
# React Frontend (5173) + ASP.NET Core (5000) + FastAPI (8000)
# ============================================================

param(
    [switch]$SkipPortCheck,
    [switch]$NoBrowser
)

$ErrorActionPreference = "Stop"

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host " KHOI CHAY HE THONG: EduTrack AI — Academic Warning System" -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host ""

# --- Helper: Kiểm tra port đã bị chiếm chưa ---
function Test-PortInUse {
    param([int]$Port)
    $conn = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
    return ($conn -ne $null)
}

# --- Kiểm tra điều kiện tiên quyết ---
if (-not $SkipPortCheck) {
    $portsToCheck = @(
        @{Port=8000; Name="AI Service (FastAPI)"},
        @{Port=5000; Name="Backend API (ASP.NET Core)"},
        @{Port=5173; Name="Frontend (React/Vite)"}
    )
    $conflict = $false
    foreach ($item in $portsToCheck) {
        if (Test-PortInUse -Port $item.Port) {
            Write-Host "⚠️  CẢNH BÁO: Port $($item.Port) ($($item.Name)) đã bị chiếm!" -ForegroundColor Yellow
            Write-Host "    Dùng -SkipPortCheck để bỏ qua kiểm tra." -ForegroundColor DarkGray
            $conflict = $true
        }
    }
    if ($conflict) {
        $ans = Read-Host "Tiếp tục khởi chạy? (y/N)"
        if ($ans -ne "y" -and $ans -ne "Y") {
            Write-Host "Đã hủy." -ForegroundColor Red
            exit 1
        }
    }
}

# --- Kiểm tra SQL Server ---
Write-Host "[0/3] Kiểm tra SQL Server..." -ForegroundColor DarkGray
$sqlSvc = Get-Service -Name "MSSQL`$SQLEXPRESS" -ErrorAction SilentlyContinue
if ($sqlSvc -and $sqlSvc.Status -ne "Running") {
    Write-Host "⚠️  SQL Server (SQLEXPRESS) chưa chạy — đang khởi động..." -ForegroundColor Yellow
    Start-Service "MSSQL`$SQLEXPRESS" -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 3
} elseif (-not $sqlSvc) {
    Write-Host "⚠️  Không phát hiện SQLEXPRESS. Đảm bảo SQL Server đang chạy trước khi dùng Backend." -ForegroundColor Yellow
} else {
    Write-Host "✓ SQL Server SQLEXPRESS đang chạy." -ForegroundColor Green
}

# --- Kiểm tra Python venv ---
$venvPython = "$PSScriptRoot\venv\Scripts\python.exe"
$venvUvicorn = "$PSScriptRoot\venv\Scripts\uvicorn.exe"
if (-not (Test-Path $venvPython)) {
    Write-Host "" 
    Write-Host "❌ Không tìm thấy Python venv tại: $PSScriptRoot\venv" -ForegroundColor Red
    Write-Host "   Chạy lệnh sau để tạo venv:" -ForegroundColor Yellow
    Write-Host "   cd $PSScriptRoot && python -m venv venv && venv\Scripts\pip install -r ai-service\requirements.txt" -ForegroundColor White
    exit 2
}
Write-Host "✓ Python venv tìm thấy." -ForegroundColor Green

# --- Kiểm tra node_modules ---
if (-not (Test-Path "$PSScriptRoot\frontend\node_modules")) {
    Write-Host "⚠️  Chưa cài npm packages. Đang chạy npm install..." -ForegroundColor Yellow
    Push-Location "$PSScriptRoot\frontend"
    npm install
    Pop-Location
}

Write-Host ""

# --- 1. Khởi chạy AI Service ---
Write-Host "[1/3] Khởi chạy AI Service (FastAPI) tại http://127.0.0.1:8000 ..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "Set-Location '$PSScriptRoot\ai-service'; Write-Host 'AI SERVICE STARTING...' -ForegroundColor Cyan; ..\venv\Scripts\uvicorn src.api:app --host 127.0.0.1 --port 8000 --reload"
)
Start-Sleep -Seconds 2

# --- 2. Khởi chạy Backend ASP.NET Core ---
Write-Host "[2/3] Khởi chạy Backend ASP.NET Core tại http://localhost:5000 ..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "Set-Location '$PSScriptRoot\backend'; Write-Host 'BACKEND STARTING...' -ForegroundColor Cyan; dotnet run"
)
Start-Sleep -Seconds 1

# --- 3. Khởi chạy Frontend React ---
Write-Host "[3/3] Khởi chạy Frontend React tại http://localhost:5173 ..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "Set-Location '$PSScriptRoot\frontend'; Write-Host 'FRONTEND STARTING...' -ForegroundColor Cyan; npm run dev"
)

Write-Host ""
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host " ✅ ĐÃ KHỞI ĐỘNG TẤT CẢ DỊCH VỤ!" -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  🌐 Frontend:      http://localhost:5173" -ForegroundColor White
Write-Host "  ⚙️  Backend API:   http://localhost:5000" -ForegroundColor White
Write-Host "  🤖 AI Service:    http://127.0.0.1:8000/docs" -ForegroundColor White
Write-Host "  📑 Backend Docs:  http://localhost:5000/swagger" -ForegroundColor White
Write-Host ""
Write-Host "  📋 Tài khoản demo:" -ForegroundColor DarkGray
Write-Host "     Admin:   admin / Admin@123" -ForegroundColor DarkGray
Write-Host "     Giảng viên: teacher1 / Teacher@123" -ForegroundColor DarkGray
Write-Host "     Sinh viên: sv2026101 / Student@123" -ForegroundColor DarkGray
Write-Host ""
Write-Host "  ⚠️  Chờ ~10-15 giây để tất cả dịch vụ sẵn sàng." -ForegroundColor Yellow
Write-Host "==========================================================" -ForegroundColor Cyan
