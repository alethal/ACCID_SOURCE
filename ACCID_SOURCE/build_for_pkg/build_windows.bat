@echo off
REM ACCID Windows Build & Launcher Creation - ONE SCRIPT DOES IT ALL

echo Building ACCID for Windows...
cd /d "%~dp0\.."

REM Build the executable
echo Running PyInstaller...
python build_executable.py
if errorlevel 1 (
    echo ERROR: PyInstaller build failed!
    pause
    exit /b 1
)

REM Create the launcher
echo Creating Windows launcher...
(
echo @echo off
echo REM Get ACCID root directory ^(where this launcher is^)
echo set "ACCID_ROOT=%%~dp0"
echo.
echo REM CRITICAL: cd here so executable finds templates/ and static/
echo cd /d "%%ACCID_ROOT%%"
echo.
echo echo ACCID working directory: %%CD%%
echo.
echo REM Remove Zone.Identifier
echo del /f /q "executables\windows\ACCID\ACCID.exe:Zone.Identifier" 2^>nul
echo.
echo REM Launch ACCID
echo if exist "executables\windows\ACCID\ACCID.exe" ^(
echo     echo Starting ACCID...
echo     start "" "executables\windows\ACCID\ACCID.exe"
echo     timeout /t 2 /nobreak ^>nul
echo     start http://localhost:9847
echo     echo ACCID is running!
echo     pause
echo ^) else ^(
echo     echo ERROR: ACCID.exe not found!
echo     pause
echo ^)
) > "_Windows_User_START_HERE.bat"

echo.
echo Build complete!
echo Executable: executables\windows\ACCID\ACCID.exe
echo Launcher: _Windows_User_START_HERE.bat
echo.
echo To test: _Windows_User_START_HERE.bat
pause
