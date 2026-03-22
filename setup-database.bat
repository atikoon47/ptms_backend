@echo off
REM ============================================================
REM PTMS Database Setup Script
REM Runs seed_users.sql to create default login accounts
REM ============================================================

echo.
echo ========================================
echo  PTMS Database Setup
echo  Creating default user accounts...
echo ========================================
echo.

REM Get database credentials from user
set /p DB_USER="Enter PostgreSQL username [postgres]: " || set DB_USER=postgres
set /p DB_NAME="Enter database name [ptms_db]: " || set DB_NAME=ptms_db

echo.
echo Using database: %DB_NAME%
echo.

REM Check if psql is available
where psql >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: psql not found in PATH
    echo Please ensure PostgreSQL is installed and added to PATH
    pause
    exit /b 1
)

REM Run seed script
echo Running seed_users.sql...
psql -U %DB_USER% -d %DB_NAME% -f seed_users.sql

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ========================================
    echo  SUCCESS! Default accounts created
    echo ========================================
    echo.
    echo You can now login with:
    echo.
    echo   Username: admin
    echo   Password: Password123!
    echo.
    echo   Username: dr_somchai
    echo   Password: Password123!
    echo.
    echo   Username: patient_bob
    echo   Password: Password123!
    echo.
    echo ========================================
) else (
    echo.
    echo ========================================
    echo  ERROR: Failed to create accounts
    echo ========================================
    echo.
    echo Please check:
    echo   1. PostgreSQL is running
    echo   2. Database '%DB_NAME%' exists
    echo   3. You have correct permissions
    echo.
)

pause
