#!/bin/bash
# 6_package_linux.sh - Creates clean Linux tarball

set -e

RELEASE_NAME="$1"
if [ -z "$RELEASE_NAME" ]; then
    echo "ERROR: Release name required"
    echo "Usage: ./6_package_linux.sh <release_name>"
    exit 1
fi

SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
ACCID_DIR="$(dirname "$SCRIPT_DIR")/ACCID"
RELEASES_DIR="$(dirname "$SCRIPT_DIR")/releases"

echo "Creating clean Linux distribution..."

mkdir -p "$RELEASES_DIR"

cd "$(dirname "$ACCID_DIR")"

# Create temp directory for clean package
TEMP_DIR="accid_linux_temp"
rm -rf "$TEMP_DIR"
mkdir -p "$TEMP_DIR/ACCID"

# Copy only what Linux needs
rsync -a ACCID/ "$TEMP_DIR/ACCID/" \
  --exclude='.DS_Store' \
  --exclude='__MACOSX' \
  --exclude='.git' \
  --exclude='.venv' \
  --exclude='__pycache__' \
  --exclude='*.pyc' \
  --exclude='*.pyo' \
  --exclude='executables/mac' \
  --exclude='executables/windows' \
  --exclude='_Mac_User_START_HERE.app' \
  --exclude='_Windows_User_START_HERE.bat'

# Create tarball
tar -czf "$RELEASES_DIR/ACCID_${RELEASE_NAME}_LINUX.tar.gz" -C "$TEMP_DIR" ACCID

# Cleanup
rm -rf "$TEMP_DIR"

echo ""
echo "✅ ACCID_${RELEASE_NAME}_LINUX.tar.gz created"
ls -lh "$RELEASES_DIR/ACCID_${RELEASE_NAME}_LINUX.tar.gz"
echo ""
echo "Location: $RELEASES_DIR"