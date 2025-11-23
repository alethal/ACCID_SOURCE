#!/bin/bash
# ============================================================================
# PROJECT LAUNCHER - ${DEV_PROJECT}
# Full React environment setup for standalone use
# ============================================================================

cd "$(dirname "$0")"
PROJECT_DIR="$(pwd)"

echo "🚀 Starting ${DEV_PROJECT} Environment..."

# Check if this is a React project
if [[ -f "package.json" ]]; then
    echo "⚛️  React project detected!"
    
    # Install dependencies if needed
    if [[ ! -d "node_modules" ]]; then
        echo "📦 Installing dependencies..."
        npm install
    fi
    
    # Check if user wants dev or built version
    echo ""
    echo "Choose your option:"
    echo "1) 🔥 Development server (live reload)"
    echo "2) 📦 Build & preview (production)"
    echo "3) 📄 Simple file server (current files)"
    read -p "Enter choice (1-3): " choice
    
    case $choice in
        1)
            echo "🔥 Starting development server..."
            npm run dev
            ;;
        2)
            echo "📦 Building for production..."
            npm run build
            echo "🌐 Starting preview server..."
            python3 -m http.server 9847 &
            SERVER_PID=$!
            sleep 2
            open "http://localhost:9847/dist/" 2>/dev/null || xdg-open "http://localhost:9847/dist/"
            wait $SERVER_PID
            ;;
        3)
            # Fall through to simple server
            ;;
    esac
fi

# Simple file server (fallback or choice 3)
if lsof -Pi :9847 -sTCP:LISTEN -t >/dev/null 2>&1; then
    echo "⚠️  Port 9847 in use - opening browser to existing server"
    open "http://localhost:9847/" 2>/dev/null || xdg-open "http://localhost:9847/"
    exit 0
fi

python3 -m http.server 9847 &
SERVER_PID=$!

trap 'kill $SERVER_PID 2>/dev/null' EXIT

sleep 2
open "http://localhost:9847/" 2>/dev/null || xdg-open "http://localhost:9847/"

echo "✅ ${DEV_PROJECT} running on http://localhost:9847/"
echo "🛑 Press Ctrl+C to stop"

wait $SERVER_PID
