# ACCID Platform Build & Distribution System

## Overview
Complete system for building cross-platform executables and creating user-friendly distribution packages. This structure is reusable for any Python application.

---

## 📁 Directory Structure

```
ACCID_SINGLE/                           # Development root
├── app.py                              # Main Python application
├── build_executable.py                 # Shared PyInstaller build script (cross-platform)
├── requirements.txt                    # Python dependencies
├── utilities.py                        # Core utilities
├── validation.py                       # Validation logic
├── change-tracker-internal-v1.py       # Internal change tracking
├── favicon.ico                         # App icon
├── .venv/                              # Python virtual environment (86MB, includes PyInstaller)
│
├── platform_builds/                    # Build system for all platforms
│   ├── build_mac_executable.sh         # Mac: Builds PyInstaller bundle → executables/mac/
│   ├── build_windows_executable.bat    # Windows: Builds .exe → executables/windows/
│   ├── build_linux_executable.sh       # Linux: Builds binary → executables/linux/
│   │
│   └── user_launchers/                 # Creates user-friendly "click me" launchers
│       ├── create_macos_launcher.sh    # Creates ACCID.app (later renamed to _MACos_User_START_HERE.app)
│       ├── create_windows_launcher.bat # Creates _Windows_User_START_HERE.bat
│       └── create_linux_launcher.sh    # Creates _Linux_User_START_HERE.sh
│
├── executables/                        # Compiled executables (hidden from end users)
│   ├── mac/ACCID/                      # Mac PyInstaller bundle
│   │   ├── ACCID                       # Mac executable binary
│   │   └── [supporting files]          # Dependencies, libraries
│   ├── windows/ACCID/                  # Windows PyInstaller bundle
│   │   ├── ACCID.exe                   # Windows executable
│   │   └── [supporting DLLs]           # Dependencies, libraries
│   └── linux/ACCID/                    # Linux PyInstaller bundle
│       ├── ACCID                       # Linux executable binary
│       └── [supporting files]          # Dependencies, libraries
│
├── accid_gallery_multi_project_source/ # Source template: Gallery/Map project type
├── accid_html_project_source/          # Source template: HTML/Waypoint project type
├── accid_react_project_source/         # Source template: React project type
├── accid_tutorial_project_source/      # Source template: Tutorial project type
│
├── templates/                          # Jinja2 HTML templates
├── static/                             # CSS, JS, images
├── data/                               # User project data (excluded from distribution)
│
└── _pyinstaller_temp_build/            # Temporary PyInstaller build artifacts (excluded)

---

ACCID_Distribution/                     # Clean package for users (NO dev files)
├── _MACos_User_START_HERE.app          # Mac launcher (users click this!)
├── _Windows_User_START_HERE.bat        # Windows launcher (users double-click this!)
├── _Linux_User_START_HERE.sh           # Linux launcher (users run this!)
│
├── executables/                        # Platform-specific executables (hidden from users)
│   ├── mac/ACCID/                      # Mac executable bundle
│   ├── windows/ACCID/                  # Windows executable + DLLs
│   └── linux/ACCID/                    # Linux executable bundle
│
├── .venv/                              # Python dependencies (86MB - no Python install needed!)
├── accid_*_project_source/             # Project templates (4 types)
├── templates/                          # HTML templates
├── static/                             # Assets
├── security/                           # Empty folder (users add their imgBB API key)
├── .accid/security/                    # Has dropbox_app_key.txt (default Dropbox option)
├── .env.template                       # Clean config template (no personal tokens)
│
└── [Core Python files: app.py, utilities.py, validation.py, etc.]
```

---

## 🔄 Build Workflow

### Development Machine (ACCID_SINGLE)
```
┌─────────────────────────────────────────────┐
│ 1. Develop code in ACCID_SINGLE/           │
│ 2. Test with Python directly               │
│ 3. Ready to distribute? → Build process... │
└─────────────────────────────────────────────┘
```

### Step 1: Build Platform Executables

**On Mac:**
```bash
cd ACCID_SINGLE/platform_builds
./build_mac_executable.sh
```
- Activates `.venv`
- Runs `build_executable.py` (PyInstaller)
- Creates `executables/mac/ACCID/`

