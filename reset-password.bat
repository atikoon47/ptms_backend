@echo off
REM ============================================================
REM PTMS Password Reset Script
REM Fixes 401 Unauthorized login errors
REM ============================================================

echo.
echo ========================================
echo  PTMS Password Reset
echo  Resetting all user passwords to: Password123!
echo ========================================
echo.

set /p DB_USER="Enter PostgreSQL username [postgres]: " || set DB_USER=postgres
set /p DB_NAME="Enter database name [ptms_db]: " || set DB_NAME=ptms_db

echo.
echo Using database: %DB_NAME%
echo.

where psql >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: psql not found in PATH
    echo Please ensure PostgreSQL is installed
    pause
    exit /b 1
)

echo Running password reset...
psql -U %DB_USER% -d %DB_NAME% -f reset_password.sql

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ========================================
    echo  SUCCESS! Passwords reset
    echo ========================================
    echo.
    echo You can now login with:
    echo.
    echo   Username: admin         Password: Password123!
    echo   Username: dr_somchai    Password: Password123!
    echo   Username: nurse_jane    Password: Password123!
    echo   Username: patient_bob   Password: Password123!
    echo.
    echo Next steps:
    echo   1. Refresh your browser (Ctrl+Shift+R)
    echo   2. Clear console logs (click trash icon)
    echo   3. Try logging in again
    echo   4. Watch console for debug logs
    echo.
) else (
    echo.
    echo ========================================
    echo  ERROR: Failed to reset passwords
    echo ========================================
    echo.
    echo Please check:
    echo   1. PostgreSQL is running
    echo   2. Database '%DB_NAME%' exists
    echo   3. You have correct permissions
    echo.
)

pause
