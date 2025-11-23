# Creating Executables (gneraly only ahve to do once)

## Process:

**This is a reusable template system. For any future Python app you want to distribute:**

  1. Drop in these platform_builds/ folders
  2. Adjust paths in the scripts for your app name
  3. Build on each platform
  4. Sync to distribution
  5. Ship it! 🚀

````
  📁 Final Platform Build Structure:

  ACCID_SINGLE/
  ├── build_executable.py (shared PyInstaller script)
  └── platform_builds/
      ├── build_mac_executable.sh ← Builds Mac PyInstaller bundle
      ├── build_windows_executable.bat ← Builds Windows .exe
      ├── build_linux_executable.sh ← Builds Linux binary
      └── user_launchers/
          ├── create_macos_launcher.sh ← Creates _MACos_User_START_HERE.app
          ├── create_windows_launcher.bat ← Creates _Windows_User_START_HERE.bat
          └── create_linux_launcher.sh ← Creates _Linux_User_START_HERE.sh

  🎯 How It Works:

  Step 1: Build Executables (on each platform)
  - Mac: ./platform_builds/build_mac_executable.sh → executables/mac/ACCID/
  - Windows: platform_builds\build_windows_executable.bat → executables\windows\ACCID\
  - Linux: ./platform_builds/build_linux_executable.sh → executables/linux/ACCID/

  Step 2: Create User Launchers (on each platform)
  - Mac: ./platform_builds/user_launchers/create_macos_launcher.sh → _MACos_User_START_HERE.app
  - Windows: platform_builds\user_launchers\create_windows_launcher.bat → _Windows_User_START_HERE.bat
  - Linux: ./platform_builds/user_launchers/create_linux_launcher.sh → _Linux_User_START_HERE.sh

  All user launchers go in the Distribution root, and they call the executables in their respective executables/
  folders! 🚀
````





    1. Copy ACCID_SINGLE folder to each platform (Windows PC, Linux machine)
    2. On Mac
         1. platform_builds/create_mac_app.sh

    3. On Windows:
    - Double-click create_windows_executable.bat
    - Wait for build
    - Copy executables/windows/ back to Mac
    4. On Linux:
    - Run ./create_linux_executable.sh
    - Wait for build
    - Copy executables/linux/ back to Mac
    5. Then run your sync script to copy all three executables to Distribution!

  All three scripts use the same build_executable.py - just platform-specific wrappers! 🚀
