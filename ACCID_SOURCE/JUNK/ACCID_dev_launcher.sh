 #!/bin/bash
set -euo pipefail

# ============================================================================
# ACCID Simple Launcher - Just double-click this!
# ============================================================================

clear
echo "========================================================================"
echo "🚀 ACCID Project Generator"
echo "========================================================================"
echo ""

# Go to script directory
cd "$(dirname "$0")"

# Configuration
PORT="${PORT:-9847}"
ACCID_EXEC="./executables/mac/ACCID/ACCID"

# Check executable exists
if [[ ! -f "$ACCID_EXEC" ]]; then
    echo "❌ Executable not found: $ACCID_EXEC"
    echo ""
    echo "Build it first:"
    echo "  source .venv/bin/activate"
    echo "  python build_executable.py"
    exit 1
fi

chmod +x "$ACCID_EXEC"

# Create directories
mkdir -p data templates static

# Start server
echo "Starting ACCID server..."
echo "  URL:  http://localhost:$PORT"
echo "  Data: $(pwd)/data"
echo ""

"$ACCID_EXEC" &
SERVER_PID=$!

# Cleanup on exit
cleanup() {
    echo ""
    echo "========================================================================"
    echo "🛑 Shutting down..."
    echo "========================================================================"
    if kill -0 "$SERVER_PID" 2>/dev/null; then
        echo "Stopping server (PID: $SERVER_PID)..."
        kill -TERM "$SERVER_PID" 2>/dev/null || true
        wait "$SERVER_PID" 2>/dev/null || true
    fi
    echo ""
    echo "👋 Goodbye!"
    echo ""
}

trap cleanup EXIT INT TERM

# Wait for server to start
echo "⏳ Waiting for server..."
sleep 2

# Check if it's running
if curl -fsS "http://localhost:$PORT/" >/dev/null 2>&1; then
    echo "✅ Server is running!"
    echo ""
    echo "🌐 Opening browser..."
    open "http://localhost:$PORT"
    echo ""
    echo "========================================================================"
    echo "✨ ACCID is running! Press Ctrl+C to stop"
    echo "========================================================================"
    echo ""

    # Keep running
    wait "$SERVER_PID"
else
    echo "❌ Server failed to start"
    echo ""
    echo "Check the terminal output above for errors"
    exit 1
fi
