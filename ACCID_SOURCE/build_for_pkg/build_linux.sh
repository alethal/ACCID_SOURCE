#!/bin/bash
# ACCID Linux Build & Launcher Creation - ONE SCRIPT DOES IT ALL

set -e  # Exit on any error

echo "🐧 Building ACCID for Linux..."
cd "$(dirname "$0")/.."

# Build the executable
echo "📦 Running PyInstaller..."
pyinstaller build_executable.py

# Create the launcher
echo "🚀 Creating Linux launcher..."
cat > "_Linux_User_START_HERE.sh" << 'EOF'
#!/bin/bash
# Launch ACCID on Linux

# Get ACCID root directory (where this launcher is)
ACCID_ROOT="$(cd "$(dirname "$0")" && pwd)"

# CRITICAL: cd here so executable finds templates/ and static/
cd "$ACCID_ROOT"

echo "ACCID working directory: $(pwd)"

# Make executable
chmod +x "executables/linux/ACCID/ACCID"

# Launch
echo "🚀 Starting ACCID..."
"./executables/linux/ACCID/ACCID" &

sleep 2

# Try to open browser
if command -v xdg-open > /dev/null; then
    xdg-open "http://localhost:9847"
elif command -v gnome-open > /dev/null; then
    gnome-open "http://localhost:9847"
else
    echo "📍 Open http://localhost:9847 in your browser"
fi

echo "✅ ACCID is running!"
echo "Press Ctrl+C to stop"
wait
EOF

chmod +x "_Linux_User_START_HERE.sh"

echo ""
echo "✅ Build complete!"
echo "📍 Executable: executables/linux/ACCID/ACCID"
echo "📍 Launcher: _Linux_User_START_HERE.sh"
echo ""
echo "🧪 To test: ./_Linux_User_START_HERE.sh"
