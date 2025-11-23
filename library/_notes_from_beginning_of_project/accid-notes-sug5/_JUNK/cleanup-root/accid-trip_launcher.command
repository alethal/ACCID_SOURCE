#!/bin/bash
# ============================================================================
# A.C.C.I.D. LAUNCHER SCRIPT - SIMPLIFIED & CLEAN
# With proper demo mode management
# ============================================================================

set -e  # Exit on any error

# IMPORTANT: Change to the script's directory
cd "$(dirname "$0")"
ACCID_DIR="$(pwd)"

# Establish our directory structure
export ACCID_TRIP_DIR="$ACCID_DIR/accid_trip"

echo "📁 Establishing working directory..."
echo "Working in: $ACCID_TRIP_DIR"

# this info is written to a file for the form to read
# =================================================
# Write launcher info to a file the form can read
cat > "$ACCID_TRIP_DIR/dashboard/private/.accid_launcher_info.json" << EOF
{
  "ACCID_DIR": "$ACCID_DIR",
  "ACCID_TRIP_DIR": "$ACCID_TRIP_DIR",
  "LAUNCH_TIME": "$(date -Iseconds)",
  "LAUNCHER_VERSION": "1.0"
}
EOF

echo "📁 Launcher info written for form to use"




# ============================================================================
# FIRST THING: ENSURE ALL SCRIPTS ARE EXECUTABLE (for new downloads)
# ============================================================================
echo "🔧 Setting execute permissions on ACCID_TRIP_DIR scripts..."

# Core scripts (with debugging)
echo "Setting permissions on core scripts..."
chmod +x dashboard/private/setup_accid_script.sh 2>/dev/null || echo "⚠️ setup_accid_script.sh not found"
chmod +x template_builder.sh 2>/dev/null || echo "⚠️ template_builder.sh not found"
chmod +x dashboard/private/start_server.py 2>/dev/null || echo "⚠️ start_server.py not found"

# Utility scripts (with debugging)
echo "Setting permissions on utility scripts..."
chmod +x dashboard/utilities/demo_cleanup_service.sh 2>/dev/null || echo "⚠️ demo_cleanup_service.sh not found"
chmod +x dashboard/utilities/accid_utilities.sh 2>/dev/null || echo "⚠️ accid_utilities.sh not found"
chmod +x dashboard/utilities/accid_key_cleanup_utility.sh 2>/dev/null || echo "⚠️ accid_key_cleanup_utility.sh not found"
chmod +x dashboard/private/start_server.sh 2>/dev/null || echo "⚠️ start_server.sh not found"

# Validation scripts (with debugging)
echo "Setting permissions on validation scripts..."
chmod +x dashboard/validation/validate_templates.sh 2>/dev/null || echo "⚠️ validate_templates.sh not found"
chmod +x dashboard/validation/validate_preflight.sh 2>/dev/null || echo "⚠️ validate_preflight.sh not found"
chmod +x dashboard/validation/validate_exports.sh 2>/dev/null || echo "⚠️ validate_exports.sh not found"
chmod +x dashboard/validation/validate_architecture.sh 2>/dev/null || echo "⚠️ validate_architecture.sh not found"

echo "✅ Execute permissions set on all scripts"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
NC='\033[0m' # No Color

echo -e "${BLUE}🚀 A.C.C.I.D. Launcher${NC}"
echo "======================"

# ============================================================================
# CLEAN UP ANY LEFTOVER DEMO MODE
# ============================================================================

# Simpliecho -e "${GREEN}✅ System validation complete${NC}"

# Show the main menu (handles demo flag management internally)

# Source demo cleanup (with error handling)
if [[ -f "$ACCID_TRIP_DIR/dashboard/utilities/demo_cleanup_service.sh" ]]; then
    echo "🔧 Loading demo cleanup service..."
    source "$ACCID_TRIP_DIR/dashboard/utilities/demo_cleanup_service.sh"
    echo "🧹 Running demo cleanup..."
    cleanup_demo_mode || {
        echo -e "${YELLOW}⚠️ Demo cleanup had issues, continuing anyway...${NC}"
    }
    echo "✅ Demo cleanup service complete"
else
    echo -e "${YELLOW}⚠️ Demo cleanup service not found, skipping...${NC}"
fi

echo "🚀 Proceeding to startup menu..."

# ============================================================================
# DEMO FLAG MANAGEMENT (called by menu options)
# ============================================================================
set_demo_mode() {
    local demo_mode_file="$ACCID_TRIP_DIR/.demo_mode"
    echo -e "${PURPLE}🎬 Setting demo mode...${NC}"
    touch "$demo_mode_file"
    echo "✅ Demo flag set - will be cleaned up after demo"
}

clear_demo_mode() {
    local demo_mode_file="$ACCID_TRIP_DIR/.demo_mode"
    if [[ -f "$demo_mode_file" ]]; then
        rm -f "$demo_mode_file"
        echo -e "${BLUE}🧹 Demo mode cleared${NC}"
    fi
}

# ============================================================================
# LAUCCH SCRIPTS
# ============================================================================

