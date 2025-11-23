# PyInstaller & Mac Development Glossary

**Terms you'll encounter when building distributable applications**

---

## PyInstaller Concepts

### Frozen
**What it means:** Your Python code compiled into an executable

**Example:** 
```python
if getattr(sys, 'frozen', False):
    print("Running as executable")
else:
    print("Running as .py script")
```

**Why it matters:** Code behaves differently when frozen (paths, imports, etc.)

---

### sys._MEIPASS
**What it is:** Temporary directory where PyInstaller extracts your app

**Example path:** `/tmp/_MEI123456/`

**Why it matters:** Your app needs this to find bundled files (templates, static, etc.)

**Usage:**
```python
if getattr(sys, 'frozen', False):
    base_path = sys._MEIPASS  # Use this!
```

---

### Onefile Mode
**What it is:** Everything packed into a single executable

**Structure:**
```
MyApp  (170MB single file)
```

**Pros:**
- Clean distribution
- Single file to manage
- UPX compressed

**Cons:**
- Slower first launch (unpacks to temp)
- Larger file size
- Harder to debug

**When to use:** Final distribution to end users

---

### Onedir Mode
**What it is:** Executable + folder of dependencies

**Structure:**
```
MyApp/
├── MyApp (executable, 5MB)
└── _internal/
    ├── Python runtime
    └── Libraries (~150MB uncompressed)
```

**Pros:**
- Faster startup
- Easier debugging
- Can see what's included

**Cons:**
- Multiple files
- Takes more space
- Users might delete _internal by mistake

**When to use:** Development, testing, or when users need access to resources

---

### .spec File
**What it is:** PyInstaller configuration file

**Purpose:** Defines what to bundle, how to bundle it, and with what settings

**Example:**
```python
a = Analysis(['app.py'], datas=[('templates', 'templates')])
exe = EXE(a.scripts, a.binaries, name='MyApp', console=False)
```

**Why it matters:** 
- Reproducible builds
- Version control friendly
- Better than CLI arguments

---

### Hidden Imports
**What they are:** Python modules PyInstaller can't auto-detect

**Why they're needed:** 
- Dynamic imports (`importlib`)
- Plugin systems
- Conditional imports

**How to add:**
```python
# In .spec file
hiddenimports=['my_module', 'another_module']

# Or CLI
pyinstaller --hidden-import=my_module app.py
```

---

### UPX
**What it is:** Executable compression tool

**Effect:** Reduces file size by ~40%

**Trade-off:** Slightly slower startup (decompression time)

**Usage:**
```python
# In .spec
exe = EXE(..., upx=True)
```

**Note:** Some antivirus software flags UPX-compressed files as suspicious

---

### Bootloader
**What it is:** Small C program that launches your Python code

**What it does:**
1. Extracts bundled files to temp
2. Sets up Python environment
3. Runs your main script
4. Cleans up on exit

**Why you care:** Sometimes needs signing separately on macOS

---

### Runtime Hooks
**What they are:** Scripts that run before your main app

**Use cases:**
- Set environment variables
- Patch libraries
- Initialize systems

**Example:**
```python
# runtime_hook.py
import os
os.environ['MY_VAR'] = 'value'
```

---

## macOS Concepts

### .app Bundle
**What it is:** Folder that looks like a single app icon

**Structure:**
```
MyApp.app/
└── Contents/
    ├── MacOS/
    │   └── MyApp (executable)
    ├── Resources/
    │   └── AppIcon.icns
    └── Info.plist
```

**Why it matters:** Required structure for macOS applications

**How to view:** Right-click app → "Show Package Contents"

---

### Info.plist
**What it is:** XML file with app metadata

**Contains:**
- App name and version
- Bundle identifier (com.company.app)
- Icon file name
- Minimum macOS version
- Executable name

**Why it matters:** macOS uses this to display and run your app

**Example:**
```xml
<key>CFBundleExecutable</key>
<string>MyApp</string>
<key>CFBundleIconFile</key>
<string>AppIcon.icns</string>
```

---

### Code Signing
**What it is:** Cryptographic signature proving app's origin

**Purpose:**
- Verifies app came from you
- Proves app hasn't been tampered with
- Required for distribution

**Command:**
```bash
codesign --sign "Developer ID Application: Name" MyApp.app
```

**Result:** macOS recognizes app as from verified developer

---

### Developer ID
**What it is:** Apple-issued certificate for distributing outside Mac App Store

**Requirements:**
- $99/year Apple Developer Program membership
- Identity verification

**Types:**
- **Application:** Signs .app bundles and executables
- **Installer:** Signs .pkg installers (different!)

**How to get:** developer.apple.com → Certificates

---

### Notarization
**What it is:** Apple scans your app for malware in the cloud

**Process:**
1. Upload signed app to Apple
2. Apple scans for malware/issues
3. Apple returns "ticket" (approval)
4. You "staple" ticket to app

**Result:** macOS fully trusts app on all Macs

**Time:** Usually 2-15 minutes

**Command:**
```bash
xcrun notarytool submit MyApp.dmg \
  --apple-id email@example.com \
  --team-id TEAMID \
  --wait
```

---

### Quarantine
**What it is:** Security flag macOS adds to downloaded files

**Effect:** App shows "cannot be opened because it is from unidentified developer"

**Workaround in launcher:**
```bash
xattr -dr com.apple.quarantine MyApp.app
```

**Proper solution:** Code signing + notarization

---

### Gatekeeper
**What it is:** macOS security system that checks app signatures

**What it checks:**
- Valid Developer ID signature
- Notarization status
- Quarantine flags

**Command to check:**
```bash
spctl -a -vvv MyApp.app
```

