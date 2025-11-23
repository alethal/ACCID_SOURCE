### Checklist

✅ **Folder structure** - Flat, simple, renamed to `ACCID/`  
✅ **Build script** - `build_executable.py` for all 3 platforms  
✅ **Platform differences** - Colon vs semicolon, chmod on Unix  
✅ **Simple launchers** - `ACCID.app`, `ACCID.bat`, `ACCID.sh`  
✅ **Detailed launchers** - `setup_and_run.sh` and `setup_and_run.bat`  
✅ **macOS .app bundle** - Minimal, signable, outside files  
✅ **Python code changes** - Path handling for PyInstaller  
✅ **Signing** - Developer ID for macOS  
✅ **Distribution** - Zip the whole folder  





# ACCID Complete Production Setup Guide

## Final Folder Structure (Flat, Simple)

```
ACCID/                                    # Renamed from ACCID_SINGLE
├── app.py                                # Your main Python application
├── requirements.txt                      # Python dependencies (for dev only)
│
├── build_executable.py                   # BUILD SCRIPT (run on each platform)
├── create_mac_app.sh                     # Mac: Create .app bundle
│
├── ACCID.app/                            # Mac: What users double-click
│   └── Contents/
│       ├── MacOS/ACCID                   # Minimal launcher (shell script)
│       └── Info.plist                    # Bundle metadata
│
├── ACCID.bat                             # Windows: What users double-click
├── ACCID.sh                              # Linux: What users double-click
│
├── setup_and_run.sh                      # Detailed launcher (Mac/Linux)
├── setup_and_run.bat                     # Detailed launcher (Windows)
│
├── .env                                  # Config (optional)
├── templates/                            # Shared resources
├── static/                               # Shared resources
├── data/                                 # Runtime data (created by app)
│
├── executables/                          # PyInstaller outputs
│   ├── mac/
│   │   └── ACCID/                        # --onedir folder
│   │       ├── ACCID                     # macOS executable
│   │       └── _internal/                # Mac dependencies
│   ├── windows/
│   │   └── ACCID/                        # --onedir folder
│   │       ├── ACCID.exe                 # Windows executable
│   │       └── _internal/                # Windows dependencies
│   └── linux/
│       └── ACCID/                        # --onedir folder
│           ├── ACCID                     # Linux executable
│           └── _internal/                # Linux dependencies
│
└── build/                                # PyInstaller build files (gitignore)
```

***

## Step 1: Build Script (All Platforms)

### `build_executable.py` - Run on Mac, Windows, and Linux

