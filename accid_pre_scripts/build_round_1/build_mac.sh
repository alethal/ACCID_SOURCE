#!/bin/bash
# ACCID Mac Build & Launcher Creation - ONE SCRIPT DOES IT ALL

set -e  # Exit on any error

echo "Building ACCID for Mac..."
cd "$(dirname "$0")/.."

# Activate venv where pyinstaller is installed
if [ -d ".venv" ]; then
    echo "Activating virtual environment..."
    source .venv/bin/activate
fi

# Build the executable
echo "Running PyInstaller..."
python3 build_executable.py

# Create proper .app bundle
echo "Creating Mac .app bundle..."
APP_NAME="_Mac_User_START_HERE.app"
rm -rf "$APP_NAME"
mkdir -p "$APP_NAME/Contents/MacOS"
mkdir -p "$APP_NAME/Contents/Resources"

# Create the launcher script
cat > "$APP_NAME/Contents/MacOS/launch" << 'EOF'
#!/bin/bash

# ============================================
# QUARANTINE CLEARING - MUST BE FIRST
# Prevents Mac translocation issues
# ============================================
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
APP_BUNDLE="$(cd "$SCRIPT_DIR/.." && pwd)"
CONTAINER_DIR="$(cd "$APP_BUNDLE/.." && pwd)"

if /usr/bin/xattr -p com.apple.quarantine "$APP_BUNDLE" >/dev/null 2>&1; then
  /usr/bin/xattr -dr com.apple.quarantine "$APP_BUNDLE" "$CONTAINER_DIR" || true
  /usr/bin/osascript -e 'display dialog "Security flags cleared.\nPlease reopen the app." buttons {"OK"} default button 1 with title "ACCID Starter"'
  exit 0
fi

# ============================================
# NORMAL STARTUP
# ============================================
# Get ACCID root directory (where templates/ and static/ are)
ACCID_ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"

# CRITICAL: cd here so PyInstaller executable finds templates/ and static/
cd "$ACCID_ROOT"

echo "ACCID working directory: $(pwd)"

# Remove quarantine
xattr -dr com.apple.quarantine "executables/mac/ACCID/ACCID" 2>/dev/null || true
chmod +x "executables/mac/ACCID/ACCID"

# Launch from correct directory
echo "Starting ACCID..."
"./executables/mac/ACCID/ACCID" &

sleep 2
open "http://localhost:9847"

echo "ACCID is running!"
echo "Browser should open automatically"
echo "Press Ctrl+C in this window to stop ACCID"
wait
EOF

chmod +x "$APP_NAME/Contents/MacOS/launch"

# Create Info.plist with version and copyright
cat > "$APP_NAME/Contents/Info.plist" << 'EOF'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>CFBundleExecutable</key>
    <string>launch</string>
    <key>CFBundleName</key>
    <string>ACCID</string>
    <key>CFBundleDisplayName</key>
    <string>ACCID Launcher</string>
    <key>CFBundleIdentifier</key>
    <string>com.spiffymagic.accid</string>
    <key>CFBundleVersion</key>
    <string>1.0.0</string>
    <key>CFBundleShortVersionString</key>
    <string>1.0.0</string>
    <key>CFBundlePackageType</key>
    <string>APPL</string>
    <key>LSMinimumSystemVersion</key>
    <string>10.13</string>
    <key>NSHumanReadableCopyright</key>
    <string>© 2025 SpiffyMagic. All rights reserved.</string>
</dict>
</plist>
EOF

echo ""
echo "Build complete!"
echo "Executable: executables/mac/ACCID/ACCID"
echo "Launcher: $APP_NAME"
echo ""
echo "To test: open $APP_NAME"