#!/bin/bash

# ============================================================================
# ACCID Linux Launcher Creator
# Creates the user-friendly launcher that users click to start ACCID
# ============================================================================

set -e  # Exit on error

# Change to ACCID_SINGLE root (two levels up from platform_builds/user_launchers/)
cd "$(dirname "$0")/../.."

LAUNCHER_NAME="_Linux_User_START_HERE.sh"

echo "========================================"
echo "  Creating Linux Launcher"
echo "========================================"
echo ""
echo "Creating: $LAUNCHER_NAME"
echo ""

# Create the launcher script
cat > "$LAUNCHER_NAME" << 'EOF'
#!/bin/bash

# ============================================================================
# ACCID Linux Launcher
# Double-click or run this file to start ACCID
# ============================================================================

set -e  # Exit on error

# Get the directory where this script is located
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

PORT=9847

echo "========================================"
echo "  ACCID Project Generator"
echo "========================================"
echo ""

# ============================================================================
# PORT CHECK: Check if already running BEFORE starting
# ============================================================================
echo "Checking if ACCID is already running..."

# Function to check if port is in use
is_port_in_use() {
    if command -v nc > /dev/null; then
        nc -z localhost "$1" 2>/dev/null
        return $?
    elif command -v netstat > /dev/null; then
        netstat -tuln | grep -q ":$1 "
        return $?
    elif command -v ss > /dev/null; then
        ss -tuln | grep -q ":$1 "
        return $?
    else
        # Fallback: try to connect
        (echo > /dev/tcp/localhost/$1) 2>/dev/null
        return $?
    fi
}

if is_port_in_use $PORT; then
    echo ""
    echo "✅ ACCID is already running on port $PORT"
    echo "   Opening browser..."
    echo ""

    # Try to open browser
    if command -v xdg-open > /dev/null; then
        xdg-open "http://localhost:$PORT" 2>/dev/null || true
    elif command -v firefox > /dev/null; then
        firefox "http://localhost:$PORT" 2>/dev/null &
    elif command -v google-chrome > /dev/null; then
        google-chrome "http://localhost:$PORT" 2>/dev/null &
    fi

    echo "Done!"
    exit 0
fi

echo "   ✓ Port $PORT is available"
echo ""

# ============================================================================
# Check if executable exists
# ============================================================================
if [ ! -f "executables/linux/ACCID/ACCID" ]; then
    echo ""
    echo "ERROR: Executable not found!"
    echo "Expected: executables/linux/ACCID/ACCID"
    echo ""
    echo "Please build the Linux executable first:"
    echo "  cd platform_builds"
    echo "  ./build_linux_executable.sh"
    echo ""
    read -p "Press Enter to exit..."
    exit 1
fi

# ============================================================================
# SECURITY: Ensure executable has proper permissions
# ============================================================================
echo "Setting executable permissions..."
chmod +x executables/linux/ACCID/ACCID

# Also ensure all shared libraries have proper permissions
find executables/linux/ACCID -type f -name "*.so*" -exec chmod +x {} \; 2>/dev/null || true

echo "   ✓ Permissions set"
echo ""

# ============================================================================
# Start ACCID executable
# ============================================================================
echo "Starting ACCID server..."
echo "Your browser should open automatically."
echo ""

# Run in background and capture PID
executables/linux/ACCID/ACCID &
ACCID_PID=$!

# Save PID to file
echo "$ACCID_PID" > /tmp/accid_server.pid

# Cleanup function
cleanup() {
    echo ""
    echo "========================================"
    echo "  Shutting down ACCID..."
    echo "========================================"

    if [ -f /tmp/accid_server.pid ]; then
        SAVED_PID=$(cat /tmp/accid_server.pid)
        if kill -0 "$SAVED_PID" 2>/dev/null; then
            echo "Stopping server (PID: $SAVED_PID)..."
            kill -TERM "$SAVED_PID" 2>/dev/null || true

            # Wait for graceful shutdown
            for i in {1..10}; do
                if ! kill -0 "$SAVED_PID" 2>/dev/null; then
                    break
                fi
                sleep 0.5
            done

            # Force kill if still running
            if kill -0 "$SAVED_PID" 2>/dev/null; then
                kill -9 "$SAVED_PID" 2>/dev/null || true
            fi

            echo "   ✓ Stopped"
        fi
        rm -f /tmp/accid_server.pid
    fi

    echo ""
    echo "Goodbye!"
}

trap cleanup EXIT INT TERM

# Wait a moment for server to start
sleep 2

# Check if server is responding
echo "Waiting for server to be ready..."
READY=0
for i in {1..40}; do
    if curl -fsS "http://localhost:$PORT/" >/dev/null 2>&1; then
        READY=1
        break
    fi
    sleep 0.25
done

if [ "$READY" -eq 1 ]; then
    echo "   ✅ Server is running!"
    echo ""

    # Try to open browser
    if command -v xdg-open > /dev/null; then
        xdg-open "http://localhost:$PORT" 2>/dev/null || true
    elif command -v firefox > /dev/null; then
        firefox "http://localhost:$PORT" 2>/dev/null &
    elif command -v google-chrome > /dev/null; then
        google-chrome "http://localhost:$PORT" 2>/dev/null &
    fi

    echo "========================================"
    echo "  ACCID is running! (PID: $ACCID_PID)"
    echo "========================================"
    echo ""
    echo "URL: http://localhost:$PORT"
    echo ""
    echo "Press Ctrl+C to stop ACCID"
    echo ""

    # Wait for ACCID process
    wait $ACCID_PID
else
    echo ""
    echo "ERROR: Server failed to start"
    echo ""
    echo "Check if port $PORT is already in use:"
    echo "  netstat -tuln | grep $PORT"
    echo ""
    kill $ACCID_PID 2>/dev/null || true
    rm -f /tmp/accid_server.pid
    exit 1
fi
EOF

# Make the launcher executable
chmod +x "$LAUNCHER_NAME"

echo ""
echo "========================================"
echo "  Launcher Created!"
echo "========================================"
echo ""
echo "Created: $LAUNCHER_NAME"
echo ""
echo "Features:"
echo "  - Port checking (prevents duplicate instances)"
echo "  - Automatic permission fixing"
echo "  - Browser auto-open"
echo "  - Clean shutdown handling"
echo ""
echo "Users can run this file to start ACCID on Linux:"
echo "  ./$LAUNCHER_NAME"
echo ""
