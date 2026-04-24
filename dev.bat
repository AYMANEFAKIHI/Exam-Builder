@echo off
echo ========================================
echo   Starting Exam Builder
echo ========================================
echo.
echo Starting Backend (port 5000)...
start "BACKEND" cmd /k "cd /d "%~dp0server" && npm run dev"
timeout /t 3 /nobreak >nul
echo Starting Frontend (port 5173)...
start "FRONTEND" cmd /k "cd /d "%~dp0client" && npm run dev"
echo.
echo Open: http://localhost:5173
pause
