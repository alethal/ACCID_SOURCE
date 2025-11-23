@echo off
REM ============================================================================
REM ACCID LAUNCHER - Windows
REM ============================================================================
REM Runs ACCID directly from source (no PyInstaller needed)
REM ============================================================================

REM Change to script directory
cd /d "%~dp0"

echo ============================================================
echo  ACCID Project Generator - Launcher
echo ============================================================
echo.

REM Configuration
set PORT=9847
set DEV_MODE=true
set PYTHON_EXE=C:\Users\r-ai-\AppData\Local\Programs\Python\Python312\python.exe
set VENV_DIR=.venv

echo Configuration:
echo   - Port: %PORT%
echo   - Dev Mode: %DEV_MODE%
echo   - Working Directory: %CD%
echo.
echo ============================================================
echo.

REM Check required files
if not exist "app.py" (
    echo ERROR: app.py not found!
    echo Make sure you're running from the ACCID directory.
    pause
    exit /b 1
)

if not exist "templates\index.html" (
    echo ERROR: templates\index.html not found!
    pause
    exit /b 1
)

if not exist "static\styles.css" (
    echo ERROR: static\styles.css not found!
    pause
    exit /b 1
)

echo [OK] Required files found
echo.

REM Kill any existing ACCID process
echo Killing any running ACCID...
taskkill /F /IM python.exe /FI "WINDOWTITLE eq ACCID*" 2>nul
timeout /t 1 /nobreak >nul

REM Setup Python environment
if not exist "%VENV_DIR%" (
    echo Creating virtual environment...
    "%PYTHON_EXE%" -m venv %VENV_DIR%
    echo [OK] Virtual environment created
    echo.
)

echo Activating virtual environment...
call %VENV_DIR%\Scripts\activate.bat

echo Installing/updating requirements...
pip install --quiet --disable-pip-version-check -r requirements.txt
echo [OK] Requirements installed
echo.

REM Set environment variables for Python
set PORT=%PORT%
set DEV_MODE=%DEV_MODE%

echo ============================================================
echo.
echo Starting ACCID on http://localhost:%PORT%
echo.
echo Press Ctrl+C to stop the server
echo.
echo ============================================================
echo.

REM Start the server
title ACCID Server - Port %PORT%
python app.py

REM If we get here, server stopped
echo.
echo ACCID server stopped
pause
