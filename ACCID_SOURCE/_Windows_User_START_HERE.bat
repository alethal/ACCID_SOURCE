@echo off
REM Get ACCID root directory (where this launcher is)
set "ACCID_ROOT=%~dp0"

REM CRITICAL: cd here so executable finds templates/ and static/
cd /d "%ACCID_ROOT%"

echo ACCID working directory: %CD%

REM Remove Zone.Identifier
del /f /q "executables\windows\ACCID\ACCID.exe:Zone.Identifier" 2>nul

REM Launch ACCID
if exist "executables\windows\ACCID\ACCID.exe" (
    echo Starting ACCID...
    start "" "executables\windows\ACCID\ACCID.exe"
    timeout /t 2 /nobreak >nul
    start http://localhost:9847
    echo ACCID is running!
    pause
) else (
    echo ERROR: ACCID.exe not found!
    pause
)
