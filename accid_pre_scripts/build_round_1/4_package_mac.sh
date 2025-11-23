#!/bin/bash
# 4_package_mac.sh - Creates signed Mac .pkg installer

set -e

cd ../ACCID
rm -rf .git .venv build dist __pycache__
rm -f *.py requirements.txt *.spec *.tar.gz
ls -lh  # Check the size after
ls -la  # Verify it's clean


RELEASE_NAME="$1"
SKIP_NOTARIZE=false

if [ "$2" == "--skip-notarize" ]; then
    SKIP_NOTARIZE=true
fi

if [ -z "$RELEASE_NAME" ]; then
    echo "ERROR: Release name required"
    echo "Usage: ./4_package_mac.sh <release_name> [--skip-notarize]"
    exit 1
fi

SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
ACCID_DIR="$(dirname "$SCRIPT_DIR")/ACCID"
RELEASES_DIR="$(dirname "$SCRIPT_DIR")/releases"
CERT="Developer ID Installer: Shawn Palmer (2SN54V9RU9)"

echo "Creating Mac .pkg installer..."

mkdir -p "$RELEASES_DIR"

# Use pkgbuild to create installer
pkgbuild --root "$ACCID_DIR" \
  --identifier com.spiffymagic.accid \
  --version 1.0 \
  --install-location /Applications/ACCID \
  --sign "$CERT" \
  "$RELEASES_DIR/ACCID_${RELEASE_NAME}_MAC.pkg"

echo ""
echo "✅ ACCID_${RELEASE_NAME}_MAC.pkg created"

if [ "$SKIP_NOTARIZE" = false ]; then
    echo ""
    echo "Submitting for notarization..."
    xcrun notarytool submit "$RELEASES_DIR/ACCID_${RELEASE_NAME}_MAC.pkg" \
      --apple-id "apple@shawneee.com" \
      --team-id "2SN54V9RU9" \
      --password "oyvc-rpho-smkj-ekpb" \
      --wait

    echo ""
    echo "Stapling notarization ticket..."
    xcrun stapler staple "$RELEASES_DIR/ACCID_${RELEASE_NAME}_MAC.pkg"
    echo "✅ Notarized and stapled"
fi

ls -lh "$RELEASES_DIR/ACCID_${RELEASE_NAME}_MAC.pkg"
echo ""
echo "Location: $RELEASES_DIR"
