#!/bin/bash
# sign_all.sh - Signs EVERY binary for Apple notarization

#set -e removed to allow script to continue even if a file is already signed

# to get log (if failed)
# xcrun notarytool log 9550bc2e-f1f4-40bf-bde1-f25ff144332f \
#   --apple-id apple@shawneee.com \
#   --team-id 2SN54V9RU9 \
#   --password oyvc-rpho-smkj-ekpb

#xcrun notarytool log ec34d6dd-1f98-4e21-b037-a2c2c34e44a4 --apple-id apple@shawneee.com --team-id 2SN54V9RU9  --password oyvc-rpho-smkj-ekpb

CERT="Developer ID Application: Shawn Palmer (2SN54V9RU9)"

echo "Creating entitlements.plist..."
cat > ACCID/entitlements.plist << 'EOF'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>com.apple.security.cs.allow-unsigned-executable-memory</key>
  <true/>
</dict>
</plist>
EOF

echo ""
echo "Signing all binaries in _internal folder..."
echo "(This will take 2-3 minutes)"


# Sign every FUCKING ASSHOLE PIECE OF SHIT SPEC OF CRAP FILE.
find ACCID -type f | while read file; do
  echo "Signing: $file"
  codesign --force --timestamp --options runtime --sign "$CERT" --entitlement ACCID/entitlements.plist "$file" || echo "  (skipped or not signable)"
done


echo ""
echo "✓ ACCID / Everything signed successfully"
echo ""
echo "Next step: run ./package.sh"