**On Windows:**
```cmd
cd ACCID_SINGLE\platform_builds
build_windows_executable.bat
```
- Activates `.venv`
- Runs `build_executable.py` (PyInstaller)
- Creates `executables\windows\ACCID\`

**On Linux:**
```bash
cd ACCID_SINGLE/platform_builds
./build_linux_executable.sh
```
- Activates `.venv`
- Runs `build_executable.py` (PyInstaller)
- Creates `executables/linux/ACCID/`

### Step 2: Create User Launchers



  🎯 Updated All Launchers with Critical Fixes:

  ✅ Mac Launcher (create_macos_launcher.sh):
  - Port checking BEFORE starting
  - If already running → opens browser to existing instance
  - Quarantine attribute removal
  - Clean shutdown handling

  ✅ Windows Launcher (create_windows_launcher.bat):
  - PowerShell port check BEFORE starting
  - If already running → opens browser to existing instance
  - Zone.Identifier removal (download restrictions)
  - Recursive cleanup of all files

  ✅ Linux Launcher (create_linux_launcher.sh):
  - Multi-method port checking (nc/netstat/ss)
  - If already running → opens browser with xdg-open/firefox/chrome fallbacks
  - Automatic permission fixing for executable + .so files
  - Clean shutdown handling

  📋 Created PRE_SHIP_CHECKLIST.md

  Complete checklist with:
  - ⚠️ Common mistakes section (don't do these!)
  - ✅ Platform-specific build checks
  - ✅ Functionality testing
  - ✅ Distribution package validation
  - 🐛 Quick troubleshooting guide



**On Mac:**
```bash
cd ACCID_SINGLE/platform_builds/user_launchers
./create_macos_launcher.sh
```
- Creates `ACCID.app` in root
- Manually rename to `_MACos_User_START_HERE.app`
- Launcher script points to `executables/mac/ACCID/ACCID`

**On Windows:**
```cmd
cd ACCID_SINGLE\platform_builds\user_launchers
create_windows_launcher.bat
```
- Creates `_Windows_User_START_HERE.bat` in root
- Launcher points to `executables\windows\ACCID\ACCID.exe`

**On Linux:**
```bash
cd ACCID_SINGLE/platform_builds/user_launchers
./create_linux_launcher.sh
```
- Creates `_Linux_User_START_HERE.sh` in root
- Launcher points to `executables/linux/ACCID/ACCID`

### Step 3: Sync to Distribution

```bash
cd /Volumes/SpiffyMagic/ACCID
./sync_to_distribution.sh
```

**What gets synced:**
- ✅ All executables (mac, windows, linux)
- ✅ User launchers
- ✅ Source project templates
- ✅ Core Python files
- ✅ .venv (86MB - users don't need Python!)
- ✅ Templates, static assets
- ✅ Config files

**What gets excluded:**
- ❌ Personal tokens (.env with GitLab/Linear API keys)
- ❌ Your imgBB key
- ❌ gitlab_service.json
- ❌ Dev folders (linear_vault, webhook, _OLD_FILES_BACKUP)
- ❌ Dev launchers (ACCID_dev_launcher.sh, etc.)
- ❌ User data (data/ folder)
- ❌ Build artifacts (_pyinstaller_temp_build/)
- ❌ Internal folders (*_int/)

**Sync is FAST after first run** - rsync only copies changed files!

### Step 4: Sign & Package (Mac only)

```bash
cd /Volumes/SpiffyMagic/ACCID
./_sign_ACCID_app_reminder.sh
```
- Guides you through code signing ACCID.app
- Must re-sign if ACCID.app changes

---

## 🎯 User Experience

### What Users See in Distribution:

**Mac Users:**
```
_MACos_User_START_HERE.app  ← Double-click this!
(other files hidden in folders)
```

**Windows Users:**
```
_Windows_User_START_HERE.bat  ← Double-click this!
(other files hidden in folders)
```

**Linux Users:**
```
_Linux_User_START_HERE.sh  ← Run this!
(other files hidden in folders)
```

### What Happens When Users Click:

1. **Launcher removes quarantine** (Mac/Windows download restrictions)
2. **Checks if executable exists** in `executables/[platform]/ACCID/`
3. **Starts the executable** in background
4. **Opens browser** to `http://localhost:9847`
5. **Shows logs** and keeps running until user closes

**Users never touch:**
- The actual executable in `executables/`
- Python files
- Config files
- The `.venv` folder

---

## 🔧 How the Launcher Works

### Mac: ACCID.app Structure
```
_MACos_User_START_HERE.app/
└── Contents/
    ├── Info.plist                 # Bundle metadata
    ├── MacOS/
    │   └── ACCID                  # Bash launcher script (175 lines)
    └── Resources/
        └── [empty for now]
```

**Launcher script does:**
1. Goes 3 levels up to find ACCID_Distribution root
2. Removes `com.apple.quarantine` attribute
3. Checks if already running (prevents duplicates)
4. Starts `executables/mac/ACCID/ACCID`
5. Waits for server (polls `http://localhost:9847`)
6. Opens browser
7. Handles Ctrl+C cleanup

### Windows: _Windows_User_START_HERE.bat

Simple batch script that:
1. Changes to distribution root
2. Removes Zone.Identifier (download restriction)
3. Checks if `executables\windows\ACCID\ACCID.exe` exists
4. Starts ACCID.exe in background
5. Shows success message

### Linux: _Linux_User_START_HERE.sh

Bash script that:
1. Changes to distribution root
2. Makes executable executable (`chmod +x`)
3. Starts `executables/linux/ACCID/ACCID` in background
4. Tries to open browser (xdg-open, firefox, chrome)
5. Shows PID and URL
6. Waits for Ctrl+C

---

## 📦 What Gets Distributed

