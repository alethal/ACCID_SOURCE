#!/bin/bash
# ACCID Mac Build for DMG Distribution (one-file -> .app -> notarized DMG)
set -euo pipefail

APP_NAME="ACCID.app"
APP_BUNDLE_ID="accid.cloud"
APP_IDENTITY='Developer ID Application: Shawn Palmer (2SN54V9RU9)'

# set these in your env, or leave defaults here
: "${APPLE_ID:=apple@shawneee.com}"
: "${TEAM_ID:=2SN54V9RU9}"
: "${NOTARY_PWD:=oyvc-rpho-smkj-ekpb}"   # app-specific password (or use a notarytool keychain profile instead)

echo "🍎 ACCID mac build"

# fresh env
rm -rf .venv dist build "${APP_NAME}"
find . -name ".DS_Store" -delete
find . -name "._*" -delete

python3.12 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

echo "🔨 PyInstaller (using ACCID.spec, one-file)"
pyinstaller ACCID.spec --clean --noconfirm

# sanity: did we get the one-file binary?
[ -f dist/ACCID ] || { echo "❌ no dist/ACCID"; exit 1; }

echo "📦 making ${APP_NAME} bundle"
mkdir -p "$APP_NAME/Contents/MacOS" "$APP_NAME/Contents/Resources"

# put the one-file binary inside bundle as the real runtime (avoid copying xattrs)
cp -X dist/ACCID "$APP_NAME/Contents/MacOS/ACCID_bin"

# simple launcher that hands off to the runtime
cat > "$APP_NAME/Contents/MacOS/ACCID" <<'EOF'
#!/bin/zsh
LOG="/tmp/accid_launcher.log"
exec 2>"$LOG"
set -euo pipefail
DIR="$(cd -- "$(dirname -- "$0")" && pwd)"
exec "$DIR/ACCID_bin" "$@"
EOF
chmod +x "$APP_NAME/Contents/MacOS/ACCID"

# Info.plist — IMPORTANT: set floor to 11.0 (your wheels are macosx_11_0_arm64)
cat > "$APP_NAME/Contents/Info.plist" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleExecutable</key><string>ACCID</string>
  <key>CFBundleName</key><string>ACCID</string>
  <key>CFBundleDisplayName</key><string>ACCID</string>
  <key>CFBundleIdentifier</key><string>${APP_BUNDLE_ID}</string>
  <key>CFBundleVersion</key><string>1.0.0</string>
  <key>CFBundleShortVersionString</key><string>1.0.0</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>LSMinimumSystemVersion</key><string>11.0</string>
  <key>NSHighResolutionCapable</key><true/>
  <key>CFBundleIconFile</key><string>AppIcon.icns</string>
</dict></plist>
EOF

# icon if present (avoid copying xattrs)
[ -f AppIcon.icns ] && cp -X AppIcon.icns "$APP_NAME/Contents/Resources/AppIcon.icns"

# --- scrub Finder junk/xattrs BEFORE codesigning (codesign fails if present) ---
find "$APP_NAME" -name ".DS_Store" -delete
xattr -rc "$APP_NAME"

# ---- critical entitlement so the one-file loader can load extracted Python ----
cat > entitlements.plist <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>com.apple.security.cs.disable-library-validation</key><true/>
</dict></plist>
PLIST

echo "🔏 signing loader (ACCID_bin) with hardened runtime + entitlement"
codesign --force --options runtime --timestamp \
  --entitlements entitlements.plist \
  --sign "$APP_IDENTITY" \
  "$APP_NAME/Contents/MacOS/ACCID_bin"

echo "🔏 signing bundle (deep, same entitlements)"
codesign --force --deep --options runtime --timestamp \
  --entitlements entitlements.plist \
  --sign "$APP_IDENTITY" \
  "$APP_NAME"

echo "🧪 verify local signatures"
codesign --verify --deep --strict --verbose=2 "$APP_NAME"
spctl --assess --type execute -vv "$APP_NAME" || true

# ---- notarize + staple the APP (so it stays trusted even outside the DMG) ----
echo "📝 notarizing the .app"
ditto -c -k --keepParent "$APP_NAME" ACCID.zip
xcrun notarytool submit ACCID.zip \
  --apple-id "$APPLE_ID" \
  --team-id "$TEAM_ID" \
  --password "$NOTARY_PWD" \
  --wait
xcrun stapler staple "$APP_NAME"
xcrun stapler validate "$APP_NAME"

# ---- create DMG, sign, notarize, staple ----
echo "💿 creating DMG"
hdiutil create -volname "ACCID" -srcfolder "$APP_NAME" -ov -format UDZO ACCID.dmg

echo "🔏 signing DMG"
codesign --force --timestamp --sign "$APP_IDENTITY" ACCID.dmg

echo "📝 notarizing DMG"
xcrun notarytool submit ACCID.dmg \
  --apple-id "$APPLE_ID" \
  --team-id "$TEAM_ID" \
  --password "$NOTARY_PWD" \
  --wait
xcrun stapler staple ACCID.dmg
xcrun stapler validate ACCID.dmg

echo "✅ done. ship ACCID.dmg. users drag ACCID.app to /Applications and run."
echo "   (do NOT run xattr -cr after signing; not needed and can invalidate signatures)"