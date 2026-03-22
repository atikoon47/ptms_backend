@echo off
echo ========================================
echo PTMS AI Service - Quick Start
echo ========================================
echo.

cd /d "%~dp0ai_service"

echo [1/3] Checking virtual environment...
if exist "venv\Scripts\activate.bat" (
    echo ✅ Virtual environment found
) else (
    echo ❌ Virtual environment not found
    echo Creating virtual environment...
    python -m venv venv
    echo Installing dependencies...
    call venv\Scripts\activate.bat
    pip install --upgrade pip
    pip install -r requirements.txt
)

echo.
echo [2/3] Checking model file...
if exist "models\pose_landmarker_lite.task" (
    echo ✅ Model file found
) else (
    echo ❌ Model file not found
    echo Downloading model... Please wait...
    mkdir models 2>nul
    curl -L -o "models\pose_landmarker_lite.task" "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task"
)

echo.
echo [3/3] Starting AI Service...
echo.
echo AI Service will be available at: http://localhost:8000
echo API Documentation: http://localhost:8000/docs
echo.
echo Press Ctrl+C to stop the service
echo.

call venv\Scripts\activate.bat
python main.py

pause
