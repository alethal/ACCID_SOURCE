@echo off
REM ACCID Windows Executable Builder
REM Run this on a Windows machine to create the Windows executable

REM Change to parent directory (ACCID_SINGLE root)
cd /d "%~dp0\.."

echo ========================================
echo   ACCID Windows Executable Builder
echo ========================================
echo.

REM Check if Python is available
python --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Python not found! Please install Python 3.12+
    pause
    exit /b 1
)

REM Check if venv exists
if not exist ".venv\" (
    echo Creating virtual environment...
    python -m venv .venv
)

REM Activate venv
echo Activating virtual environment...
call .venv\Scripts\activate.bat

REM Install/upgrade requirements
echo Installing requirements...
python -m pip install --upgrade pip wheel setuptools
python -m pip install -r requirements.txt

REM Run PyInstaller build
echo.
echo Building Windows executable with PyInstaller...
python build_executable.py

if errorlevel 1 (
    echo.
    echo ERROR: Build failed!
    pause
    exit /b 1
)

REM Copy to executables/windows
echo.
echo Copying executable to executables\windows...
if not exist "executables\windows\" mkdir executables\windows

REM PyInstaller creates dist\ACCID on Windows
if exist "dist\ACCID\" (
    xcopy /E /I /Y dist\ACCID executables\windows\ACCID
    echo.
    echo ========================================
    echo   Build Complete!
    echo ========================================
    echo.
    echo Windows executable created at:
    echo   executables\windows\ACCID\
    echo.
    echo To run ACCID:
    echo   cd executables\windows\ACCID
    echo   ACCID.exe
) else (
    echo ERROR: dist\ACCID not found!
    pause
    exit /b 1
)

echo.
pause
