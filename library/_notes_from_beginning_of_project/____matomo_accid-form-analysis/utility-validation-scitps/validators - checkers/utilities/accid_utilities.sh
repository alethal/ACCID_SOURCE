#!/bin/bash
# ============================================================================
# ACCID UTILITIES - Shared functions used in ACCID build scripts
# Source this file to get access to common ACCID functions
# ============================================================================

# Colors for output (reusable across scripts)
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# ============================================================================
# DASHBOARD LAUNCH UTILITY
# ============================================================================

# Utility function to launch ACCID dashboard
launch_accid_dashboard() {
    local launch_type="$1"  # "quick", "rebuild", or "interactive"

    # Make sure we have the ACCID_DASHBOARD variables
    ACCID_DASHBOARD_PORT=${ACCID_DASHBOARD_PORT:-"8000"}
    ACCID_DASHBOARD_URL=${ACCID_DASHBOARD_URL:-"http://localhost:8000"}

    case "$launch_type" in
        "quick")
            echo "🚀 Quick starting dashboard..."
            echo "📍 URL: $ACCID_DASHBOARD_URL"
            ;;
        "rebuild")
            echo "🚀 Starting dashboard to view your rebuilt templates..."
            echo "📍 URL: $ACCID_DASHBOARD_URL"
            ;;
        "interactive")
            echo ""
            echo "🤔 Would you like to start the ACCID dashboard now?"
            echo "   1) Yes - Start dashboard and open browser"
            echo "   2) Yes - Start dashboard (no browser)"
            echo "   3) No - Just show me the commands"
            echo ""
            read -p "Choose option (1-3): " dashboard_choice

            case $dashboard_choice in
                1)
                    echo "🌐 Starting dashboard with browser..."
                    echo "📍 URL: $ACCID_DASHBOARD_URL"
                    ;;
                2)
                    echo "🌐 Starting dashboard (no browser)..."
                    echo "📍 URL: $ACCID_DASHBOARD_URL"
                    ;;
                3)
                    echo "📋 Manual start commands:"
                    echo ""
                    echo "To start the ACCID dashboard later:"
                    if [[ -f "$PRIVATE_DIR/start_server.py" ]]; then
                        echo "  cd $PRIVATE_DIR"
                        echo "  python3 start_server.py"
                    else
                        echo "  cd $ACCID_DIR"
                        echo "  python3 -m http.server $ACCID_DASHBOARD_PORT"
                    fi
                    echo ""
                    echo "Then open: $ACCID_DASHBOARD_URL"
                    echo ""
                    echo -e "${GREEN}✨ Setup complete! Dashboard ready when you are.${NC}"
                    return 0
                    ;;
                *)
                    echo "🔄 Invalid choice. Starting dashboard anyway..."
                    echo "📍 URL: $ACCID_DASHBOARD_URL"
                    ;;
            esac
            ;;
    esac

    # Try to open browser (for quick, rebuild, and interactive options 1)
    if [[ "$launch_type" != "interactive" ]] || [[ "$dashboard_choice" == "1" ]]; then
        if command -v open >/dev/null 2>&1; then
            # macOS
            open "$ACCID_DASHBOARD_URL" &
        elif command -v xdg-open >/dev/null 2>&1; then
            # Linux
            xdg-open "$ACCID_DASHBOARD_URL" &
        elif command -v start >/dev/null 2>&1; then
            # Windows
            start "$ACCID_DASHBOARD_URL" &
        fi
    fi

    # Start the server
    if [[ -f "$PRIVATE_DIR/start_server.py" ]]; then
        echo "🐍 Using custom Python server..."
        cd "$PRIVATE_DIR"
        python3 start_server.py
    else
        echo "📡 Using built-in Python server..."
        cd "$ACCID_DIR"
        python3 -m http.server "$ACCID_DASHBOARD_PORT"
    fi
}

# ============================================================================
# OTHER SHARED UTILITIES (for future expansion)
# ============================================================================

# Function to validate ACCID environment
validate_accid_environment() {
    local required_vars=("$@")

    for var in "${required_vars[@]}"; do
        if [[ -z "${!var}" ]]; then
            echo -e "${RED}❌ Missing required variable: $var${NC}"
            return 1
        fi
    done

    echo -e "${GREEN}✅ Environment validated${NC}"
    return 0
}

# Function to safely source ACCID Blotter
source_accid_blotter() {
    local blotter_path="$1"

    if [[ ! -f "$blotter_path" ]]; then
        echo -e "${RED}❌ ACCID Blotter not found: $blotter_path${NC}"
        return 1
    fi

    source "$blotter_path"
    echo -e "${GREEN}✅ ACCID Blotter loaded${NC}"
    return 0
}

echo "✅ ACCID utilities loaded"