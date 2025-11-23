#!/bin/bash
set -euo pipefail

# ============================================================================
# ACCID.app Launcher Creator
# Creates a self-contained macOS .app bundle with embedded launcher logic
# ============================================================================

# Change to ACCID_SINGLE root (two levels up from platform_builds/user_launchers/)
cd "$(dirname "$0")/../.."

APP_NAME="ACCID"
BUNDLE_ID="com.accid.app"           # Change this if you have your own domain
VERSION="1.0.0"

echo ""
echo "========================================================================"
echo "Creating ${APP_NAME}.app Launcher"
echo "========================================================================"
echo ""

# Remove old bundle if it exists
if [[ -d "${APP_NAME}.app" ]]; then
    echo "🧹 Removing old ${APP_NAME}.app..."
    rm -rf "${APP_NAME}.app"
fi

# Create bundle structure
echo "📁 Creating bundle structure..."
mkdir -p "${APP_NAME}.app/Contents/MacOS"
mkdir -p "${APP_NAME}.app/Contents/Resources"

# ============================================================================
# Create embedded launcher script
# ============================================================================
echo "📝 Creating launcher script..."

cat > "${APP_NAME}.app/Contents/MacOS/${APP_NAME}" << 'LAUNCHER_EOF'
#!/bin/bash
set -euo pipefail

# ============================================================================
# ACCID Launcher - Embedded in .app bundle
# ============================================================================

say() { printf "%b\n" "$*"; }
hr()  {
    local cols=80
    if [[ -n "${TERM:-}" ]] && command -v tput >/dev/null 2>&1; then
        cols=$(tput cols 2>/dev/null || echo 80)
    fi
    printf "%*s\n" "$cols" | tr ' ' '─'
}

# Create log file
LOG_FILE="$HOME/accid_app_launch.log"
exec > >(tee -a "$LOG_FILE") 2>&1

[[ -t 1 ]] && clear 2>/dev/null || true

hr
say "🚀 ACCID Project Generator"
hr
say ""
say "Started: $(date)"
say ""

# Find ACCID root (3 levels up from .app/Contents/MacOS/)
ACCID_ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
cd "$ACCID_ROOT"
say "Root: $ACCID_ROOT"

# Configuration
PORT="${PORT:-9847}"
PID_FILE="$HOME/.accid_pids"
SERVER_LOG="$HOME/accid_server_output.log"
ACCID_EXEC="./executables/mac/ACCID/ACCID"

export PORT

# ============================================================================
# SECURITY: Remove quarantine attributes
# ============================================================================
say ""
say "🔓 Removing quarantine attributes..."
if xattr "$ACCID_ROOT" 2>/dev/null | grep -q "com.apple.quarantine"; then
    say "   Cleaning security attributes..."
    xattr -dr com.apple.quarantine "$ACCID_ROOT" 2>/dev/null || true
fi
say "   ✓ Ready"

# ============================================================================
# PORT CHECK: Check if already running BEFORE starting
# ============================================================================
say ""
say "🔍 Checking if ACCID is already running..."

# Function to check if port is in use
is_port_in_use() {
    nc -z localhost "$1" 2>/dev/null
    return $?
}

if is_port_in_use "$PORT"; then
    say ""
    say "✅ ACCID already running on port $PORT"
    say "   Opening browser..."
    open "http://localhost:${PORT}"
    say ""
    say "👋 Done!"
    exit 0
fi

say "   ✓ Port $PORT is available"

# ============================================================================
# Check PID file (additional check)
# ============================================================================
if [[ -f "$PID_FILE" ]]; then
    source "$PID_FILE" 2>/dev/null || true
    if [[ -n "${SERVER_PID:-}" ]] && kill -0 "$SERVER_PID" 2>/dev/null; then
        say ""
        say "⚠️  ACCID process found (PID: $SERVER_PID)"
        say "   Opening browser..."
        open "http://localhost:${PORT}"
        exit 0
    fi
    rm -f "$PID_FILE"
fi

# Create directories
mkdir -p data templates static

# ============================================================================
# Check executable exists
# ============================================================================
if [[ ! -f "$ACCID_EXEC" ]]; then
    say ""
    say "❌ Executable not found: $ACCID_EXEC"
    say ""
    say "Please build the Mac executable first:"
    say "  cd platform_builds"
    say "  ./build_mac_executable.sh"
    say ""
    read -p "Press Enter to exit..."
    exit 1
