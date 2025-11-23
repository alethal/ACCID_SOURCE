#!/bin/bash
# 5_package_windows.sh - Creates clean Windows ZIP (NO Mac metadata)

set -e

RELEASE_NAME="$1"
if [ -z "$RELEASE_NAME" ]; then
    echo "ERROR: Release name required"
    echo "Usage: ./5_package_windows.sh <release_name>"
    exit 1
fi

SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
ACCID_DIR="$(dirname "$SCRIPT_DIR")/ACCID"
RELEASES_DIR="$(dirname "$SCRIPT_DIR")/releases"

echo "Creating clean Windows distribution..."

mkdir -p "$RELEASES_DIR"

cd "$ACCID_DIR"

# Create the ZIP with ONLY what Windows needs
# CRITICAL: Exclude all Mac metadata
zip -r "$RELEASES_DIR/ACCID_${RELEASE_NAME}_WINDOWS.zip" . \
  -x "*.DS_Store" \
  -x "__MACOSX/*" \
  -x "*/.git/*" \
  -x "*/.venv/*" \
  -x "*/__pycache__/*" \
  -x "*.pyc" \
  -x "*.pyo" \
  -x "executables/mac/*" \
  -x "executables/linux/*" \
  -x "_Mac_User_START_HERE.app/*" \
  -x "_Linux_User_START_HERE.sh"

echo ""
echo "✅ ACCID_${RELEASE_NAME}_WINDOWS.zip created"
ls -lh "$RELEASES_DIR/ACCID_${RELEASE_NAME}_WINDOWS.zip"
echo ""
echo "Location: $RELEASES_DIR"