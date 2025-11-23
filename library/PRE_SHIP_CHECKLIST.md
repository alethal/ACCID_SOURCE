# ACCID Pre-Ship Checklist

## ⚠️ Common Mistakes (Don't Do These!)

### ❌ MISTAKE #1: Building in same folder

**WRONG** - overwrites previous build:
```bash
# This deletes dist_mac!
bash build_mac.sh
bash build_linux.sh
```

**✅ CORRECT** – Use separate folders:
```bash
# Each platform has its own folder
# build_mac_executable.sh → executables/mac/
# build_linux_executable.sh → executables/linux/
# build_windows_executable.bat → executables/windows/
```

---

### ❌ MISTAKE #2: Forgetting port check

**WRONG** - crashes if already running:
```python
# This imports app.py which initializes WaypointUniverse!
if is_port_in_use(PORT):
    print("Already running")
    return

# But app.py already loaded above - TOO LATE!
```

**✅ CORRECT** – Check BEFORE importing:
```python
# RIGHT - check port FIRST
if is_port_in_use(PORT):
    print("Already running")
    webbrowser.open(f"http://localhost:{PORT}")
    return

# THEN import app
import uvicorn
from app import app
uvicorn.run(app, ...)
```

**Why this matters:**
- Importing `app.py` initializes WaypointUniverse
- WaypointUniverse creates data structures
- If ACCID is already running, this causes conflicts
- **Always check port BEFORE any imports!**

---

### ❌ MISTAKE #3: Forgetting security fixes

**WRONG** - Mac users get quarantine errors:
```bash
# Just bundle the app, no security handling
```

**✅ CORRECT** – Add security fixes:

**Mac:**
```bash
# Remove quarantine on startup
xattr -dr com.apple.quarantine "$ACCID_ROOT" 2>/dev/null || true
```

**Linux:**
```bash
# Ensure executable permissions
chmod +x executables/linux/ACCID/ACCID
find executables/linux/ACCID -type f -name "*.so*" -exec chmod +x {} \;
```

**Windows:**
```bat
REM Remove Zone.Identifier (download restriction)
del /f /q "executables\windows\ACCID\ACCID.exe:Zone.Identifier" 2>nul
```

---

## 📋 Pre-Ship Checklist

### Development & Code

- [ ] **Code changes committed to git**
  - All changes pushed to repository
  - No uncommitted work-in-progress code

- [ ] **Version number updated**
  - Update in `Info.plist` (Mac)
  - Update in documentation
  - Update any version strings in code

- [ ] **All Python dependencies in requirements.txt**
  - Run `pip freeze > requirements.txt`
  - Test fresh venv install: `pip install -r requirements.txt`

---

### Platform Builds

#### Mac
- [ ] **Mac executable builds without errors**
  - Run `./platform_builds/build_mac_executable.sh`
  - Check `executables/mac/ACCID/` exists
  - No Python errors during build

- [ ] **Mac launcher created**
  - Run `./platform_builds/user_launchers/create_macos_launcher.sh`
  - `ACCID.app` exists in root
  - Rename to `_MACos_User_START_HERE.app` (optional)

- [ ] **Mac app opens without quarantine errors**
  - Double-click `ACCID.app`
  - No "unidentified developer" errors (quarantine removed)
  - Browser opens automatically

- [ ] **Mac app signed** (if distributing)
  - Run `./_sign_ACCID_app_reminder.sh`
  - Verify signature: `codesign --verify --deep --strict ACCID.app`
  - Check: `spctl --assess --verbose ACCID.app`

