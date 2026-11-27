@echo off
chcp 65001 >nul
echo ========================================================
echo  KHOI CHAY CLOUDFLARE TUNNEL - ACADEMIC SENTINEL
echo ========================================================
echo.
echo Dang mo duong ham HTTPS cong khai cho Backend API (Port 5000)...
echo.
"C:\Program Files (x86)\cloudflared\cloudflared.exe" tunnel --url http://localhost:5000
pause
