@echo off
echo ========================================
echo PTMS System Health Check
echo ========================================
echo.

echo [1/4] Checking PostgreSQL...
pg_isready -h localhost -p 5432 >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ PostgreSQL is NOT running
    echo    Please start PostgreSQL service
) else (
    echo ✅ PostgreSQL is running
)
echo.

echo [2/4] Checking AI Service (Port 8000)...
curl -s http://localhost:8000/ >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ AI Service is NOT running
    echo    Please run: run_ai_service.bat
) else (
    echo ✅ AI Service is running
    echo    Response: 
    curl -s http://localhost:8000/
)
echo.

echo [3/4] Checking Backend API (Port 3000)...
curl -s http://localhost:3000/health >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Backend API is NOT running
    echo    Please run: run_backend.bat
) else (
    echo ✅ Backend API is running
    echo    Health Status:
    curl -s http://localhost:3000/health
)
echo.

echo [4/4] Checking Frontend (Port 5173)...
curl -s http://localhost:5173/ >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Frontend is NOT running
    echo    Please run: run_frontend.bat
) else (
    echo ✅ Frontend is running
)
echo.

echo ========================================
echo Health Check Complete
echo ========================================
echo.
pause
