# ============================================================================
# PROJECT LAUNCHER SCRIPT
# ============================================================================

echo "🚀 Creating project launcher..."

# Create project-specific .command file
cat > "$PROJECT_DIR/START_PROJECT.command" << 'EOF'
#!/bin/bash
# ============================================================================
# PROJECT LAUNCHER - ${DEV_PROJECT}
# Skip setup, go straight to dashboard
# ============================================================================

cd "$(dirname "$0")"
PROJECT_DIR="$(pwd)"

echo "🚀 Starting ${DEV_PROJECT} Dashboard..."

# Handle existing server
if lsof -Pi :9847 -sTCP:LISTEN -t >/dev/null 2>&1; then
    echo "⚠️  Port 9847 in use - opening browser to existing server"
    open "http://localhost:9847/" 2>/dev/null || xdg-open "http://localhost:9847/"
    exit 0
fi

# Start server in project directory
python3 -m http.server 9847 &
SERVER_PID=$!

# Cleanup on exit
trap 'kill $SERVER_PID 2>/dev/null' EXIT

sleep 2
open "http://localhost:9847/" 2>/dev/null || xdg-open "http://localhost:9847/"

echo "✅ ${DEV_PROJECT} Dashboard running on http://localhost:9847/"
echo "🛑 Press Ctrl+C to stop"

wait $SERVER_PID
EOF

chmod +x "$PROJECT_DIR/START_PROJECT.command"
echo "✅ Project launcher created: START_PROJECT.command"