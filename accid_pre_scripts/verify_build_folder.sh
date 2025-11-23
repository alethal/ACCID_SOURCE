#!/bin/bash
# Verify ACCID folder has everything needed for unified builds
# Run this after sync_to_clean.sh

echo "🔍 Verifying ACCID build folder..."
echo "===================================="
echo ""

ERRORS=0

# Required files
echo "📄 Checking required files..."
FILES=(
    "app.py"
    "requirements.txt"
    "ACCID.spec"
    "build_for_dmg.sh"
    "build_for_windows.bat"
    "build_for_linux.sh"
    "AppIcon.icns"
    "AppIcon.ico"
    "AppIcon.png"
)

for file in "${FILES[@]}"; do
    if [ -f "$file" ]; then
        echo "   ✅ $file"
    else
        echo "   ❌ $file MISSING"
        ((ERRORS++))
    fi
done

# Required directories
echo ""
echo "📁 Checking required directories..."
DIRS=(
    "templates"
    "static"
)

for dir in "${DIRS[@]}"; do
    if [ -d "$dir" ]; then
        echo "   ✅ $dir/"
    else
        echo "   ❌ $dir/ MISSING"
        ((ERRORS++))
    fi
done

# Check for old files that shouldn't be here
echo ""
echo "🗑️  Checking for obsolete files..."
OLD_FILES=(
    "build_executable.py"
    "build_executable.spec"
)

for file in "${OLD_FILES[@]}"; do
    if [ -f "$file" ]; then
        echo "   ⚠️  $file (should be deleted)"
        ((ERRORS++))
    else
        echo "   ✅ $file (not present - good)"
    fi
done

# Check requirements.txt for pyinstaller
echo ""
echo "📦 Checking requirements.txt..."
if grep -q "pyinstaller" requirements.txt; then
    echo "   ✅ pyinstaller found in requirements.txt"
else
    echo "   ❌ pyinstaller NOT in requirements.txt"
    echo "      Add: pyinstaller>=6.16.0"
    ((ERRORS++))
fi

# Check app.py for sys._MEIPASS fix
echo ""
echo "🐍 Checking app.py for sys._MEIPASS fix..."
if grep -q "sys._MEIPASS" app.py; then
    echo "   ✅ sys._MEIPASS found in app.py"
else
    echo "   ❌ sys._MEIPASS NOT found in app.py"
    echo "      Check get_code_root() function"
    ((ERRORS++))
fi

# Summary
echo ""
echo "===================================="
if [ $ERRORS -eq 0 ]; then
    echo "✅ ALL CHECKS PASSED!"
    echo ""
    echo "Ready to build:"
    echo "   Mac:     ./build_for_dmg.sh"
    echo "   Windows: build_for_windows.bat"
    echo "   Linux:   ./build_for_linux.sh"
else
    echo "❌ FOUND $ERRORS ISSUE(S)"
    echo ""
    echo "Fix issues before building."
fi
echo ""
