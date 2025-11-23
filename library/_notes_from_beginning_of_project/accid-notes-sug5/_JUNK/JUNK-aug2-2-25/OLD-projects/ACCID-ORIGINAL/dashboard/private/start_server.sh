#!/bin/bash
# A.C.C.I.D. Python Server Launcher

# Get the directory where this script is located (private/)
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"  # Gets dashboard/private/
DASHBOARD_DIR="$(dirname "$SCRIPT_DIR")"                       # Gets dashboard/
ACCID_DIR="$(dirname "$DASHBOARD_DIR")"                        # Gets ACCID/ ✅

echo "🚀 Starting A.C.C.I.D. Python Server..."
echo "📁 ACCID Directory: $ACCID_DIR"
echo ""

cd "$ACCID_DIR"  # Change to ACCID root, not private/

# Check for running Python servers
if command -v lsof >/dev/null 2>&1; then
    RUNNING_SERVERS=$(lsof -i :8000 -i :8888 -i :9000 2>/dev/null)
    if [ ! -z "$RUNNING_SERVERS" ]; then
        echo "⚠️ Found running Python servers:"
        echo "$RUNNING_SERVERS"
        echo ""
        read -p "Stop existing servers? (y/n): " STOP_SERVERS
        if [[ "$STOP_SERVERS" == "y" ]]; then
            pkill -f 'python.*http.server' || echo "No servers to kill"
            echo "✅ Servers stopped"
        fi
    fi
fi

# Check if Python 3 is available
if command -v python3 >/dev/null 2>&1; then
    echo "🐍 Using Python 3"
    python3 "$SCRIPT_DIR/start_server.py"
elif command -v python >/dev/null 2>&1; then
    echo "🐍 Using Python (fallback)"
    python "$SCRIPT_DIR/start_server.py"
else
    echo "❌ Python not found!"
    echo "Please install Python 3 and try again"
    exit 1
fi
