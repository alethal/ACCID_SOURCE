@echo off
REM ============================================================================
REM ACCID Windows Launcher Creator
REM Creates the user-friendly launcher that users double-click to start ACCID
REM ============================================================================

REM Change to ACCID_SINGLE root (two levels up from platform_builds/user_launchers/)
cd /d "%~dp0\..\.."

set LAUNCHER_NAME=_Windows_User_START_HERE.bat

echo ========================================
echo   Creating Windows Launcher
echo ========================================
echo.
echo Creating: %LAUNCHER_NAME%
echo.

REM Create the launcher script
(
echo @echo off
echo REM ============================================================================
echo REM ACCID Windows Launcher
echo REM Double-click this file to start ACCID
echo REM ============================================================================
echo.
echo setlocal enabledelayedexpansion
echo cd /d "%%~dp0"
echo.
echo echo ========================================
echo echo   ACCID Project Generator
echo echo ========================================
echo echo.
echo.
echo REM ============================================================================
echo REM PORT CHECK: Check if already running BEFORE starting
echo REM ============================================================================
echo echo Checking if ACCID is already running...
echo.
echo REM Use PowerShell to check if port 9847 is in use
echo powershell -Command "$listener = [System.Net.Sockets.TcpListener]9847; try { $listener.Start(^); $listener.Stop(^); exit 1 } catch { exit 0 }" ^> nul 2^>^&1
echo if %%ERRORLEVEL%% == 0 ^(
echo     echo.
echo     echo ACCID is already running!
echo     echo Opening browser...
echo     echo.
echo     start http://localhost:9847
echo     timeout /t 2 /nobreak ^> nul
echo     exit /b 0
echo ^)
echo.
echo echo Port 9847 is available.
echo echo.
echo.
echo REM ============================================================================
echo REM Check if executable exists
echo REM ============================================================================
echo if not exist "executables\windows\ACCID\ACCID.exe" ^(
echo     echo.
echo     echo ERROR: Executable not found!
echo     echo Expected: executables\windows\ACCID\ACCID.exe
echo     echo.
echo     echo Please build the Windows executable first:
echo     echo   cd platform_builds
echo     echo   build_windows_executable.bat
echo     echo.
echo     pause
echo     exit /b 1
echo ^)
echo.
echo REM ============================================================================
echo REM SECURITY: Remove Zone.Identifier ^(download restriction^)
echo REM ============================================================================
echo if exist "executables\windows\ACCID\ACCID.exe:Zone.Identifier" ^(
echo     echo Removing download restrictions...
echo     del /f /q "executables\windows\ACCID\ACCID.exe:Zone.Identifier" 2^>nul
echo ^)
echo.
echo REM Also remove from other files if present
echo for /r executables\windows\ACCID %%%%f in ^(*^) do ^(
echo     if exist "%%%%f:Zone.Identifier" del /f /q "%%%%f:Zone.Identifier" 2^>nul
echo ^)
echo.
echo REM ============================================================================
echo REM Start ACCID executable
echo REM ============================================================================
echo echo.
echo echo Starting ACCID server...
echo echo Your browser should open automatically.
echo echo.
echo.
echo start "" "executables\windows\ACCID\ACCID.exe"
echo.
echo REM Wait a moment for server to start
echo timeout /t 2 /nobreak ^> nul
echo.
echo REM Open browser
echo start http://localhost:9847
echo.
echo echo.
echo echo ========================================
echo echo   ACCID is running!
echo echo ========================================
echo echo.
echo echo URL: http://localhost:9847
echo echo.
echo echo Press any key to close this launcher window.
echo echo ^(ACCID will continue running in the background^)
echo echo.
echo pause ^> nul
) > "%LAUNCHER_NAME%"

echo.
echo ========================================
echo   Launcher Created!
echo ========================================
echo.
echo Created: %LAUNCHER_NAME%
echo.
echo Features:
echo   - Port checking (prevents duplicate instances)
echo   - Zone.Identifier removal (no download warnings)
echo   - Automatic browser opening
echo.
echo Users can double-click this file to start ACCID on Windows
echo.
pause