### File Size Breakdown:
- `.venv/`: ~86MB (Python + PyInstaller + dependencies)
- `executables/mac/`: ~[size]MB (Mac bundle)
- `executables/windows/`: ~[size]MB (Windows .exe + DLLs)
- `executables/linux/`: ~[size]MB (Linux binary)
- Source projects: ~15MB total
- Core files: ~1MB
- **Total: ~[estimate]MB per platform**

### Why Include .venv?
✅ Users don't need Python installed
✅ Consistent Python version across all users
✅ All dependencies pre-installed
✅ No "pip install" needed
✅ Worth the 86MB for simplicity!

---

## 🔄 Updating Distribution

When code changes in ACCID_SINGLE:

1. **Rebuild executables** on affected platforms
2. **Recreate launchers** if launcher logic changed
3. **Run sync script** - only changed files copy (fast!)
4. **Re-sign ACCID.app** if it changed (Mac only)

**Note:** If only Python code changed (app.py, utilities.py, etc.), rebuild executables on all platforms. The launchers don't need to change unless the launch logic changes.

---

## 🔐 Security & Code Signing

### Mac Code Signing

**Why sign?**
- Users see "Developer verified" instead of "Unknown developer"
- Required for distribution outside App Store
- Prevents security warnings

**How to sign:**
```bash
./_sign_ACCID_app_reminder.sh
```

**When to re-sign:**
- ACCID.app bundle modified
- Any file inside ACCID.app changed
- After copying ACCID.app to new location

**Bundle ID:** `com.accid.app`
- Can change to `com.be-origo.accid` when rebranding
- This ID is used for Mac preferences storage

### Windows/Linux

No code signing implemented yet. Users may see:
- Windows: "Windows protected your PC" (SmartScreen)
- Linux: No warnings (already executable)

---

## 🔑 Security Files

### .env File (Excluded from Distribution)
Contains **developer tokens** (NOT for users):
- GitLab admin token
- Linear API token
- Dropbox app key
- Master encryption keys

**Users get:** `.env.template` with empty placeholders

### Dropbox Integration
- `.accid/security/dropbox_app_key.txt` → Copied to distribution
- Users can use default Dropbox app key for "easy mode"

### imgBB API Key
- `security/imgbb_api_key.txt` → NOT copied (your personal key)
- Users add their own key via ACCID UI
- Folder structure created empty

---

## 🚀 Reusing This System

### For New Projects:

1. **Copy structure:**
```bash
cp -r ACCID_SINGLE/platform_builds/ NewProject/
cp ACCID_SINGLE/build_executable.py NewProject/
cp ACCID_SINGLE/sync_to_distribution.sh NewProject/
```

2. **Update scripts:**
- Change `APP_NAME` in launcher creators
- Update paths if folder structure differs
- Adjust `BUNDLE_ID` for Mac

3. **Build process stays the same:**
- Build executables on each platform
- Create launchers
- Sync to distribution
- Done!

---

## 📝 Notes & Best Practices

### Development Workflow:
1. **Work in ACCID_SINGLE** - full dev environment
2. **Test changes** with Python directly
3. **Build executables** when ready to distribute
4. **Sync to Distribution** - users never see dev files

### Version Control:
- ✅ Commit: `platform_builds/`, `build_executable.py`, `sync_to_distribution.sh`
- ❌ Ignore: `.venv/`, `executables/`, `data/`, `*.pyc`, `.env`

### Platform Notes:
- **Mac:** Requires code signing for distribution
- **Windows:** Build on Windows (PyInstaller needs native platform)
- **Linux:** Build on Linux (same reason)
- **Can't cross-compile** PyInstaller bundles!

### Troubleshooting:
- **Executable won't run:** Check permissions (`chmod +x`)
- **Quarantine issues:** Launchers handle this automatically
- **Missing dependencies:** Rebuild .venv and executables
- **Sync taking forever:** First sync is slow, subsequent ones are fast (rsync)

---

## 🎓 Key Concepts

### Executable vs Launcher
- **Executable** = PyInstaller bundle (complex, many files)
- **Launcher** = Simple script users click (calls executable)

### Why Two Layers?
1. Executables are **buried** in folders (users shouldn't see them)
2. Launchers are **prominent** in root (users know what to click)
3. Launchers handle **platform quirks** (quarantine, paths, browser opening)

### Why .venv in Distribution?
- Ensures Python version consistency
- No user setup required
- "Just click and go" experience
- Trade-off: 86MB for massive UX improvement

---

## 📚 Related Documentation

- `MAC_LAUNCHER_README.md` - Mac-specific launcher details
- `MAC_SECURE_LAUNCH_GUIDE.md` - Code signing guide
- `IMPLEMENTATION_SUMMARY.md` - Overall ACCID architecture
- `VERIFICATION_CHECKLIST.md` - Pre-flight checks
- `TROUBLESHOOTING.md` - Common issues

---

**Last Updated:** October 30, 2024
**System Version:** v1.0 (ACCID Distribution System)
