#!/bin/bash
# Sync ACCID_SOURCE to ACCID build folder
# Run from ACCID_SOURCE: ../accid_pre_scripts/sync_to_clean.sh
set -e

echo "🔄 Syncing ACCID_SOURCE to ACCID (changed/new files only)..."
echo "======================================================"

# Capture rsync output
SYNC_OUTPUT=$(rsync -av --itemize-changes \
    --exclude='.DS_Store' \
    --exclude='._*' \
    --exclude='__pycache__' \
    --exclude='*.pyc' \
    --exclude='.git' \
    --exclude='.gitignore' \
    --exclude='.venv' \
    --exclude='node_modules/' \
    --exclude='*.log' \
    --exclude='build/' \
    --exclude='*_bak.*' \
    --exclude='dist/' \
    --exclude='*.app' \
    --exclude='.env' \
    --exclude='_BACKUPS' \
    --exclude='_pyinstaller_temp_build' \
    --exclude='.claude' \
    --exclude='build_for_pkg/' \
    --exclude='linear_vault/' \
    --exclude='JUNK/' \
    --exclude='tutorial_builder_standalone_int/' \
    --exclude='waypoint-standalone-breakdown_int/' \
    --exclude='webhook/' \
    --exclude='security/*' \
    --exclude='.ssh/*' \
    --exclude='.augment' \
    --exclude='build_for_dmg_steps.md' \
    --exclude='build_executable.py' \
    --exclude='build_executable.spec' \
    /Volumes/SpiffyMagic/ACCID_MANAGEMENT/ACCID_SOURCE/ \
    /Volumes/SpiffyMagic/ACCID_MANAGEMENT/ACCID/)

# Show only changed files
echo ""
echo "📝 Files transferred/updated:"
echo "$SYNC_OUTPUT" | grep '^>f' | awk '{print "   •", $2}' | head -20
# Count total changes
CHANGED_COUNT=$(echo "$SYNC_OUTPUT" | grep '^>f' | wc -l)
if [ "$CHANGED_COUNT" -gt 20 ]; then
    echo "   ... and $(($CHANGED_COUNT - 20)) more files"
fi

if [ "$CHANGED_COUNT" -eq 0 ]; then
    echo "   (no files changed - everything up to date!)"
fi

echo ""
echo "✅ Sync complete! ($CHANGED_COUNT files updated)"
echo ""
echo "📦 Build artifacts preserved in ACCID (if they exist):"
ls -lh /Volumes/SpiffyMagic/ACCID_MANAGEMENT/ACCID/*.{dmg,exe} 2>/dev/null | awk '{print "   •", $9, "("$5")"}' || echo "   • (none yet - run builds to create)"
echo ""
echo "📋 Clean ACCID folder ready for building with:"
echo "   • app.py (with sys._MEIPASS fix + UTF-8 encoding)"
echo "   • requirements.txt (with pyinstaller>=6.16.0)"
echo "   • ACCID.spec (universal for all platforms)"
echo "   • build_for_dmg.sh (Mac)"
echo "   • build_for_windows.bat (Windows)"
echo "   • build_for_linux.sh (Linux)"
echo "   • templates/"
echo "   • static/"
echo "   • AppIcon.icns, .ico, .png"
echo ""
echo "🔍 Check the ACCID folder:"
echo "   cd ../ACCID"
echo "   ../accid_pre_scripts/verify_build_folder.sh"
echo ""
echo "🚀 Then build: cd ../ACCID && ./build_for_dmg.sh"
echo ""
