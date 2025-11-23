@echo off
REM ACCID Windows Build for Distribution
REM Location: ACCID_SOURCE/build_for_windows.bat
REM
REM This uses ACCID.spec which bundles templates/static INTO the executable
REM Creates a self-contained .exe

echo Building ACCID for Windows Distribution
echo ==========================================

REM Clean old builds
echo Cleaning old builds...
if exist "dist\" rmdir /s /q dist
if exist "build\" rmdir /s /q build

REM Remove old venv if exists
if exist ".venv\" (
    rmdir /s /q .venv
    echo Removing old venv
)

REM remove .DS_store mac junk
del /s /q /a .DS_Store 2>nul
del /s /q /a ._* 2>nul

REM Create new venv
"C:\Users\r-ai-\AppData\Local\Programs\Python\Python312\python.exe" -m venv .venv
call .venv\Scripts\activate.bat

REM Install dependencies
pip install -r requirements.txt

REM Build with PyInstaller using ACCID.spec
echo Running PyInstaller with ACCID.spec...
echo    (This bundles templates/ and static/ into the executable)
pyinstaller ACCID.spec --clean --noconfirm

REM Verify build
if not exist "dist\ACCID.exe" (
    echo Build failed - executable not found!
    pause
    exit /b 1
)

echo.
echo ========================================
echo BUILD COMPLETE!
echo ========================================
echo.
echo Self-contained executable: dist\ACCID.exe
echo.
echo TO TEST:
echo    dist\ACCID.exe
echo.
echo TO DISTRIBUTE:
echo    1. Test locally first
echo    2. Create ZIP: Compress dist\ACCID.exe
echo    3. Optional: Use Inno Setup or similar for installer
echo.
pause
