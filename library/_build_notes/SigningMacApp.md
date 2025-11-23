



**Good news: Your launcher is already set up correctly!** The `_Mac_User_START_HERE.app` runs the executable via the script we just fixed.

**Now for code signing - here's the complete workflow:**

### 1. **Get Your Signing Identity**

```bash
# List your Developer ID certificates
security find-identity -v -p codesigning

# You'll see something like:
# 1) ABC123... "Developer ID Application: Your Name (TEAM_ID)"
```

Copy that identity string (the quoted part).

### 2. **Sign Both Files**

You need to sign **TWO things**:

```bash
cd /Volumes/SpiffyMagic/ACCID/ACCID_Distribution

# Sign the actual executable FIRST
codesign --force --deep --sign "Developer ID Application: Your Name (TEAM_ID)" \
  --options runtime \
  --timestamp \
  executables/mac/ACCID/ACCID

# Then sign the launcher .app
codesign --force --deep --sign "Developer ID Application: Your Name (TEAM_ID)" \
  --options runtime \
  --timestamp \
  _Mac_User_START_HERE.app

# Verify signatures
codesign --verify --verbose _Mac_User_START_HERE.app
codesign --verify --verbose executables/mac/ACCID/ACCID
```

### 3. **Add License Info to the .app**

**Option A: Add to Info.plist (visible in Finder "Get Info")**

Edit `_Mac_User_START_HERE.app/Contents/Info.plist`:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>CFBundleExecutable</key>
    <string>launch</string>
    <key>CFBundleName</key>
    <string>ACCID</string>
    <key>CFBundleIdentifier</key>
    <string>com.accid.launcher</string>
    <key>CFBundleVersion</key>
    <string>1.0</string>
    <key>CFBundlePackageType</key>
    <string>APPL</string>
    <key>LSMinimumSystemVersion</key>
    <string>10.13</string>
    
    <!-- ADD THESE -->
    <key>CFBundleGetInfoString</key>
    <string>ACCID 1.0 © 2025 Your Company. All rights reserved.</string>
    <key>NSHumanReadableCopyright</key>
    <string>© 2025 Your Company. Licensed under MIT License.</string>
</dict>
</plist>
```

**Option B: Add LICENSE file to .app bundle**

```bash
cp LICENSE.txt _Mac_User_START_HERE.app/Contents/Resources/
```

### 4. **Notarization (Recommended for Distribution)**

```bash
# Create a zip for notarization
ditto -c -k --keepParent _Mac_User_START_HERE.app ACCID_Mac.zip

# Submit for notarization (you'll need app-specific password from Apple ID)
xcrun notarytool submit ACCID_Mac.zip \
  --apple-id "your@email.com" \
  --team-id "YOUR_TEAM_ID" \
  --password "app-specific-password" \
  --wait

# Once approved, staple the ticket
xcrun stapler staple _Mac_User_START_HERE.app
```

### 5. **Update build_mac.sh to Auto-Sign**

Add this to the end of your `build_mac.sh`:

```bash
# ... existing build code ...

echo ""
echo "🔐 Code Signing..."

# Set your identity here
SIGNING_IDENTITY="Developer ID Application: Your Name (TEAM_ID)"

if security find-identity -v -p codesigning | grep -q "$SIGNING_IDENTITY"; then
    echo "Signing executable..."
    codesign --force --deep --sign "$SIGNING_IDENTITY" \
      --options runtime \
      --timestamp \
      executables/mac/ACCID/ACCID
    
    echo "Signing launcher app..."
    codesign --force --deep --sign "$SIGNING_IDENTITY" \
      --options runtime \
      --timestamp \
      "$APP_NAME"
    
    echo "✅ Code signing complete!"
    
    # Verify
    codesign --verify --verbose "$APP_NAME"
else
    echo "⚠️  Signing identity not found - skipping code signing"
    echo "   Run: security find-identity -v -p codesigning"
fi

echo ""
echo "Build complete!"
```

**Now when you run `./build_scripts/build_mac.sh`, it will automatically sign everything!**

**Quick checklist:**

- ✅ Get Developer ID from Apple
- ✅ Sign `executables/mac/ACCID/ACCID`
- ✅ Sign `_Mac_User_START_HERE.app`
- ✅ Add copyright to Info.plist
- ✅ Optionally notarize for distribution
- ✅ Update build script to auto-sign

Ready to sign?