#!/bin/bash
set -euo pipefail

# ============================================================================
# ACCID.app Bundle Creator
# Creates a minimal, signable macOS .app bundle
# ============================================================================

APP_NAME="ACCID"
BUNDLE_ID="com.accid.app"           # Change this if you have your own domain
VERSION="1.0.0"

echo ""
echo "========================================================================"
echo "Creating ${APP_NAME}.app Bundle"
echo "========================================================================"
echo ""

# Remove old bundle if it exists
if [[ -d "${APP_NAME}.app" ]]; then
    echo "🧹 Removing old ${APP_NAME}.app..."
    rm -rf "${APP_NAME}.app"
fi

# Create bundle structure
echo "📁 Creating bundle structure..."
mkdir -p "${APP_NAME}.app/Contents/MacOS"
mkdir -p "${APP_NAME}.app/Contents/Resources"

# ============================================================================
# Create the minimal launcher script
# ============================================================================
echo "📝 Creating launcher script..."

cat > "${APP_NAME}.app/Contents/MacOS/${APP_NAME}" << 'EOF'
#!/bin/bash
set -euo pipefail

# This script is at: ACCID.app/Contents/MacOS/ACCID
# Need to go up 3 levels to reach ACCID_SINGLE/ (or ACCID/ after rename)
# ACCID.app/Contents/MacOS/ACCID -> Contents -> ACCID.app -> ACCID_SINGLE/

ACCID_ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
cd "$ACCID_ROOT"

# Remove quarantine attributes (macOS security)
xattr -dr com.apple.quarantine . 2>/dev/null || true

# Make launcher executable
chmod +x setup_and_run.sh

# Run the real launcher
exec ./setup_and_run.sh
EOF

chmod +x "${APP_NAME}.app/Contents/MacOS/${APP_NAME}"
echo "   ✓ Launcher created and made executable"

# ============================================================================
# Create Info.plist
# ============================================================================
echo "📝 Creating Info.plist..."

cat > "${APP_NAME}.app/Contents/Info.plist" << EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>CFBundleExecutable</key>
    <string>${APP_NAME}</string>
    <key>CFBundleIdentifier</key>
    <string>${BUNDLE_ID}</string>
    <key>CFBundleName</key>
    <string>${APP_NAME}</string>
    <key>CFBundleDisplayName</key>
    <string>ACCID Project Generator</string>
    <key>CFBundleVersion</key>
    <string>${VERSION}</string>
    <key>CFBundleShortVersionString</key>
    <string>${VERSION}</string>
    <key>CFBundlePackageType</key>
    <string>APPL</string>
    <key>LSMinimumSystemVersion</key>
    <string>10.13</string>
    <key>NSHighResolutionCapable</key>
    <true/>
</dict>
</plist>
EOF

echo "   ✓ Info.plist created"

# ============================================================================
# Verify structure
# ============================================================================
echo ""
echo "✅ ${APP_NAME}.app created successfully!"
echo ""
echo "Structure:"
echo "  ${APP_NAME}.app/"
echo "  └── Contents/"
echo "      ├── MacOS/"
echo "      │   └── ${APP_NAME}           (launcher script)"
echo "      ├── Resources/"
echo "      └── Info.plist"
echo ""

# ============================================================================
# Test and signing instructions
# ============================================================================
echo "========================================================================"
echo "Next Steps"
echo "========================================================================"
echo ""
echo "1. TEST (unsigned):"
echo "   open ${APP_NAME}.app"
echo ""
echo "2. SIGN with your Developer ID:"
echo "   codesign --deep --force --sign 'Developer ID Application: YOUR NAME' \\"
echo "     --options runtime --timestamp ${APP_NAME}.app"
echo ""
echo "3. VERIFY signing:"
echo "   codesign --verify --verbose=4 ${APP_NAME}.app"
echo "   spctl --assess --verbose ${APP_NAME}.app"
echo ""
echo "4. OPTIONAL: Notarize (for distribution):"
echo "   ditto -c -k --keepParent ${APP_NAME}.app ${APP_NAME}.zip"
echo "   xcrun notarytool submit ${APP_NAME}.zip \\"
echo "     --apple-id 'your@email.com' \\"
echo "     --password 'xxxx-xxxx-xxxx-xxxx' \\"
echo "     --team-id 'XXXXXXXXXX' \\"
echo "     --wait"
echo "   xcrun stapler staple ${APP_NAME}.app"
echo ""
echo "========================================================================"
echo ""

# Check for Developer ID certificate
echo "🔍 Checking for Developer ID certificates..."
if security find-identity -v -p codesigning 2>/dev/null | grep -q "Developer ID Application"; then
    echo ""
    echo "✅ Found Developer ID certificate(s):"
    security find-identity -v -p codesigning | grep "Developer ID Application"
    echo ""
    echo "Ready to sign! Use the command above with your certificate name."
else
    echo ""
    echo "⚠️  No Developer ID certificate found"
    echo "   You can still test the app, but users will see security warnings."
    echo "   To get a Developer ID: https://developer.apple.com/developer-id/"
fi

echo ""
