# ACCID Unified Build System

## The Problem You Had
- Multiple folders (platform_builds, user_launchers)
- Multiple steps (build, then create launcher)
- Folder hopping bullshit
- eGPU + tablet + Bluetooth keyboard hell

## The Solution
**ONE script per platform. Does EVERYTHING.**

```
ACCID_SINGLE/
└── build/
    ├── build_mac.sh          ← Run this on Mac
    ├── build_windows.bat     ← Run this on Windows
    └── build_linux.sh        ← Run this on Linux
```

## Usage

### Mac:
```bash
cd ACCID_SINGLE/build
./build_mac.sh
# Test: cd .. && ./_MacOs_User_START_HERE.app.sh
```

### Windows:
```batch
cd ACCID_SINGLE\build
build_windows.bat
REM Test: cd .. && _Windows_User_START_HERE.bat
```

### Linux:
```bash
cd ACCID_SINGLE/build
./build_linux.sh
# Test: cd .. && ./_Linux_User_START_HERE.sh
```

## What Each Script Does

1. **Builds the PyInstaller executable** for that platform
2. **Creates the launcher** at root level
3. **Sets all permissions** correctly
4. **Tells you how to test it**

## Output Structure

```
ACCID_SINGLE/
├── _MacOs_User_START_HERE.app.sh      ← Mac launcher
├── _Windows_User_START_HERE.bat       ← Windows launcher
├── _Linux_User_START_HERE.sh          ← Linux launcher
├── executables/
│   ├── mac/ACCID/ACCID                ← Mac executable
│   ├── windows/ACCID/ACCID.exe        ← Windows executable
│   └── linux/ACCID/ACCID              ← Linux executable
└── build/
    └── [these scripts]
```

## Sync to Distribution

When ready to distribute:
1. Run your sync script to copy to ACCID_Distribution/
2. Sign the Mac .app (only needed once)
3. Ship it

## Why This Works

**No folder hopping**
**No multi-step bullshit**
**One command = everything done**
**Simple beats clean when you're fighting hardware**

---

Made by someone who gets that "clean architecture" doesn't matter when you're using a tablet as a second screen with a Mac keyboard on a PC with an eGPU on a 3-foot Thunderbolt cable. 🤘