#### Windows
- [ ] **Windows executable builds without errors**
  - Run `platform_builds\build_windows_executable.bat`
  - Check `executables\windows\ACCID\` exists
  - No Python errors during build

- [ ] **Windows launcher created**
  - Run `platform_builds\user_launchers\create_windows_launcher.bat`
  - `_Windows_User_START_HERE.bat` exists
  - Double-click works without errors

- [ ] **Windows exe runs without console errors**
  - Start `_Windows_User_START_HERE.bat`
  - No Windows Defender warnings (Zone.Identifier removed)
  - Browser opens automatically

#### Linux
- [ ] **Linux executable builds without errors**
  - Run `./platform_builds/build_linux_executable.sh`
  - Check `executables/linux/ACCID/` exists
  - No Python errors during build

- [ ] **Linux launcher created**
  - Run `./platform_builds/user_launchers/create_linux_launcher.sh`
  - `_Linux_User_START_HERE.sh` exists
  - Executable permissions set correctly

- [ ] **Linux executable has proper permissions**
  - `chmod +x _Linux_User_START_HERE.sh`
  - All `.so` files have correct permissions
  - No permission denied errors

---

### Functionality Testing

- [ ] **Port checking works (test 2 instances)**
  - Start ACCID once
  - Try to start again - should detect running instance
  - **Should open browser to existing instance, not crash**

- [ ] **Browser opens automatically**
  - Mac: Safari/Chrome opens
  - Windows: Default browser opens
  - Linux: xdg-open/firefox/chrome works

- [ ] **All 4 project types work**
  - Gallery/Map project creates successfully
  - HTML/Waypoint project creates successfully
  - React project creates successfully
  - Tutorial project creates successfully

- [ ] **No Python errors in console**
  - Check Mac launcher logs: `~/accid_app_launch.log`
  - Check Windows console output
  - Check Linux terminal output

- [ ] **Server starts on correct port**
  - Verify http://localhost:9847 works
  - Dashboard loads: http://localhost:9847/dashboard
  - No port conflicts

---

### Distribution Package

- [ ] **Sync to Distribution completed**
  - Run `./sync_to_distribution.sh`
  - All executables copied
  - All source projects copied
  - .venv copied (86MB)

- [ ] **User launchers in Distribution root**
  - Mac: `_MACos_User_START_HERE.app`
  - Windows: `_Windows_User_START_HERE.bat`
  - Linux: `_Linux_User_START_HERE.sh`

- [ ] **No dev files in Distribution**
  - No `.env` with personal tokens
  - No `linear_vault/`, `webhook/`, etc.
  - No `_OLD_FILES_BACKUP/`
  - No dev launcher scripts

- [ ] **Security folders set up correctly**
  - `.accid/security/dropbox_app_key.txt` exists
  - `security/` folder empty (for user's imgBB key)
  - `.env.template` exists (not .env)

---

### Platform-Specific Testing

- [ ] **Tested on at least 2 machines per platform**
  - Mac: Different macOS versions (10.13+)
  - Windows: Windows 10 & 11
  - Linux: Ubuntu/Debian and Fedora/RHEL

- [ ] **Fresh install test (no Python installed)**
  - Verify .venv includes all dependencies
  - No "module not found" errors
  - Users don't need pip or Python

- [ ] **Quarantine/Download restrictions removed**
  - Mac: No "from unidentified developer" error
  - Windows: No SmartScreen blocking
  - Linux: No permission issues

---

### Documentation

- [ ] **README updated with current instructions**
  - Installation steps accurate
  - Platform-specific notes included
  - Known issues documented

- [ ] **Version in documentation matches build**
  - All references to version number updated
  - Changelog includes latest changes

- [ ] **Platform build documentation accurate**
  - `PLATFORM_BUILD_SYSTEM.md` reflects current structure
  - Build instructions tested and working

---

### Final Checks

- [ ] **File sizes reasonable**
  - Distribution package size acceptable
  - No unnecessarily large files

- [ ] **No sensitive data in distribution**
  - No API keys
  - No passwords
  - No personal tokens
  - No SSH keys

- [ ] **Clean shutdown works**
  - Ctrl+C cleanly stops server
  - No orphaned processes
  - PID files cleaned up

- [ ] **Logs are in appropriate locations**
  - Mac: `~/accid_app_launch.log`, `~/accid_server_output.log`
  - Windows: Console output visible
  - Linux: Terminal output visible

---

## 🚀 Ready to Ship Checklist

Before distributing to users:

- [ ] All checkboxes above are complete
- [ ] Tested on multiple machines per platform
- [ ] No blocking bugs
- [ ] Performance is acceptable
- [ ] Security fixes in place
- [ ] Code signed (Mac)
- [ ] Documentation complete
- [ ] Version tagged in git
- [ ] Release notes written

---

## 🐛 Quick Troubleshooting

### Port Already in Use
```bash
# Check what's using the port
Mac/Linux: lsof -i :9847
Windows: netstat -ano | findstr :9847

# Kill existing ACCID
Mac/Linux: kill $(lsof -t -i :9847)
Windows: taskkill /F /PID [PID from above]
```

### Quarantine Issues (Mac)
```bash
# Remove quarantine from entire app
xattr -cr /path/to/ACCID.app

# Check quarantine status
xattr -l /path/to/ACCID.app | grep quarantine
```

### Permission Issues (Linux)
```bash
# Fix executable permissions
chmod +x _Linux_User_START_HERE.sh
chmod +x executables/linux/ACCID/ACCID
find executables/linux/ACCID -name "*.so*" -exec chmod +x {} \;
```

### Zone.Identifier (Windows)
```bat
REM Remove download restriction
del /f /q "ACCID.exe:Zone.Identifier"
```

---

**Last Updated:** October 30, 2024
**System Version:** v1.0
