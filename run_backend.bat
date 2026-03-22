@echo off
echo ========================================
echo PTMS Backend API - Quick Start
echo ========================================
echo.

cd /d "%~dp0"

echo [1/3] Checking Node.js...
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js is not installed
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)
echo ✅ Node.js found

echo.
echo [2/3] Checking node_modules...
if exist "node_modules" (
    echo ✅ Dependencies installed
) else (
    echo Installing dependencies...
    call npm install
)

echo.
echo [3/3] Starting Backend API...
echo.
echo Backend API will be available at: http://localhost:3000
echo Health Check: http://localhost:3000/health
echo Swagger Docs: http://localhost:3000/api
echo.
echo Press Ctrl+C to stop the service
echo.

call npm run start:dev

pause
