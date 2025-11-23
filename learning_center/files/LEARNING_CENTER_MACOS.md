# PyInstaller for macOS: Complete Guide

**How ACCID was built into a distributable Mac application**

---

## Table of Contents
1. [Understanding PyInstaller](#understanding-pyinstaller)
2. [Path Resolution with sys._MEIPASS](#path-resolution)
3. [Building Mac Applications](#building-mac-apps)
4. [Apple Code Signing](#code-signing)
5. [Notarization Process](#notarization)
6. [Common Issues & Solutions](#troubleshooting)

---

## Understanding PyInstaller {#understanding-pyinstaller}

### What is PyInstaller?

PyInstaller converts Python applications into standalone executables that users can run without installing Python.

### Two Build Modes

**Onedir Mode** (`--onedir`)
```
MyApp/
├── MyApp (executable)
└── _internal/
    ├── Python runtime (~50MB)
    └── All dependencies
```
- **Pros:** Faster startup, easier debugging
- **Cons:** Multiple files, larger folder
- **Use when:** Development, or when users need to see/modify resources

**Onefile Mode** (`--onefile`)
```
MyApp (single 150MB executable)
```
- **Pros:** Single file, cleaner distribution
- **Cons:** Slower first launch (unpacks to temp), harder to debug
- **Use when:** Final distribution, you want simplicity

### How Onefile Works

1. User runs executable
2. PyInstaller unpacks to `/tmp/_MEIxxxxxx/`
3. Runs Python code from temp directory
4. On exit, cleans up temp files

**This is why path resolution is critical!**

---

## Path Resolution with sys._MEIPASS {#path-resolution}

### The Problem

Your code needs to find `templates/` and `static/` folders:

```python
# ❌ WRONG - Breaks when frozen
TEMPLATES = Path("templates")

# ❌ WRONG - Points to user's cwd, not your app
TEMPLATES = Path.cwd() / "templates"

# ❌ WRONG - Points to script location (works for .py, breaks when frozen)
TEMPLATES = Path(__file__).parent / "templates"
```

### The Solution: sys._MEIPASS

```python
import sys
from pathlib import Path

def get_code_root() -> Path:
    """Where app code lives (templates, static, executables)"""
    if getattr(sys, 'frozen', False):
        # Running as compiled executable
        return Path(sys._MEIPASS)
    else:
        # Running as .py script
        return Path(__file__).parent.resolve()

# Now use it
CODE_ROOT = get_code_root()
TEMPLATES = CODE_ROOT / "templates"
STATIC = CODE_ROOT / "static"
```

### Why This Works

- **When running as .py:** `__file__` gives script location
- **When frozen:** `sys._MEIPASS` gives temp extraction directory
- **Universal:** Works in development and production

### Common Mistakes

```python
# ❌ Only checks frozen, doesn't handle script mode
if getattr(sys, 'frozen', False):
    BASE = sys._MEIPASS
# Missing else clause!

# ❌ Uses cwd instead of _MEIPASS
if getattr(sys, 'frozen', False):
    BASE = Path.cwd()  # Wrong! User's working directory
    
# ✅ CORRECT
if getattr(sys, 'frozen', False):
    BASE = Path(sys._MEIPASS)
else:
    BASE = Path(__file__).parent
```

---

## Building Mac Applications {#building-mac-apps}

### Directory Structure

```
ACCID/
├── app.py (with sys._MEIPASS fix)
├── ACCID.spec (PyInstaller config)
├── build_for_dmg.sh (build script)
├── requirements.txt (must include pyinstaller>=6.16.0)
├── templates/
├── static/
└── AppIcon.icns (Mac icon)
```

### Step 1: Create ACCID.spec

```python
# -*- mode: python ; coding: utf-8 -*-

a = Analysis(
    ['app.py'],
    pathex=[],
    binaries=[],
    datas=[
        ('templates', 'templates'),  # Bundle templates
        ('static', 'static'),        # Bundle static files
    ],
    hiddenimports=[],
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=[],
    noarchive=False,
    optimize=0,
)

pyz = PYZ(a.pure)

exe = EXE(
    pyz,
    a.scripts,
    a.binaries,  # Include in single file
    a.datas,     # Include in single file
    [],
    name='ACCID',
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=True,  # Compress with UPX
    upx_exclude=[],
    runtime_tmpdir=None,
    console=False,  # CRITICAL: GUI app, not console
    disable_windowed_traceback=False,
    argv_emulation=False,
    target_arch=None,
    codesign_identity=None,
    entitlements_file=None,
    icon='AppIcon.icns',  # Mac icon
)
```

**Key settings:**
- `console=False` → GUI app (required for double-click launch)
- `a.binaries` and `a.datas` in EXE() → Creates onefile
- `icon='AppIcon.icns'` → Sets app icon

### Step 2: Create Build Script

```bash
#!/bin/bash
set -e

echo "🍎 Building ACCID for Mac"

# Clean old builds
rm -rf dist/ build/ ACCID.app

# Create fresh venv
python3 -m venv .venv
source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Build with PyInstaller
pyinstaller ACCID.spec --clean --noconfirm

# Verify executable exists
if [ ! -f "dist/ACCID" ]; then
    echo "❌ Build failed"
    exit 1
fi

echo "✅ Build complete: dist/ACCID"
```

### Step 3: Create .app Bundle

macOS apps aren't just executables - they're folders with a specific structure:

```
ACCID.app/
└── Contents/
    ├── MacOS/
    │   ├── ACCID (launcher script)
    │   └── ACCID_bin (actual executable)
    ├── Resources/
    │   └── AppIcon.icns
    └── Info.plist
```

**Why the launcher script?**
macOS applies "quarantine" flags to downloaded apps. The launcher removes these flags on first run.

```bash
# Create .app structure
mkdir -p ACCID.app/Contents/MacOS
mkdir -p ACCID.app/Contents/Resources

# Copy executable
cp dist/ACCID ACCID.app/Contents/MacOS/ACCID_bin

# Create launcher script
cat > ACCID.app/Contents/MacOS/ACCID <<'EOF'
#!/bin/zsh
set -euo pipefail

DIR="$(cd -- "$(dirname -- "$0")" && pwd)"
APP_BUNDLE="$(cd -- "$DIR/../.." && pwd)"

# Remove quarantine flags on first run
if /usr/bin/xattr -p com.apple.quarantine "$APP_BUNDLE" >/dev/null 2>&1; then
  /usr/bin/xattr -dr com.apple.quarantine "$APP_BUNDLE" "$DIR" || true
  /usr/bin/osascript -e 'display dialog "Security flags cleared.\nPlease reopen the app."'
  exit 0
fi

# Launch actual app
"$DIR/ACCID_bin" "$@"
EOF

chmod +x ACCID.app/Contents/MacOS/ACCID

# Copy icon
cp AppIcon.icns ACCID.app/Contents/Resources/

# Create Info.plist
cat > ACCID.app/Contents/Info.plist << 'EOF'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" 
  "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>CFBundleExecutable</key>
    <string>ACCID</string>
    <key>CFBundleName</key>
    <string>ACCID</string>
    <key>CFBundleIdentifier</key>
    <string>com.yourcompany.accid</string>
    <key>CFBundleVersion</key>
    <string>1.0.0</string>
    <key>CFBundleIconFile</key>
    <string>AppIcon.icns</string>
    <key>CFBundlePackageType</key>
    <string>APPL</string>
    <key>NSHighResolutionCapable</key>
    <true/>
</dict>
</plist>
EOF
```

### Step 4: Test

```bash
# Test from terminal
open ACCID.app

# Or run directly
./ACCID.app/Contents/MacOS/ACCID
```

**What to check:**
- App launches without errors
- Browser opens automatically
- Icon appears in dock
- Server starts on expected port

---

## Apple Code Signing {#code-signing}

### Why Sign Your App?

**Without signing:**
- macOS blocks the app: "Cannot be opened because it is from an unidentified developer"
- Users must right-click → Open to bypass
- Looks unprofessional and scary

**With signing:**
- macOS recognizes you as a verified developer
- App launches normally
- Users trust it's not malware

### Prerequisites

1. **Apple Developer Account** ($99/year)
   - Sign up at developer.apple.com
   
2. **Developer ID Certificate**
   - In Xcode: Preferences → Accounts → Manage Certificates
   - Create "Developer ID Application" certificate
   
3. **Certificate installed in Keychain**
   ```bash
   # Verify it's there
   security find-identity -v -p codesigning
   ```
   Should show: `Developer ID Application: Your Name (TEAMID)`

### Signing Process

```bash
# 1. Clean macOS metadata (causes signing errors)
xattr -cr ACCID.app
find ACCID.app -name ".DS_Store" -delete

# 2. Sign the app
codesign --deep --force \
  --sign "Developer ID Application: Your Name (TEAMID)" \
  --options runtime \
  ACCID.app

# 3. Verify signature
codesign -vvv --deep --strict ACCID.app
# Should say: "valid on disk" and "satisfies its Designated Requirement"

# 4. Check if Gatekeeper will accept it
spctl -a -vvv ACCID.app
# Shows: "rejected (Unnotarized)" - Expected! Notarization comes next
```

### Common Signing Errors

**"resource fork, Finder information, or similar detritus not allowed"**
```bash
# Fix: Clean metadata
xattr -cr ACCID.app
find ACCID.app -name ".DS_Store" -delete
```

**"this identity cannot be used for signing code"**
- You're using wrong certificate type
- Need "Developer ID Application" not "Developer ID Installer"

**"User interaction is not allowed"**
- Keychain locked
- Run: `security unlock-keychain`

---

## Notarization Process {#notarization}

### What is Notarization?

Apple scans your app for malware in the cloud. After approval, macOS fully trusts your app on all Macs.

**Without notarization:**
- App shows "Unnotarized" in spctl
- May be blocked on other Macs
- Requires manual security bypass

**With notarization:**
- Shows "Notarized Developer ID"
- Launches normally everywhere
- Professional appearance

### Prerequisites

1. **Signed app** (completed previous step)
2. **App-specific password**
   - Create at appleid.apple.com
   - Security → App-Specific Passwords
   - Generate new password
   - **Save it!** You'll need it for every notarization

### Notarization Steps

```bash
# 1. Create DMG from signed app
hdiutil create -volname "ACCID" \
  -srcfolder ACCID.app \
  -ov -format UDZO \
  ACCID.dmg

# 2. Sign the DMG
codesign --sign "Developer ID Application: Your Name (TEAMID)" \
  ACCID.dmg

# 3. Submit to Apple for notarization
xcrun notarytool submit ACCID.dmg \
  --apple-id your@email.com \
  --team-id TEAMID \
  --password xxxx-xxxx-xxxx-xxxx \
  --wait

# Takes 2-15 minutes
# Output will show: "status: Accepted" or "status: Invalid"

# 4. Staple the ticket to DMG
xcrun stapler staple ACCID.dmg

# 5. Verify notarization
xcrun stapler validate ACCID.dmg
# Should say: "The validate action worked!"

# 6. Check the app inside DMG
open ACCID.dmg
spctl -a -vvv /Volumes/ACCID/ACCID.app
# Should show: "accepted" and "source=Notarized Developer ID"
```

### If Notarization Fails

```bash
# Get detailed failure info
xcrun notarytool log SUBMISSION_ID \
  --apple-id your@email.com \
  --team-id TEAMID \
  --password xxxx-xxxx-xxxx-xxxx
```

**Common rejection reasons:**
- App not properly signed
- Using deprecated APIs
- Hardened runtime issues
- Missing entitlements

---

## Common Issues & Solutions {#troubleshooting}

### App Won't Launch When Double-Clicked

**Symptom:** Terminal launch works, double-click does nothing

**Cause:** `console=True` in ACCID.spec

**Fix:**
```python
# In ACCID.spec
exe = EXE(
    ...
    console=False,  # Change to False
    ...
)
```

### "Failed to load Python shared library"

**Symptom:** Error about missing Python framework

**Cause:** Using onedir mode incorrectly, or paths wrong

**Fix:** Use onefile mode - put `a.binaries` and `a.datas` inside `EXE()`

### "Directory '/static' does not exist"

**Symptom:** App crashes looking for templates or static files

**Cause:** Missing `sys._MEIPASS` path fix

**Fix:**
```python
def get_code_root() -> Path:
    if getattr(sys, 'frozen', False):
        return Path(sys._MEIPASS)  # Critical!
    else:
        return Path(__file__).parent
```

### Browser Doesn't Auto-Open

**Symptom:** App starts but browser doesn't open

**Cause:** Need to explicitly open browser from launcher

**Fix:** Add to launcher script:
```bash
(sleep 3 && /usr/bin/open "http://localhost:9847") &
"$DIR/ACCID_bin" "$@"
```

### App Size is Huge (>200MB)

**Normal!** Includes:
- Python runtime (~50MB)
- All dependencies
- Your app code and resources

**To reduce size:**
- Enable UPX compression: `upx=True`
- Exclude unnecessary packages
- Use onefile mode (compressed)

### "Cannot verify developer" on Other Macs

**Cause:** App not notarized

**Fix:** Complete notarization process (see above)

### Build Works on Your Mac, Fails on Others

**Cause:** Hardcoded paths or missing notarization

**Checklist:**
- [ ] Using `sys._MEIPASS` for all paths
- [ ] No absolute paths in code
- [ ] App is signed
- [ ] App is notarized
- [ ] Tested on clean Mac

---

## Quick Reference Checklist

### Development
- [ ] app.py uses `sys._MEIPASS` for paths
- [ ] requirements.txt includes `pyinstaller>=6.16.0`
- [ ] ACCID.spec configured with `console=False`
- [ ] AppIcon.icns present

### Building
- [ ] `pyinstaller ACCID.spec --clean` succeeds
- [ ] Executable in dist/ folder
- [ ] .app bundle created with proper structure
- [ ] Info.plist and icon added
- [ ] Launcher script executable (`chmod +x`)

### Testing
- [ ] Launches from terminal
- [ ] Double-click launch works
- [ ] Browser auto-opens
- [ ] Icon appears in dock
- [ ] Works in /Applications folder

### Distribution
- [ ] App signed with Developer ID
- [ ] Signature verified
- [ ] DMG created and signed
- [ ] Submitted for notarization
- [ ] Notarization accepted
- [ ] Ticket stapled to DMG
- [ ] Tested on another Mac

---

## Resources

- [PyInstaller Documentation](https://pyinstaller.org/)
- [Apple Developer Program](https://developer.apple.com/)
- [Code Signing Guide](https://developer.apple.com/support/code-signing/)
- [Notarization Guide](https://developer.apple.com/documentation/security/notarizing_macos_software_before_distribution)

---

*This guide documents the build process used for ACCID v1.0.0*