```python
#!/usr/bin/env python3
"""
ACCID PyInstaller Build Script
Run this on each platform to create platform-specific executables
Usage: python build_executable.py
"""

import sys
import subprocess
import platform
from pathlib import Path

def say(msg):
    print(f"\n{'='*70}")
    print(msg)
    print('='*70)

def check_requirements():
    """Check if PyInstaller is installed and app.py exists."""
    try:
        import PyInstaller
        print(f"✓ PyInstaller {PyInstaller.__version__}")
    except ImportError:
        print("❌ PyInstaller not installed")
        print("\nInstall: pip install pyinstaller")
        sys.exit(1)
    
    if not Path("app.py").exists():
        print("❌ app.py not found")
        print("   Run this from ACCID/ folder")
        sys.exit(1)
    
    print("✓ app.py found")

def get_platform_info():
    """Detect platform and set paths."""
    system = platform.system().lower()
    
    if system == "darwin":
        return "mac", "ACCID", ""
    elif system == "windows":
        return "windows", "ACCID", ".exe"
    elif system == "linux":
        return "linux", "ACCID", ""
    else:
        print(f"❌ Unsupported: {system}")
        sys.exit(1)

def build_executable():
    """Build with PyInstaller."""
    
    say("ACCID Build Script")
    check_requirements()
    platform_name, exe_name, exe_ext = get_platform_info()
    
    dist_path = Path(f"./executables/{platform_name}")
    work_path = Path(f"./build/{platform_name}")
    spec_path = Path("./build")
    
    print(f"\n📦 Building for: {platform_name}")
    print(f"   Output: {dist_path}/{exe_name}/")
    
    # PyInstaller command
    cmd = [
        "pyinstaller",
        "--onedir",                      # Folder with dependencies (CRITICAL!)
        f"--name={exe_name}",            # Name of executable
        f"--distpath={dist_path}",       # Output to executables/{platform}
        f"--workpath={work_path}",       # Build cache
        f"--specpath={spec_path}",       # .spec file location
        "--clean",                        # Clean cache
        "--noconfirm",                    # Overwrite without asking
        
        # ============================================================
        # PLATFORM-SPECIFIC DIFFERENCES
        # ============================================================
        
        # Data files (UNCOMMENT if you need to bundle files)
        # Mac/Linux syntax:  --add-data=SOURCE:DEST
        # Windows syntax:    --add-data=SOURCE;DEST
        # Example:
        # "--add-data=templates:templates",
        # "--add-data=static:static",
        
        # Hidden imports (add if you use dynamic imports)
        # "--hidden-import=module_name",
        
        # Console vs windowed
        "--console",                      # Keep terminal (change to --windowed for GUI)
        
        "app.py"                         # Main script
    ]
    
    # Windows uses semicolon instead of colon
    if platform_name == "windows":
        cmd = [arg.replace(':', ';') if '--add-data=' in arg else arg for arg in cmd]
    
    say("Running PyInstaller")
    print(f"Command: {' '.join(cmd)}\n")
    
    try:
        subprocess.run(cmd, check=True)
    except subprocess.CalledProcessError:
        print("\n❌ Build failed!")
        sys.exit(1)
    
    # Verify output
    exe_path = dist_path / exe_name / f"{exe_name}{exe_ext}"
    if exe_path.exists():
        say("✅ Build Successful!")
        print(f"\nExecutable: {exe_path}")
        print(f"\nStructure:")
        print(f"  {dist_path}/{exe_name}/")
        print(f"  ├── {exe_name}{exe_ext}")
        print(f"  └── _internal/")
        
        # Make executable on Unix
        if platform_name in ["mac", "linux"]:
            import os
            os.chmod(exe_path, 0o755)
            print(f"\n✓ chmod +x applied")
        
        print(f"\nNext: Test with your launcher script")
    else:
        print(f"❌ Expected: {exe_path}")
        sys.exit(1)

if __name__ == "__main__":
    try:
        build_executable()
    except KeyboardInterrupt:
        print("\n\n⚠️  Cancelled")
        sys.exit(1)
```

**Key Differences by Platform:**
- **Mac/Linux:** `--add-data=source:dest` (colon)
- **Windows:** `--add-data=source;dest` (semicolon)
- **All:** Use `--onedir` (NOT `--onefile`)
- **All:** Outputs to separate folders: `executables/mac/`, `executables/windows/`, `executables/linux/`

***

## Step 2: Simple Launchers (What Users Click)

### macOS: `ACCID.app/Contents/MacOS/ACCID`

```bash
#!/bin/bash
set -euo pipefail

# This script is at: ACCID.app/Contents/MacOS/ACCID
# Go up to ACCID/ folder (3 levels up)
cd "$(dirname "$0")/../../.."

# Remove quarantine
xattr -dr com.apple.quarantine . 2>/dev/null || true

# Make detailed launcher executable
chmod +x setup_and_run.sh

# Run it
exec ./setup_and_run.sh
```

### Windows: `ACCID.bat`

```batch
@echo off
cd /d "%~dp0"
call setup_and_run.bat
```

### Linux: `ACCID.sh`

```bash
#!/bin/bash
set -euo pipefail

cd "$(dirname "$0")"

# Make executable
chmod +x setup_and_run.sh
chmod +x executables/linux/ACCID/ACCID

# Run it
exec ./setup_and_run.sh
```

***

## Step 3: Detailed Launchers (The Real Work)

### Mac/Linux: `setup_and_run.sh`