**Results:**
- `accepted` + `Notarized Developer ID` = ✅ Good
- `rejected` = ❌ Won't run on other Macs

---

### Hardened Runtime
**What it is:** Security setting required for notarization

**What it does:**
- Restricts app capabilities
- Prevents code injection
- Limits access to system resources

**How to enable:**
```bash
codesign --options runtime MyApp.app
```

---

### App-Specific Password
**What it is:** Special password for command-line tools

**Why it exists:** Can't use Apple ID password from terminal

**How to create:**
1. Go to appleid.apple.com
2. Security → App-Specific Passwords
3. Generate new password
4. **Save it!** (can't view again)

**Usage:**
```bash
xcrun notarytool submit ... --password xxxx-xxxx-xxxx-xxxx
```

---

### DMG
**What it is:** Disk image file (like a virtual disk)

**Purpose:** Standard macOS distribution format

**Contains:** Your .app bundle

**User experience:**
1. Download DMG
2. Double-click to mount
3. Drag app to Applications
4. Eject DMG

**Create:**
```bash
hdiutil create -volname "MyApp" \
  -srcfolder MyApp.app \
  -format UDZO \
  MyApp.dmg
```

---

### Stapling
**What it is:** Attaching notarization ticket to your app/DMG

**Why it matters:** 
- Allows offline verification
- Faster launches
- Better user experience

**Command:**
```bash
xcrun stapler staple MyApp.dmg
```

**Verify:**
```bash
xcrun stapler validate MyApp.dmg
```

---

### Team ID
**What it is:** Unique identifier for your Apple Developer account

**Format:** 10 characters (e.g., `2SN54V9RU9`)

**Find it:**
```bash
security find-identity -v -p codesigning
# Shows: Developer ID Application: Name (TEAM_ID)
```

**Used for:** Code signing, notarization

---

## Path Concepts

### Working Directory (cwd)
**What it is:** Directory where program was launched from

**Python:**
```python
Path.cwd()  # ❌ Don't use for finding app files!
```

**Problem:** Changes based on how user launches app
- Terminal: `/Users/name/`
- Finder: `/`
- Different every time!

---

### __file__
**What it is:** Path to current Python file

**Python:**
```python
Path(__file__).parent  # Works for scripts
```

**Problem:** Doesn't exist when frozen!

**Solution:**
```python
if getattr(sys, 'frozen', False):
    base = Path(sys._MEIPASS)
else:
    base = Path(__file__).parent
```

---

### Absolute vs Relative Paths
**Absolute:** Full path from root
```python
/Users/name/Documents/myfile.txt
```

**Relative:** Path from current location
```python
../Documents/myfile.txt
```

**For bundled files:** Always use `sys._MEIPASS` + relative path

---

## File Formats

### .icns
**What it is:** macOS icon file

**Contains:** Multiple resolutions (16x16 to 1024x1024)

**Create from PNG:**
```bash
# Using iconutil (macOS built-in)
mkdir MyIcon.iconset
# Add various sizes: icon_16x16.png, icon_32x32.png, etc.
iconutil -c icns MyIcon.iconset
```

**Or use:** Icon generators online

---

### .ico
**What it is:** Windows icon file

**Contains:** Multiple resolutions

**Create from PNG:** Use online converter or ImageMagick

---

### .desktop (Linux)
**What it is:** Linux application launcher file

**Example:**
```ini
[Desktop Entry]
Type=Application
Name=MyApp
Exec=/path/to/myapp
Icon=/path/to/icon.png
```

---

## Build Terms

### Clean Build
**What it means:** Delete all cached files before building

**Why:** Ensures changes are included, fixes weird bugs

**Command:**
```bash
pyinstaller --clean MyApp.spec
```

**Or manually:**
```bash
rm -rf build/ dist/
```

---

### Build Artifacts
**What they are:** Files generated during build

**Examples:**
- `build/` folder (cache)
- `dist/` folder (output)
- `*.spec` files
- Logs

**Git:** Add to `.gitignore`

---

### venv (Virtual Environment)
**What it is:** Isolated Python environment

**Why use:**
- Separate dependencies per project
- Reproducible builds
- Clean slate

**Create:**
```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

---

## Error Terms

### "cannot be opened because it is from an unidentified developer"
**Cause:** Not code signed

**Fix:** Sign with Developer ID

---

### "app is damaged and can't be opened"
**Cause:** Quarantine flag or unsigned

**Quick fix:**
```bash
xattr -cr MyApp.app
```

**Real fix:** Code sign + notarize

---

### "resource fork, Finder information, or similar detritus not allowed"
**Cause:** macOS metadata in app bundle

**Fix:**
```bash
xattr -cr MyApp.app
find MyApp.app -name ".DS_Store" -delete
```

---

### "User interaction is not allowed"
**Cause:** Keychain locked

**Fix:**
```bash
security unlock-keychain
```

---

## Quick Reference

### Check If Frozen
```python
getattr(sys, 'frozen', False)
```

### Get Base Path
```python
Path(sys._MEIPASS) if frozen else Path(__file__).parent
```

### Find Certificate
```bash
security find-identity -v -p codesigning
```

### Sign App
```bash
codesign --deep --force --sign "Developer ID Application: Name" \
  --options runtime MyApp.app
```

### Verify Signature
```bash
codesign -vvv --deep --strict MyApp.app
spctl -a -vvv MyApp.app
```

### Submit for Notarization
```bash
xcrun notarytool submit MyApp.dmg \
  --apple-id email \
  --team-id TEAMID \
  --password xxxx \
  --wait
```

### Staple Ticket
```bash
xcrun stapler staple MyApp.dmg
```

---

*This glossary covers terms used in ACCID's build process*