fi

chmod +x "$ACCID_EXEC"

# ============================================================================
# Start ACCID server
# ============================================================================
say ""
hr
say "🚀 Starting ACCID Server"
hr
say ""
say "   URL:  http://localhost:${PORT}"
say "   Data: $ACCID_ROOT/data"
say "   Log:  $SERVER_LOG"
say ""

"$ACCID_EXEC" > "$SERVER_LOG" 2>&1 &
SERVER_PID=$!
echo "SERVER_PID=$SERVER_PID" > "$PID_FILE"

# Cleanup function
cleanup() {
    echo ""
    hr
    say "🛑 Shutting down..."
    hr

    if [[ -f "$PID_FILE" ]]; then
        source "$PID_FILE" 2>/dev/null || true
    fi

    if [[ -n "${SERVER_PID:-}" ]]; then
        if kill -0 "$SERVER_PID" 2>/dev/null; then
            say "   Stopping server (PID: $SERVER_PID)..."
            kill -TERM "$SERVER_PID" 2>/dev/null || true

            for i in {1..10}; do
                if ! kill -0 "$SERVER_PID" 2>/dev/null; then
                    break
                fi
                sleep 0.5
            done

            if kill -0 "$SERVER_PID" 2>/dev/null; then
                kill -9 "$SERVER_PID" 2>/dev/null || true
            fi

            wait "$SERVER_PID" 2>/dev/null || true
            say "   ✓ Stopped"
        fi
    fi

    rm -f "$PID_FILE"
    say ""
    say "👋 Goodbye!"
    say ""
}

trap cleanup EXIT INT TERM

# Wait for server to start
say "⏳ Waiting for server..."
READY=0
for i in {1..40}; do
    if curl -fsS "http://localhost:${PORT}/" >/dev/null 2>&1; then
        READY=1
        break
    fi
    sleep 0.25
done

if [[ "$READY" -eq 1 ]]; then
    say "   ✅ Running (PID: $SERVER_PID)"
    say ""
    say "🌐 Opening browser..."
    open "http://localhost:${PORT}"

    say ""
    hr
    say "✨ Running! Press Ctrl+C to stop"
    hr
    say ""

    # Keep running
    wait "$SERVER_PID"
else
    say "   ❌ Failed to start"
    say ""
    say "Check server log:"
    say "  tail -f $SERVER_LOG"
    kill "$SERVER_PID" 2>/dev/null || true
    rm -f "$PID_FILE"
    exit 1
fi
LAUNCHER_EOF

chmod +x "${APP_NAME}.app/Contents/MacOS/${APP_NAME}"
echo "   ✓ Launcher created and made executable"

# ============================================================================
# Create Info.plist
# ============================================================================
echo "📝 Creating Info.plist..."

cat > "${APP_NAME}.app/Contents/Info.plist" << EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>CFBundleExecutable</key>
    <string>${APP_NAME}</string>
    <key>CFBundleIdentifier</key>
    <string>${BUNDLE_ID}</string>
    <key>CFBundleName</key>
    <string>${APP_NAME}</string>
    <key>CFBundleVersion</key>
    <string>${VERSION}</string>
    <key>CFBundleShortVersionString</key>
    <string>${VERSION}</string>
    <key>CFBundlePackageType</key>
    <string>APPL</string>
    <key>LSMinimumSystemVersion</key>
    <string>10.13</string>
</dict>
</plist>
EOF

echo "   ✓ Info.plist created"

echo ""
echo "========================================================================"
echo "✅ ${APP_NAME}.app Created Successfully!"
echo "========================================================================"
echo ""
echo "Location: $(pwd)/${APP_NAME}.app"
echo ""
echo "Features:"
echo "  ✓ Port checking (prevents duplicate instances)"
echo "  ✓ Quarantine removal (no security warnings)"
echo "  ✓ Automatic browser opening"
echo "  ✓ Clean shutdown handling"
echo ""
echo "Next Steps:"
echo "  1. Test: open ${APP_NAME}.app"
echo "  2. Sign: ./_sign_ACCID_app_reminder.sh"
echo "  3. Rename to: _MACos_User_START_HERE.app"
echo ""