```bash
#!/usr/bin/env bash
set -euo pipefail

# ============================================================================
# ACCID Launcher - Full Featured
# ============================================================================

say() { printf "%b\n" "$*"; }
hr()  { printf "%*s\n" "$(tput cols 2>/dev/null || echo 80)" | tr ' ' '─'; }

# -----------------------------
# Configuration
# -----------------------------
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

PORT="${PORT:-9847}"
PID_FILE=".accid_pids"
SERVER_PID=""

# Platform detection
if [[ "$OSTYPE" == "darwin"* ]]; then
    ACCID_EXEC="./executables/mac/ACCID/ACCID"
elif [[ "$OSTYPE" == "linux"* ]]; then
    ACCID_EXEC="./executables/linux/ACCID/ACCID"
else
    echo "❌ Unsupported platform: $OSTYPE"
    exit 1
fi

export PORT

# -----------------------------
# Load .env
# -----------------------------
load_env() {
  if [[ -f .env ]]; then
    say "📋 Loading .env"
    set -a
    source .env
    set +a
  fi
}

# -----------------------------
# Check Already Running
# -----------------------------
check_already_running() {
  if [[ -f "$PID_FILE" ]]; then
    source "$PID_FILE" 2>/dev/null || true
    if [[ -n "${SERVER_PID:-}" ]] && kill -0 "$SERVER_PID" 2>/dev/null; then
      say ""
      say "⚠️  ACCID already running (PID: $SERVER_PID)"
      say "   Opening browser..."
      open_url "http://localhost:${PORT}"
      exit 0
    fi
    rm -f "$PID_FILE"
  fi
}

# -----------------------------
# Check Files
# -----------------------------
check_project_files() {
  say "📁 Checking files..."
  
  mkdir -p data templates static
  
  if [[ ! -f "$ACCID_EXEC" ]]; then
    say "❌ Executable not found: $ACCID_EXEC"
    say ""
    say "Build it first: python build_executable.py"
    exit 1
  fi
  
  chmod +x "$ACCID_EXEC"
  say "   ✓ Ready"
}

# -----------------------------
# Start Server
# -----------------------------
start_app() {
  say ""
  hr
  say "🚀 Starting ACCID"
  hr
  say ""
  say "   URL:  http://localhost:${PORT}"
  say "   Data: $(pwd)/data"
  say ""

  "$ACCID_EXEC" > /tmp/accid.log 2>&1 &
  SERVER_PID=$!
  echo "SERVER_PID=$SERVER_PID" > "$PID_FILE"

  say "⏳ Waiting for server..."
  local READY=0
  for i in {1..40}; do
    if curl -fsS "http://localhost:${PORT}/" >/dev/null 2>&1; then
      READY=1
      break
    fi
    sleep 0.25
  done

  if [[ "$READY" -eq 1 ]]; then
    say "   ✅ Running (PID: $SERVER_PID)"
  else
    say "   ❌ Failed to start"
    say ""
    say "Check: /tmp/accid.log"
    kill "$SERVER_PID" 2>/dev/null || true
    rm -f "$PID_FILE"
    exit 1
  fi
}

# -----------------------------
# Open Browser
# -----------------------------
open_url() {
  local url="$1"
  say ""
  say "🌐 Opening ${url}"

  case "$OSTYPE" in
    darwin*)
      open "$url"
      ;;
    linux*)
      if command -v xdg-open >/dev/null 2>&1; then
        xdg-open "$url" >/dev/null 2>&1 &
      else
        say "   ➡️  Open manually: $url"
      fi
      ;;
  esac
}

# -----------------------------
# Cleanup
# -----------------------------
cleanup() {
  echo
  hr
  say "🛑 Shutting down..."
  hr

  if [[ -f "$PID_FILE" ]]; then
    source "$PID_FILE" 2>/dev/null || true
  fi

  if [[ -n "${SERVER_PID:-}" ]]; then
    if kill -0 "$SERVER_PID" 2>/dev/null; then
      say "   Stopping (PID: $SERVER_PID)..."
      kill -TERM "$SERVER_PID" 2>/dev/null || true
      
      for i in {1..10}; do
        if ! kill -0 "$SERVER_PID" 2>/dev/null; then
          break
        fi
        sleep 0.5
      done
      
      if kill -0 "$SERVER_PID" 2>/dev/null; then
        kill -9 "$SERVER_PID" 2>/dev/null || true
      fi
      
      wait "$SERVER_PID" 2>/dev/null || true
      say "   ✓ Stopped"
    fi
  fi

  rm -f "$PID_FILE"
  say ""
  say "👋 Goodbye!"
  say ""
}

trap cleanup EXIT INT TERM

# ============================================================================
# MAIN
# ============================================================================

clear
hr
say "🚀 ACCID Project Generator"
hr
say ""
say "Config:"
say "  • Port: $PORT"
say "  • Platform: $OSTYPE"
say ""
hr

check_already_running
load_env
check_project_files
start_app
open_url "http://localhost:${PORT}"

say ""
hr
say "✨ Running! Press Ctrl+C to stop"
hr

wait "$SERVER_PID"
```

