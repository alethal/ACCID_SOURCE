# ACCID Build System - Unified Approach

**All platforms now use the same simple build system.**

## Prerequisites

1. Clean ACCID folder with:
   - app.py (with sys._MEIPASS path fix)
   - requirements.txt (with pyinstaller>=6.15.0)
   - ACCID.spec
   - templates/
   - static/
   - AppIcon.icns (Mac)
   - AppIcon.ico (Windows)
   - AppIcon.png (Linux)

## How It Works

Each platform:
1. Creates fresh venv
2. Installs dependencies from requirements.txt
3. Calls PyInstaller with ACCID.spec
4. Creates onefile executable (everything bundled)
5. Outputs to dist/

**No wrapper scripts, no build_executable.py, no confusion.**

## Build Commands

### Mac
```bash
cd /path/to/ACCID
./build_for_dmg.sh
```
**Output:** `ACCID.app` (self-contained Mac application)

### Windows
```batch
cd C:\path\to\ACCID
build_for_windows.bat
```
**Output:** `dist\ACCID.exe` (self-contained Windows executable)

### Linux
```bash
cd /path/to/ACCID
./build_for_linux.sh
```
**Output:** `dist/ACCID` (self-contained Linux binary)

## What Gets Bundled

- Python runtime
- All dependencies from requirements.txt
- templates/ folder
- static/ folder
- Platform-specific icon

**Users get a single executable that "just works" - no Python installation needed.**

## Testing

### Mac
```bash
open ACCID.app
# OR
./ACCID.app/Contents/MacOS/ACCID
```

### Windows
```batch
dist\ACCID.exe
```

### Linux
```bash
./dist/ACCID
```

**All should:**
1. Start server on port 9847
2. Auto-open browser to localhost:9847
3. Create data in ~/Library/Application Support/ACCID (Mac) or equivalent

## Distribution

### Mac
1. Sign: `codesign --deep --force --sign "Developer ID Application: Your Name" ACCID.app`
2. Create DMG: `hdiutil create -volname ACCID -srcfolder ACCID.app -ov -format UDZO ACCID.dmg`
3. Notarize & staple

#### EXTRA MAC STEPS

4. /Volumes/SpiffyMagic/ACCID_MANAGEMENT/accid_pre_scripts/4a_sign_scripts_also_dmg_mac.sh

5. **Sign the `.app`**: Only sign the final cleaned `.app` bundle.

6. **Build your DMG**: Package only the `.app` and any minimal docs/readme.\

   1. ````shell
      Next: Mac Signing & DMG Creation
      Step 1: Copy to /Applications and test
      bashcp -R ACCID.app /Applications/
      open /Applications/ACCID.app
      This tests the "real user" experience.
      FINDING CERTS
      security find-identity -v -p codesigning
      ```
      This will list all your signing certificates. Look for one that says:
      ```
      "Developer ID Application: Shawn Palmer (XXXXXXXXXX)"
      
      # Remove extended attributes and .DS_Store files
      xattr -cr ACCID.app
      find ACCID.app -name ".DS_Store" -delete
      
      # Now sign
      codesign --deep --force --sign "Developer ID Application: Shawn Palmer (2SN54V9RU9)" \
        --options runtime \
        ACCID.app
      
      once you get a YES (which is no reaponse)
      
      Step 2: Sign the .app
      bash codesign --deep --force --sign "Developer ID Installer: Shawn Palmer (2SN54V9RU9)" --options runtime  ACCID.app
      Step 3: Verify signature
      bash codesign -vvv --deep --strict ACCID.app
      spctl -a -vvv ACCID.app
      
      (soujd see accepted / satiffies)
      
      Step 4: Create DMG
      # 1. Create DMG from signed app
      hdiutil create -volname "ACCID" -srcfolder ACCID.app -ov -format UDZO ACCID.dmg
      
      # 2. Sign the DMG
      codesign --sign "Developer ID Application: Shawn Palmer (2SN54V9RU9)" ACCID.dmg
      
      # 3. Submit for notarization (Apple's servers check it)
      xcrun notarytool submit ACCID.dmg \
        --apple-id apple@shawneee.com \
        --team-id 2SN54V9RU9 \
        --wait
      
      YOU MAY BE ASKED TO LOGIN TO APPLE ACCOUNT - thss PW they want is not yojurs but a specific app password hoj created. you can enter it htat way OR include it in the notarization
      --password "xxxx-xxxx-xxxx-xxxx"
      
      you should see accepted 
      
      # 4. Staple the ticket to DMG
      xcrun stapler staple ACCID.dmg
      
      should say vaidate acrtion worked
      
      Then verify it's fully notarized:
      bash spctl -a -vvv ACCID.dmg
      
      Final Test - Verify the App Inside
      bash# Mount DMG
      open ACCID.dmg
      
      # Check the app
      spctl -a -vvv /Volumes/ACCID/ACCID.app
      
      ````

7. **Notarize/Distribute.**

* Mac users get DMG/APP
* Windows users get ZIP/Installer
* Linux users get tar.gz (or optional .deb/.rpm)

### Windows
1. Create ZIP: Compress dist\ACCID.exe
2. Optional: Create installer with Inno Setup

### Linux
1. Create archive: `tar -czf ACCID_Linux.tar.gz -C dist ACCID`
2. Optional: Create .deb or .rpm

## Troubleshooting

**"pyinstaller: command not found"**
- Make sure requirements.txt includes `pyinstaller>=6.15.0`

**"Failed to load Python shared library"**
- You're using onedir instead of onefile
- Check ACCID.spec has all `a.binaries` and `a.datas` in EXE()

**"Directory '/static' does not exist"**
- app.py needs sys._MEIPASS path fix
- Check that get_code_root() returns Path(sys._MEIPASS) when frozen

## File Sizes (Approximate)

- Mac: 179 MB (compressed onefile)
- Windows: ~150-200 MB (onefile)
- Linux: ~150-200 MB (onefile)

All include full Python runtime + dependencies.

---

**Last Updated:** November 2025  
**Status:** Mac tested and working ✅  
**Next:** Test Windows and Linux builds
