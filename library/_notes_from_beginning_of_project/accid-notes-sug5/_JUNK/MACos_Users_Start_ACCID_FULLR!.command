#!/bin/bash
# ============================================================================
# A.C.C.I.D. LAUNCHER SCRIPT
# Enhanced with demo mode and smart config reuse
# ============================================================================

set -e  # Exit on any error

# IMPORTANT: Change to the script's directory
cd "$(dirname "$0")"
ACCID_DIR="$(pwd)"



# ============================================================================
# FIRST THING: ENSURE ALL SCRIPTS ARE EXECUTABLE (for new downloads)
# ============================================================================
echo "🔧 Setting execute permissions on ACCID scripts..."

# Core scripts
chmod +x dashboard/private/setup_accid_script.sh 2>/dev/null || true
chmod +x template_builder.sh 2>/dev/null || true

# Utility scripts
chmod +x dashboard/utilities/demo_cleanup_service.sh 2>/dev/null || true
chmod +x dashboard/utilities/accid_utilities.sh 2>/dev/null || true
chmod +x dashboard/utilities/accid_key_cleanup_utility.sh 2>/dev/null || true
chmod +x start_server.sh 2>/dev/null || true

# Validation scripts
chmod +x dashboard/validation/validate_templates.sh 2>/dev/null || true
chmod +x dashboard/validation/validate_preflight.sh 2>/dev/null || true
chmod +x dashboard/validation/validate_exports.sh 2>/dev/null || true
chmod +x dashboard/validation/validate_architecture.sh 2>/dev/null || true

echo "✅ Execute permissions set on all scripts"




# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
NC='\033[0m' # No Color

echo -e "${BLUE}🚀 A.C.C.I.D. Configuration Launcher${NC}"
echo "========================================"

# ============================================================================
# FIRST THING: CHECK FOR LEFTOVER DEMO MODE
# ============================================================================

# FIRST: Establish ACCID_DIR before anything else
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ACCID_DIR="$(cd "$SCRIPT_DIR/" && pwd)"  

# Source and run demo cleanup
source "$ACCID_DIR/dashboard/utilities/demo_cleanup_service.sh"
cleanup_demo_mode