### Windows: `setup_and_run.bat`

```batch
@echo off
setlocal enabledelayedexpansion

echo ============================================================================
echo ACCID Project Generator
echo ============================================================================
echo.

REM Configuration
set PORT=9847
set ACCID_EXEC=executables\windows\ACCID\ACCID.exe

REM Check executable
if not exist "%ACCID_EXEC%" (
    echo [ERROR] Executable not found: %ACCID_EXEC%
    echo.
    echo Build it first: python build_executable.py
    pause
    exit /b 1
)

REM Create directories
if not exist "data" mkdir data
if not exist "templates" mkdir templates
if not exist "static" mkdir static

echo [INFO] Starting ACCID...
echo   URL:  http://localhost:%PORT%
echo   Data: %CD%\data
echo.

REM Start server
start "ACCID Server" /MIN "%ACCID_EXEC%"

REM Wait
echo [INFO] Waiting for server...
timeout /t 2 /nobreak >nul

REM Open browser
echo [INFO] Opening browser...
start http://localhost:%PORT%

echo.
echo ============================================================================
echo ACCID is running!
echo Close the "ACCID Server" window to stop
echo ============================================================================
echo.

pause
```

**Key Differences:**
- **Mac/Linux:** Uses `bash`, `curl`, process management with PIDs
- **Windows:** Uses batch, `start` command, minimal process management
- **Mac/Linux:** Graceful shutdown with trap
- **Windows:** User closes window manually

***

## Step 4: Create macOS .app Bundle

### `create_mac_app.sh` (Run on Mac only)

```bash
#!/bin/bash
set -euo pipefail

APP_NAME="ACCID"
BUNDLE_ID="com.yourcompany.accid"      # CHANGE THIS!
VERSION="1.0.0"

echo "Creating ${APP_NAME}.app..."

rm -rf "${APP_NAME}.app"
mkdir -p "${APP_NAME}.app/Contents/MacOS"

# Create minimal launcher
cat > "${APP_NAME}.app/Contents/MacOS/${APP_NAME}" << 'EOF'
#!/bin/bash
set -euo pipefail

# Go up to ACCID/ folder
cd "$(dirname "$0")/../../.."

# Remove quarantine
xattr -dr com.apple.quarantine . 2>/dev/null || true

# Make launcher executable
chmod +x setup_and_run.sh

# Run it
exec ./setup_and_run.sh
EOF

chmod +x "${APP_NAME}.app/Contents/MacOS/${APP_NAME}"

# Create Info.plist
cat > "${APP_NAME}.app/Contents/Info.plist" << EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>CFBundleExecutable</key>
    <string>${APP_NAME}</string>
    <key>CFBundleIdentifier</key>
    <string>${BUNDLE_ID}</string>
    <key>CFBundleName</key>
    <string>${APP_NAME}</string>
    <key>CFBundleVersion</key>
    <string>${VERSION}</string>
    <key>CFBundlePackageType</key>
    <string>APPL</string>
    <key>LSMinimumSystemVersion</key>
    <string>10.13</string>
</dict>
</plist>
EOF

echo "✅ ${APP_NAME}.app created!"
echo ""
echo "Test:"
echo "  open ${APP_NAME}.app"
echo ""
echo "Sign:"
echo "  codesign --deep --force --sign 'Developer ID Application: YOUR NAME' \\"
echo "    --options runtime --timestamp ${APP_NAME}.app"
echo ""
echo "Verify:"
echo "  codesign --verify --verbose=4 ${APP_NAME}.app"
echo "  spctl --assess --verbose ${APP_NAME}.app"
```

***

## macOS .app Bundle Breakdown

### What Goes Inside `ACCID.app/`

```
ACCID.app/
└── Contents/
    ├── MacOS/
    │   └── ACCID                    # 6-line shell script (launcher)
    └── Info.plist                   # XML file (metadata)
```

**That's it!** Everything else stays outside[6][7][8].

### What Stays Outside `ACCID.app/`

