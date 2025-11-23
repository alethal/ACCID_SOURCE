# ACCID Build Checklist

**Use this when building fresh executables for distribution.**

## Pre-Build Checklist

- [ ] Clean ACCID folder synced from ACCID_SOURCE
- [ ] requirements.txt includes `pyinstaller>=6.15.0`
- [ ] app.py has `sys._MEIPASS` path fix in get_code_root()
- [ ] ACCID.spec present
- [ ] Icons present (AppIcon.icns, AppIcon.ico, AppIcon.png)
- [ ] templates/ and static/ folders present

## Mac Build

- [ ] Run: `./build_for_dmg.sh`
- [ ] Test: Double-click `ACCID.app`
- [ ] Verify: Browser opens to localhost:9847
- [ ] Test: Copy to /Applications and run again
- [ ] Sign: `codesign --deep --force --sign "Developer ID" ACCID.app`
- [ ] DMG: `hdiutil create -volname ACCID -srcfolder ACCID.app -ov -format UDZO ACCID.dmg`
- [ ] Notarize: `xcrun notarytool submit ACCID.dmg ...`
- [ ] Staple: `xcrun stapler staple ACCID.dmg`

## Windows Build (on Windows machine)

- [ ] Run: `build_for_windows.bat`
- [ ] Test: `dist\ACCID.exe`
- [ ] Verify: Browser opens to localhost:9847
- [ ] Create ZIP: Compress dist\ACCID.exe

## Linux Build (on Linux machine)

- [ ] Run: `./build_for_linux.sh`
- [ ] Test: `./dist/ACCID`
- [ ] Verify: Browser opens to localhost:9847
- [ ] Create archive: `tar -czf ACCID_Linux.tar.gz -C dist ACCID`

## Distribution Checklist

- [ ] Mac: ACCID.dmg (signed & notarized)
- [ ] Windows: ACCID_Windows.zip
- [ ] Linux: ACCID_Linux.tar.gz
- [ ] All tested on clean machines
- [ ] Version numbers updated in code
- [ ] Release notes written

## If Something Breaks

**"It worked last time but not now"**
1. Check if Python version changed (we use 3.14+)
2. Check if PyInstaller version changed (we use 6.16.0+)
3. Check /tmp/accid_launcher.log (Mac) for errors

**"Silent failure on double-click"**
1. Run from terminal to see errors
2. Check paths in app.py (sys._MEIPASS)
3. Verify ACCID.spec has console=False

**"Import errors"**
1. Check requirements.txt is complete
2. Add missing modules to hiddenimports in ACCID.spec

---

**Remember:** All platforms now use THE SAME onefile approach. No special cases, no wrapper scripts.
