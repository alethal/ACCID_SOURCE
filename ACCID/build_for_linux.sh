#!/bin/bash
# ACCID Linux Build for Distribution
# Location: ACCID_SOURCE/build_for_linux.sh
#
# This uses ACCID.spec which bundles templates/static INTO the executable
# Creates a self-contained binary

set -e

echo "🐧 Building ACCID for Linux Distribution"
echo "=========================================="

# If old venv - remove
if [ -d ".venv" ]; then
    rm -rf .venv
    echo "📦 Removing Venv"
fi

# Clean old builds
echo "🧹 Cleaning old builds..."
rm -rf dist/ build/
find . -name ".DS_Store" -delete
find . -name "._*" -delete

# Create new venv
python3.12 -m venv .venv
source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Build with PyInstaller using ACCID.spec
echo "🔨 Running PyInstaller with ACCID.spec..."
echo "   (This bundles templates/ and static/ into the executable)"
pyinstaller ACCID.spec --clean --noconfirm

# Verify build
if [ ! -f "dist/ACCID" ]; then
    echo "❌ Build failed - executable not found!"
    exit 1
fi

# Make executable
chmod +x dist/ACCID

echo ""
echo "✅ BUILD COMPLETE!"
echo "===================="
echo ""
echo "📦 Self-contained executable: dist/ACCID"
echo ""
echo "🧪 TO TEST:"
echo "   ./dist/ACCID"
echo ""
echo "📦 TO DISTRIBUTE:"
echo "   1. Test locally first"
echo "   2. Create archive: tar -czf ACCID_Linux.tar.gz -C dist ACCID"
echo "   3. Optional: Create .deb or .rpm package"
echo ""