```
ACCID/                               # Same folder as ACCID.app
├── ACCID.app/                       # The tiny bundle (above)
├── setup_and_run.sh                 # Your real code
├── executables/                     # PyInstaller outputs
├── templates/                       # Your data
├── static/                          # Your data
├── data/                            # Runtime files
└── .env                             # Config
```

### How It Works

1. User double-clicks `ACCID.app`
2. macOS runs `ACCID.app/Contents/MacOS/ACCID` (the shell script)
3. Script does: `cd "$(dirname "$0")/../../.."` (goes up 3 levels to `ACCID/`)
4. Script runs: `exec ./setup_and_run.sh`
5. Everything else is your existing code[2]

***

## Step 5: Sign and Distribute (macOS)

### Sign the .app

```bash
# Sign with Developer ID
codesign --deep --force \
  --sign "Developer ID Application: YOUR NAME" \
  --options runtime \
  --timestamp \
  ACCID.app

# Verify
codesign --verify --verbose=4 ACCID.app
spctl --assess --verbose ACCID.app
```

### Optional: Notarize (Recommended)

```bash
# Zip for notarization
ditto -c -k --keepParent ACCID.app ACCID.zip

# Submit to Apple
xcrun notarytool submit ACCID.zip \
  --apple-id "your@email.com" \
  --password "xxxx-xxxx-xxxx-xxxx" \
  --team-id "XXXXXXXXXX" \
  --wait

# Staple
xcrun stapler staple ACCID.app
```

### Distribute

```bash
# Zip the entire folder
cd ..
zip -r ACCID_v1.0.0_mac.zip ACCID/

# Or create DMG
hdiutil create -volname "ACCID" -srcfolder ACCID/ \
  -ov -format UDZO ACCID_v1.0.0.dmg
```

***

## Complete Workflow

### 1. Development (One Time)

```bash
# Clone/setup project
cd ACCID/
pip install -r requirements.txt
python app.py  # Test in development
```

### 2. Build Executables (On Each Platform)

```bash
# On Mac
python build_executable.py
# Creates: executables/mac/ACCID/ACCID

# On Windows
python build_executable.py
# Creates: executables/windows/ACCID/ACCID.exe

# On Linux
python build_executable.py
# Creates: executables/linux/ACCID/ACCID
```

### 3. Create Platform Launchers

```bash
# Mac: Create .app and sign
./create_mac_app.sh
codesign --deep --force --sign "Developer ID Application: YOUR NAME" ACCID.app

# Windows: ACCID.bat already exists (just edit if needed)

# Linux: ACCID.sh already exists (chmod +x if needed)
```

### 4. Test

```bash
# Mac
open ACCID.app

# Windows
ACCID.bat

# Linux
./ACCID.sh
```

### 5. Distribute

```bash
# Create platform-specific zips
zip -r ACCID_v1.0.0_mac.zip ACCID/     # Include ACCID.app
zip -r ACCID_v1.0.0_windows.zip ACCID/
zip -r ACCID_v1.0.0_linux.zip ACCID/

# Or all-in-one zip (if you built on all platforms)
zip -r ACCID_v1.0.0_all_platforms.zip ACCID/
```

***

## What You Need in Python Code

### Path handling for PyInstaller

In your `app.py` (or wherever you reference files):

```python
import sys
from pathlib import Path

def get_app_root():
    """Get ACCID/ folder - works in dev and PyInstaller."""
    if getattr(sys, 'frozen', False):
        # PyInstaller: sys.executable is at executables/{platform}/ACCID/ACCID
        # Go up 3 levels to ACCID/
        return Path(sys.executable).parent.parent.parent
    else:
        # Development: app.py is in ACCID/
        return Path(__file__).parent

APP_ROOT = get_app_root()
TEMPLATES_DIR = APP_ROOT / "templates"
STATIC_DIR = APP_ROOT / "static"
DATA_DIR = APP_ROOT / "data"

# Use these paths in your code
print(f"Templates: {TEMPLATES_DIR}")
print(f"Data: {DATA_DIR}")
```

### Required for multiprocessing

If you use `multiprocessing`, add to `app.py`:

```python
from multiprocessing import freeze_support

if __name__ == '__main__':
    freeze_support()  # Required for PyInstaller
    # Your app code here
```

***

## That's Everything!







## EXTRAS

YES! Exactly! The Developer ID license was the missing piece that makes this all **actually simple** instead of the nightmare you've been dealing with[1][2][3][4].

