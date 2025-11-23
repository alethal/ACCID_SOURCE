#!/bin/bash
# ACCID Mac Build for DMG Distribution
# Location: ACCID_SOURCE/build_for_dmg.sh
#
# This uses ACCID.spec which bundles templates/static INTO the executable
# Creates a self-contained .app ready for /Applications

set -e

echo "🍎 Building ACCID for Mac DMG Distribution"
echo "==========================================="

# If old venv - remove
if [ -d ".venv" ]; then
    rm -rf .venv
    echo "📦 Removing Venv"
fi

# Clean old builds
echo "🧹 Cleaning old builds..."
rm -rf dist/ build/ ACCID.app

# Create new venv
python3 -m venv .venv
source .venv/bin/activate

# Install only reeuired build tools
pip install -r requirements.txt

# Build with PyInstaller using ACCID.spec
echo "🔨 Running PyInstaller with ACCID.spec..."
echo "   (This bundles templates/ and static/ into the executable)"
pyinstaller ACCID.spec --clean --noconfirm

# Verify build
if [ ! -f "dist/ACCID/ACCID" ]; then
    echo "❌ Build failed - executable not found!"
    exit 1
fi

echo "✅ PyInstaller build complete"

APP_NAME="ACCID.app"
echo "📱 Creating ACCID.app bundle..."

mkdir -p "$APP_NAME/Contents/MacOS"
mkdir -p "$APP_NAME/Contents/Resources"

# Copy PyInstaller output into .app bundle
cp -R dist/ACCID/* "$APP_NAME/Contents/MacOS/"

# Move binary aside, make room for launcher
mv "$APP_NAME/Contents/MacOS/ACCID" "$APP_NAME/Contents/MacOS/ACCID_bin"

# Write anti-quarantine launcher
cat > "$APP_NAME/Contents/MacOS/ACCID" <<'EOF'
#!/bin/zsh
set -euo pipefail
APP_BUNDLE="$(cd -- "$(dirname -- "$0")/.." && pwd)"
CONTAINER_DIR="$(cd -- "$APP_BUNDLE/.." && pwd)"
if /usr/bin/xattr -p com.apple.quarantine "$APP_BUNDLE" >/dev/null 2>&1; then
  /usr/bin/xattr -dr com.apple.quarantine "$APP_BUNDLE" "$CONTAINER_DIR" || true
  /usr/bin/osascript -e 'display dialog "Security flags cleared.\nPlease reopen the app." buttons {"OK"} default button 1 with title "ACCID Starter"'
  exit 0
fi
"$APP_BUNDLE/Contents/MacOS/ACCID_bin" "$@"
EOF

chmod +x "$APP_NAME/Contents/MacOS/ACCID"   # ONLY on your final launcher script

# Write Info.plist (with CFBundleExecutable = ACCID, NOT ACCID_Launcher)
cat > "$APP_NAME/Contents/Info.plist" << 'EOF'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>CFBundleExecutable</key>
    <string>ACCID</string>
    <key>CFBundleName</key>
    <string>ACCID</string>
    <key>CFBundleDisplayName</key>
    <string>ACCID</string>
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
    <key>NSHighResolutionCapable</key>
    <true/>
    <key>NSHumanReadableCopyright</key>
    <string>© 2025 SpiffyMagic. All rights reserved.</string>
</dict>
</plist>
EOF

echo ""
echo "✅ BUILD COMPLETE!"
echo "===================="
echo ""
echo "📦 Self-contained .app created: $APP_NAME"
echo ""
echo "🧪 TO TEST:"
echo "   open ACCID.app"
echo ""
echo "   Check console output for:"
echo "   • CODE ROOT should be inside .app bundle"
echo "   • DATA ROOT should be ~/Library/Application Support/ACCID"
echo ""
echo "📦 TO DISTRIBUTE:"
echo "   1. Test locally first"
echo "   2. Copy to /Applications and test"
echo "   3. Sign: codesign --deep --force --sign 'Developer ID Application: Your Name' ACCID.app"
echo "   4. Create DMG: hdiutil create -volname ACCID -srcfolder ACCID.app -ov -format UDZO ACCID.dmg"
echo ""