# ============================================================================
# SIMPLE DEMO LOGIC
# ============================================================================
check_demo_and_project_preference() {
    local never_demo_file="$ACCID_DIR/.never_demo"
    local demo_mode_file="$ACCID_DIR/.demo_mode"
    local config_file="$ACCID_DIR/dashboard/private/accid_config.json"

    # STEP 1: Demo question (unless disabled)
    if [[ ! -f "$never_demo_file" ]]; then
        echo -e "${YELLOW}🎬 What would you like to do?${NC}"
        echo "  1) DEMO - Try the demo (see how ACCID works)"
        echo "  2) NO DEMO - Configure / Continue a project"
        echo "  3) Never show demo option again"
        echo ""
        read -p "Choose option (1-3): " choice

        case $choice in
            1)
                echo -e "${PURPLE}🎬 Starting demo mode...${NC}"
                touch "$demo_mode_file"
                return 0  # Exit function - keep demo file!
                ;;
            3)
                touch "$never_demo_file"
                echo -e "${BLUE}📝 Demo option disabled${NC}"
                # Fall through to production mode
                ;;
        esac
    fi

    # STEP 2: Production mode - remove any leftover demo flag
    rm -f "$demo_mode_file"
    
    # Check for existing config
    if [[ -f "$config_file" ]]; then
        check_existing_config
    else
        echo -e "${BLUE}🚀 No existing project. Starting configuration...${NC}"
        return 0
    fi
}
# ============================================================================
# EXISTING CONFIG CHOICES
# ============================================================================
check_existing_config() {
    local potential_blotter="$ACCID_DIR/dashboard/private/.accid_blotter.sh"

    if [[ -f "$potential_blotter" ]] && grep -q "DEV_PROJECT=" "$potential_blotter"; then
        local existing_project=$(grep "DEV_PROJECT=" "$potential_blotter" | cut -d'"' -f2)

        echo ""
        echo -e "${GREEN}🎯 Found existing project: $existing_project${NC}"
        echo ""
        echo -e "${YELLOW}🤔 What would you like to do?${NC}"
        echo "   1) FULL WORKFLOW - The complete experience (form → script → templates → dashboard)"
        echo "   2) TEMPLATES ONLY - Just rebuild files, keep config"
        echo "   3) SETUP SCRIPT - Full rebuild without the web form"
        echo "   4) VALIDATE - Check for problems before building"
        echo "   5) SKIP - Start over with new project"
        echo "   6) Exit"
        echo ""
        read -p "Choose option (1-5): " choice

        case $choice in
            1)
                # Quick start - send to accid_taker.html
                echo -e "${BLUE}🚀 Starting dashboard...${NC}"
                return 0  # Goes to accid_taker.html
                ;;
            2)
                # Rebuild templates
                source "$potential_blotter"
                TEMPLATE_BUILDER="$ACCID_DIR/template_builder.sh"
                if [[ -f "$TEMPLATE_BUILDER" ]]; then
                    chmod +x "$TEMPLATE_BUILDER"
                    "$TEMPLATE_BUILDER"
                    return 0  # Then goes to accid_taker.html
                else
                    return 0
                fi
                ;;
            3)
                # Full reconfigure
                echo -e "${BLUE}🔄 Starting full reconfiguration...${NC}"
                return 0  # Goes to accid_taker.html
                ;;
            4)
                # Validate templates
                if [[ -f "$ACCID_DIR/validate_templates.sh" ]]; then
                    chmod +x "$ACCID_DIR/validate_templates.sh"
                    cd "$ACCID_DIR" && ./validate_templates.sh
                fi
                exit 0
                ;;
            5)
                # Skip to new project
                echo -e "${BLUE}⏭️  Skipping existing project...${NC}"
                return 0  # Goes to accid_taker.html
                ;;
            6)
                exit 0
                ;;
            *)
                return 0
                ;;
        esac
    else
        # No valid blotter - go to dropper
        return 0
    fi
}
# ============================================================================
# DASHBOARD LAUNCHER FUNCTION
# ============================================================================
launch_accid_dashboard() {
    local launch_type="${1:-normal}"

    echo -e "${BLUE}📡 Starting Python server...${NC}"

    # Start Python server in background
    python3 -m http.server 9847 &
    SERVER_PID=$!

    # Function to cleanup on exit
    cleanup() {
        echo ""
        echo -e "${YELLOW}🔄 Stopping server...${NC}"
        kill $SERVER_PID 2>/dev/null || true
        echo -e "${GREEN}✅ Server stopped${NC}"
        exit 0
    }

    # Set trap to cleanup on Ctrl+C or script exit
    trap cleanup SIGINT SIGTERM EXIT

    # Wait for server to start
    echo "⏳ Waiting for server to start..."
    sleep 3

    # Test if server is actually running
    if ! curl -s http://localhost:9847 >/dev/null 2>&1; then
        echo -e "${RED}❌ Server failed to start${NC}"
        exit 1
    fi

    echo -e "${GREEN}✅ Server started successfully${NC}"
    echo -e "${BLUE}🌐 Opening browser...${NC}"

    # Open browser with appropriate URL
    local url="http://localhost:9847/accid_taker.html"

    # Open browser
    OPENED=false
    if command -v open >/dev/null 2>&1; then
        # macOS
        open "$url" && OPENED=true
    elif command -v xdg-open >/dev/null 2>&1; then
        # Linux
        xdg-open "$url" && OPENED=true
    elif command -v start >/dev/null 2>&1; then
        # Windows/WSL
        start "$url" && OPENED=true
    fi

    echo ""
    echo -e "${GREEN}🎉 A.C.C.I.D. Configuration Ready!${NC}"
    echo "========================================"
    echo -e "${BLUE}📋 Server Info:${NC}"
    echo "   🌐 URL: $url"
    echo "   🆔 PID: $SERVER_PID"
    echo "   📁 Directory: $(pwd)"
    echo "   🎬 Mode: ${DEMO_FLAG:+Demo}${DEMO_FLAG:-Production}"
    echo ""

    if [ "$OPENED" = false ]; then
        echo -e "${YELLOW}💡 Browser didn't open automatically${NC}"
        echo "   Manually open: $url"
        echo ""
    fi

    echo -e "${BLUE}🛑 To stop the server:${NC}"
    echo "   Press Ctrl+C in this terminal"
    echo ""
    echo -e "${YELLOW}⏳ Server running... (Press Ctrl+C to stop)${NC}"

    # Keep server running until user stops it
    wait $SERVER_PID
}

# ============================================================================
# MAIN EXECUTION FLOW
# ============================================================================

# Check if we're in the right directory
if [[ ! -f "accid_taker.html" ]]; then
    echo -e "${RED}❌ Error: accid_taker.html not found${NC}"
    echo "Please run this script from the ACCID directory"
    exit 1
fi

# Check for Python
if ! command -v python3 >/dev/null 2>&1; then
    echo -e "${RED}❌ Python 3 not found${NC}"
    echo "Please install Python 3 first:"
    echo "  macOS: brew install python3"
    echo "  Ubuntu: apt install python3"
    exit 1
fi

# Handle existing server on port 9847
if lsof -Pi :9847 -sTCP:LISTEN -t >/dev/null 2>&1; then
    echo -e "${YELLOW}⚠️  Port 9847 is already in use${NC}"
    echo "  1) Kill existing server and continue"
    echo "  2) Open browser to existing server"
    echo "  3) Exit"
    read -p "Choose option (1-3): " choice

    case $choice in
        1)
            pkill -f "python3 -m http.server 9847" || true
            sleep 2
            ;;
        2)
            open "http://localhost:9847/accid_taker.html" 2>/dev/null ||
            xdg-open "http://localhost:9847/accid_taker.html" 2>/dev/null
            exit 0
            ;;
        3) exit 0 ;;
        *) echo "Invalid choice. Exiting."; exit 1 ;;
    esac
fi

echo -e "${GREEN}✅ System validation complete${NC}"

# STEP 1: Smart demo + project detection
check_demo_and_project_preference

# If we get here, user chose "create new project" or demo was disabled
# No need to check existing config again since we handled it above

# STEP 2: Continue with full setup
echo -e "${BLUE}🚀 Starting full ACCID setup...${NC}"
launch_accid_dashboard "setup"
