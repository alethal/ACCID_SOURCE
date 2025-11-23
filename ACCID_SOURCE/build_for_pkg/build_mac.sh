#!/bin/bash
# ACCID Mac Build & Distribution

set -e  # Exit on any error

echo "🍎 Building ACCID for Mac..."
cd "$(dirname "$0")/.."

# Activate venv where pyinstaller is installed
if [ -d ".venv" ]; then
    echo "📦 Activating virtual environment..."
    source .venv/bin/activate
fi

# Build the executable with PyInstaller
echo "🔨 Running PyInstaller..."
pyinstaller ACCID.spec

# Check if build succeeded
if [ ! -f "dist/ACCID/ACCID" ]; then
    echo "❌ Build failed - executable not found!"
    exit 1
fi

# Create the .app bundle structure
echo "📱 Creating ACCID.app bundle..."
APP_NAME="ACCID.app"
rm -rf "$APP_NAME"
mkdir -p "$APP_NAME/Contents/MacOS"
mkdir -p "$APP_NAME/Contents/Resources"

# Copy the entire PyInstaller output into the .app
echo "📋 Copying executable bundle..."
cp -R dist/ACCID/* "$APP_NAME/Contents/MacOS/"

# Create the launcher script that will be the executable
cat > "$APP_NAME/Contents/MacOS/ACCID_Launcher" << 'EOF'
#!/bin/bash
# ACCID Launcher - Runs the PyInstaller executable

# Get the directory where this script is (inside .app/Contents/MacOS)
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

# Remove quarantine attribute if present
xattr -dr com.apple.quarantine "$SCRIPT_DIR/ACCID" 2>/dev/null || true

# Make sure executable has permissions
chmod +x "$SCRIPT_DIR/ACCID"

# Launch ACCID from within the .app bundle
echo "🚀 Starting ACCID..."
"$SCRIPT_DIR/ACCID" &

# Wait for server to start
sleep 2

# Open browser
open "http://localhost:9847"

echo "✅ ACCID is running!"
echo "🌐 Browser should open automatically"
echo "⚠️  Press Ctrl+C to stop ACCID"

# Keep script running
wait
EOF

chmod +x "$APP_NAME/Contents/MacOS/ACCID_Launcher"

# Create Info.plist
cat > "$APP_NAME/Contents/Info.plist" << 'EOF'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>CFBundleExecutable</key>
    <string>ACCID_Launcher</string>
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
echo "✅ Build complete!"
echo "📦 App bundle: $APP_NAME"
echo ""
echo "🧪 To test:"
echo "   open $APP_NAME"
echo ""
echo "📦 To distribute:"
echo "   1. Test the .app locally first"
echo "   2. Sign it: codesign --deep --force --sign 'Developer ID' $APP_NAME"
echo "   3. Create DMG or notarize"