launch_accid_dashboard() {
    local mode="$1"

    echo "🚀 Starting ACCID Dashboard (mode: $mode)..."

    # Start Python bridge first
    echo "🐍 Starting Python bridge..."
    python3 run_setup.py &
    BRIDGE_PID=$!

    # Wait a moment for bridge to start
    sleep 2

    # Handle existing server on port 9847
    if lsof -Pi :9847 -sTCP:LISTEN -t >/dev/null 2>&1; then
        echo -e "${YELLOW}⚠️  Port 9847 is already in use${NC}"
        echo "  1) Kill existing server and continue"
        echo "  2) Open browser to existing server"
        echo "  3) Open MAIN in browser"
        echo "  4) Exit"
        read -p "Choose option (1-4): " choice

        case $choice in
            1)
                pkill -f "python3 -m http.server 9847" || true
                sleep 2
                ;;
            2)
                open "http://localhost:9847/accid_trip/accid_taker.html" 2>/dev/null ||
                xdg-open "http://localhost:9847/accid_trip/accid_taker.html" 2>/dev/null
                return 0
                ;;
            3)
                open "http://localhost:9847/accid_trip/main.html" 2>/dev/null ||
                xdg-open "http://localhost:9847/accid_trip/main.html" 2>/dev/null
                return 0
                ;;
            *) echo "Invalid choice. Returning to menu."; return 1 ;;
        esac
    fi

    echo -e "${GREEN}✅ Starting dashboard server...${NC}"

    # Start dashboard server in background
    python3 -m http.server 9847 &
    SERVER_PID=$!

    # Cleanup function
    cleanup() {
        echo ""
        echo -e "${YELLOW}🔄 Stopping servers...${NC}"
        kill $SERVER_PID 2>/dev/null || true
        kill $BRIDGE_PID 2>/dev/null || true
        echo -e "${GREEN}✅ Servers stopped${NC}"
        exit 0
    }

    # Set trap to cleanup on Ctrl+C or script exit
    trap cleanup SIGINT SIGTERM EXIT

    # Wait for servers to start
    echo "⏳ Waiting for servers to start..."
    sleep 3

    echo -e "${GREEN}✅ Both servers started successfully${NC}"
    echo "🐍 Bridge running on: http://localhost:9848"
    echo "🌐 Dashboard running on: http://localhost:9847"

    # Open browser to dashboard
    url="http://localhost:9847/accid_taker.html"
    open "$url" 2>/dev/null || xdg-open "$url" 2>/dev/null

    echo ""
    echo -e "${GREEN}🎉 A.C.C.I.D. Ready!${NC}"
    echo "🛑 To stop both servers: Press Ctrl+C"

    # Keep both servers running
    wait
}

rebuild_templates_only() {
    echo -e "${YELLOW}🔧 Rebuilding templates only...${NC}"

    if [[ -f "template_builder.sh" ]]; then
        chmod +x template_builder.sh
        ./template_builder.sh
        echo -e "${GREEN}✅ Templates rebuilt${NC}"
    else
        echo -e "${RED}❌ template_builder.sh not found${NC}"
    fi

    echo ""
    read -p "Press Enter to return to menu..."
    show_startup_menu
}

run_validation() {
    echo -e "${BLUE}🔍 Running validation checks...${NC}"

    # Run validation scripts if they exist
    validation_scripts=(
        "dashboard/validation/validate_architecture.sh"
        "dashboard/validation/validate_templates.sh"
        "dashboard/validation/validate_preflight.sh"
    )

    for script in "${validation_scripts[@]}"; do
        if [[ -f "$script" ]]; then
            echo "Running: $script"
            chmod +x "$script"
            "$script" || echo "⚠️ $script had issues"
        else
            echo "⚠️ $script not found"
        fi
    done

    echo -e "${GREEN}✅ Validation complete${NC}"
    echo ""
    read -p "Press Enter to return to menu..."
    show_startup_menu
}

# ============================================================================
# SIMPLE, CLEAN STARTUP MENU
# ============================================================================
show_startup_menu() {
    echo ""
    echo -e "${YELLOW}🎯 What would you like to do?${NC}"
    echo ""
    echo -e "${PURPLE}📺 TRY A DEMO${NC}"
    echo "   1) Demo - See how ACCID works (safe to try)"
    echo ""
    echo -e "${GREEN}🚀 GET TO WORK${NC}"
    echo "   2) New Project - Start fresh"
    echo "   3) Check out - Main.html"
    echo "   4) Continue/Switch Projects - Use project manager"
    echo "   5) Templates Only - Rebuild files (advanced)"
    echo "   6) Validate - Check for problems"
    echo ""
    echo "   7) Exit"
    echo ""
    read -p "Choose option (1-6): " choice

    case $choice in
        1)
            echo -e "${PURPLE}🎬 Starting demo mode...${NC}"
            set_demo_mode
            launch_accid_dashboard "demo"
            ;;
        2)
            echo -e "${GREEN}🆕 Starting new project...${NC}"
            clear_demo_mode  # Ensure no demo mode
            launch_accid_dashboard "new"
            ;;

        3)  open "http://localhost:9847/accid_trip/main.html" 2>/dev/null ||
            xdg-open "http://localhost:9847/accid_trip/main.html" 2>/dev/null
            return 0
            ;;
        4)
            echo -e "${BLUE}🔄 Loading project manager...${NC}"
            clear_demo_mode  # Ensure no demo mode
            launch_accid_dashboard "continue"
            ;;
        5)
            echo -e "${YELLOW}🔧 Rebuilding templates only...${NC}"
            rebuild_templates_only
            ;;
        6)
            echo -e "${BLUE}🔍 Running validation...${NC}"
            run_validation
            ;;
        7)
            echo -e "${GREEN}👋 Goodbye!${NC}"
            exit 0
            ;;
        *)
            echo -e "${RED}❌ Invalid choice. Please try again.${NC}"
            show_startup_menu
            ;;
    esac
}


# ============================================================================
# RUN THE STARTUP MENU
# ============================================================================

show_startup_menu