## Quick Success Tips for When You Hit Build

### 1. **Build Order Matters**

```bash
# First build
python build_executable.py

# THEN create .app (so it knows the executable exists)
./create_mac_app.sh

# THEN sign
codesign --deep --force --sign "Developer ID Application: YOUR NAME" ACCID.app
```

### 2. **Common First-Time Gotchas**

**If PyInstaller says "can't find module":**

```python
# Add to build_executable.py
"--hidden-import=your_module_name",
```

**If paths break in PyInstaller:**

```python
# In app.py, use this pattern everywhere:
APP_ROOT = Path(sys.executable).parent.parent.parent if getattr(sys, 'frozen', False) else Path(__file__).parent
```

**If executables/mac/ACCID/ACCID isn't executable:**

```bash
chmod +x executables/mac/ACCID/ACCID
```

### 3. **Test Before Signing**

```bash
# Test the executable directly
./executables/mac/ACCID/ACCID

# Test the full launcher
./setup_and_run.sh

# THEN test the .app
open ACCID.app

# ONLY THEN sign
```

### 4. **When Signing Goes Wrong**

**"No identity found":**

```bash
# Check your certificates
security find-identity -v -p codesigning

# Should show "Developer ID Application: YOUR NAME"
```

**"Code object is not signed at all":**

```bash
# Sign the executable FIRST, then the bundle
codesign --force --sign "Developer ID..." executables/mac/ACCID/ACCID
codesign --deep --force --sign "Developer ID..." ACCID.app
```

### 5. **Your "Get Out of Jail" Commands**

```bash
# If you mess up signing
rm -rf ACCID.app
./create_mac_app.sh

# If PyInstaller cache is corrupted
rm -rf build/ dist/ *.spec

# If executables are wrong
rm -rf executables/
python build_executable.py

# If everything is broken
git reset --hard  # (if using git)
```

## The Key Differences Now

**Before (without Developer ID):**[1][2]

- `.command` files with scary warnings
- Users manually bypassing security
- `xattr -d` commands everywhere
- "Right-click → Open" instructions
- Support nightmare[4][5]

**Now (with Developer ID):**[3][4]

- Clean `.app` bundle
- One-click: "ACCID is from an identified developer. Open?"
- Users click "Open" once, never again
- Professional distribution[3]

You were stuck in the phantom zone because you were trying to distribute **without** signing, which macOS actively fights[4][5]. With your Developer ID, you're playing by Apple's rules and everything just works[3][6].

## When You Get Stuck Again

Common sticking points and their fixes:

1. **"Executable not found"** → Check platform detection in `setup_and_run.sh`
2. **"Server failed to start"** → Check `/tmp/accid.log` for Python errors
3. **"Permission denied"** → `chmod +x` everything in executables/
4. **"Browser doesn't open"** → Server probably didn't start, check logs
5. **"This app is damaged"** → You need to sign it properly

Good luck! You've got the right architecture now - this **is** the simple version, you were just missing the signing piece[3][7][8]. 🚀

Sources
[1] OLD__MACos_click_me.command https://ppl-ai-file-upload.s3.amazonaws.com/web/direct-files/attachments/53178753/2cfe0917-cfb4-43fb-b690-ba9a460ef1bc/OLD__MACos_click_me.command
[2] OLD_Mac_Launcher_Wrapper.sh https://ppl-ai-file-upload.s3.amazonaws.com/web/direct-files/attachments/53178753/488adebb-1aa6-452a-8180-abcd0c42219b/OLD_Mac_Launcher_Wrapper.sh
[3] Developer ID - Signing Your Apps for Gatekeeper https://developer.apple.com/developer-id/
[4] Gatekeeper and runtime protection in macOS - Apple Support https://support.apple.com/guide/security/gatekeeper-and-runtime-protection-sec5599b66df/web
[5] Safely open apps on your Mac - Apple Support https://support.apple.com/en-us/102445
[6] Creating distribution-signed code for macOS - Apple Developer https://developer.apple.com/documentation/xcode/creating-distribution-signed-code-for-the-mac
[7] Create MacOS App Bundle from Script - Relentless Coding https://relentlesscoding.com/posts/create-macos-app-bundle-from-script/
[8] Bundle (macOS) - Wikipedia https://en.wikipedia.org/wiki/Bundle_(macOS)

