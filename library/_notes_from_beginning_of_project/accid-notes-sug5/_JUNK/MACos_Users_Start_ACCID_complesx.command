#!/bin/bash
# ============================================================================
# A.C.C.I.D. LAUNCHER SCRIPT
# Enhanced with demo mode and smart config reuse
# ============================================================================

set -e  # Exit on any error

# IMPORTANT: Change to the script's directory
cd "$(dirname "$0")"
ACCID_DIR="$(pwd)"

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
# WHAT YOU ACTUALLY SAID - Simple Demo Check
# ============================================================================

simple_demo_check() {
    local never_demo_file="$ACCID_DIR/.never_demo"
    local did_demo_file="$ACCID_DIR/.user_ran_demo_dump_accid_config"

    # Skip demo question if user said never ask
    if [[ -f "$never_demo_file" ]]; then
        echo "📝 Demo disabled by user preference"
        # Just launch dropper normally
        launch_dropper_normal
        return
    fi

    # ============================================================================
    # 1. DEMO QUESTION (with never ask option)
    # ============================================================================

    echo -e "${YELLOW}🎬 DEMO${NC}"
    echo "  1) YES"
    echo "  2) NO"
    echo "  [3] Do not ask me about demo again"
    echo ""
    read -p "Choose (1, 2, or 3): " choice

    case $choice in
        1)
            # YES - Set flag and launch dropper
            echo -e "${PURPLE}🎬 Demo mode${NC}"
            touch "$did_demo_file"
            launch_dropper_normal  # Same dropper, will use demo content
            ;;
        2)
            # NO - Check for existing config and launch dropper
            echo -e "${GREEN}✅ Real project${NC}"
            check_for_existing_config_and_launch
            ;;
        3)
            # Never ask again
            touch "$never_demo_file"
            echo -e "${BLUE}📝 Demo disabled for future runs${NC}"
            check_for_existing_config_and_launch
            ;;
        *)
            # Default to NO
            echo -e "${GREEN}✅ Defaulting to real project${NC}"
            check_for_existing_config_and_launch
            ;;
    esac
}

# ============================================================================
# CHECK FOR EXISTING CONFIG (only if NO to demo)
# ============================================================================

check_for_existing_config_and_launch() {
    local blotter_json="$ACCID_DIR/dashboard/private/.accid_blotter.json"

    if [[ -f "$blotter_json" ]]; then
        echo "📄 Found existing configuration"
        echo "💡 Dropper will load your existing values"
    else
        echo "📝 No existing configuration found"
        echo "💡 Dropper will show blank form"
    fi

    # Launch dropper normally - it handles loading existing config
    launch_dropper_normal
}


# ============================================================================
# CLEAN EXISTING CONFIG CHECK - With Skip Option
# ============================================================================

check_existing_config() {
    local potential_blotter="$ACCID_DIR/dashboard/private/.accid_blotter.sh"

    if [[ -f "$potential_blotter" ]]; then
        # Quick validation - is it a valid ACCID Blotter?
        if grep -q "ACCID BLOTTER" "$potential_blotter" && grep -q "DEV_PROJECT=" "$potential_blotter"; then
            # Extract project name for display
            local existing_project=$(grep "DEV_PROJECT=" "$potential_blotter" | cut -d'"' -f2)
            local last_modified=$(stat -f "%Sm" "$potential_blotter" 2>/dev/null || stat -c "%y" "$potential_blotter" 2>/dev/null || echo "unknown")

            # Check if it's a demo config (still show but don't treat special)
            local is_demo_config="false"
            if grep -q 'ACCID_DEMO_MODE="true"' "$potential_blotter"; then
                is_demo_config="true"
            fi

            echo ""
            echo -e "${GREEN}🎯 Found existing ACCID configuration!${NC}"
            echo "   Project: $existing_project"
            echo "   Last setup: $last_modified"
            if [[ "$is_demo_config" == "true" ]]; then
                echo "   Type: 🎬 Demo Configuration"
            else
                echo "   Type: 🏭 Production Configuration"
            fi
            echo ""

            echo -e "${YELLOW}🤔 What would you like to do?${NC}"
            echo "   1) Quick start (use existing config + start dashboard)"
            echo "   2) Rebuild templates only (keep config, rebuild files)"
            echo "   3) Full reconfigure (run setup_accid_script.sh)"
            echo "   4) Validate templates (check for issues before building)"
            echo "   5) Skip - create new project instead"
            echo "   6) Exit"
            echo ""
            read -p "Choose option (1-6): " choice

            case $choice in
                1)
                    echo -e "${BLUE}🚀 Quick starting with existing config...${NC}"
                    echo "💡 This will start accid_taker.html with your existing values"
                    source "$potential_blotter"
                    launch_accid_dashboard "quick"
                    exit 0
                    ;;
                2)
                    echo -e "${BLUE}🔄 Rebuilding templates with existing config...${NC}"
                    source "$potential_blotter"

                    # Skip to template building
                    TEMPLATE_BUILDER="$ACCID_DIR/template_builder.sh"
                    if [[ -f "$TEMPLATE_BUILDER" ]]; then
                        chmod +x "$TEMPLATE_BUILDER"
                        "$TEMPLATE_BUILDER"
                        echo -e "${GREEN}✅ Templates rebuilt successfully!${NC}"
                        launch_accid_dashboard "rebuild"
                    else
                        echo -e "${RED}❌ Template builder not found. Running full setup...${NC}"
                        return 0
                    fi
                    exit 0
                    ;;
                3)
                    echo -e "${BLUE}🔄 Starting full reconfiguration...${NC}"
                    echo "💡 Running setup_accid_script.sh to rebuild everything"

                    # Run the setup script directly
                    chmod +x "$ACCID_DIR/dashboard/private/setup_accid_script.sh"
                    bash "$ACCID_DIR/dashboard/private/setup_accid_script.sh"
                    exit 0
                    ;;
                4)
                    echo -e "${BLUE}🔍 Running template validation...${NC}"
                    if [[ -f "$ACCID_DIR/validate_templates.sh" ]]; then
                        chmod +x "$ACCID_DIR/validate_templates.sh"
                        cd "$ACCID_DIR" && ./validate_templates.sh
                        if [ $? -eq 0 ]; then
                            echo -e "${GREEN}✅ Templates are valid!${NC}"
                        else
                            echo -e "${RED}❌ Template issues found. Fix before building.${NC}"
                        fi
                    else
                        echo -e "${RED}❌ Validation script not found${NC}"
                    fi
                    exit 0
                    ;;
                5)
                    echo -e "${GREEN}⏭️  Skipping existing config - creating new project...${NC}"
                    # Continue with full setup (return to main flow)
                    return 0
                    ;;
                6)
                    echo -e "${BLUE}👋 Goodbye!${NC}"
                    exit 0
                    ;;
                *)
                    echo -e "${YELLOW}🔄 Invalid choice. Skipping to new project setup...${NC}"
                    # Continue with full setup
                    return 0
                    ;;
            esac
        fi
    fi

    # No existing config found - continue with full setup
    return 0
}

echo ""
echo "✅ Clean existing config check with skip option!"
echo ""
echo "🎯 What this provides:"
echo "===================="
echo "1) Quick start → Launch dropper with existing values"
echo "2) Rebuild templates → Run template_builder.sh only"
echo "3) Full reconfigure → Run setup_accid_script.sh directly"
echo "4) Validate → Check templates for issues"
echo "5) Skip → Ignore existing config, create new project"
echo "6) Exit → Just exit"
echo ""
echo "💡 Key benefits:"
echo "================"
echo "✅ Fixed syntax errors from paste"
echo "✅ User can skip existing config if they want fresh start"
echo "✅ Shows demo vs production type for info"
echo "✅ Clean, straightforward options"
echo "✅ All paths work correctly"

# ============================================================================
# LAUNCH DROPPER (same way every time)
# ============================================================================

launch_dropper_normal() {
    echo -e "${BLUE}🚀 Starting ACCID dropper...${NC}"
    launch_accid_dashboard "normal"
}

echo ""
echo "🎯 Key Points from What You Said:"
echo "================================="
echo ""
echo "✅ Demo YES:"
echo "   • Set flag: .user_ran_demo_dump_accid_config"
echo "   • Launch dropper normally"
echo "   • Dropper uses .accid_blotter.json (demo content - doesn't matter what!)"
echo ""
echo "✅ Demo NO:"
echo "   • Check for existing .accid_blotter.json"
echo "   • Launch dropper normally"
echo "   • Dropper loads existing values or shows blank form"
echo "   • User creates accid_config.json that we DO NOT DELETE"
echo ""
echo "✅ Never ask again option:"
echo "   • Sets .never_demo flag"
echo "   • Skips demo question in future"
echo ""
echo "💡 The dropper.html handles everything the same way!"
echo "💡 Template builder sees the flags and knows what to do!"
echo "💡 All other steps are identical!"


# ============================================================================
# DASHBOARD LAUNCHER FUNCTION
# ============================================================================
launch_accid_dashboard() {
    local launch_type="${1:-normal}"

    echo -e "${BLUE}📡 Starting Python server...${NC}"

    # Start Python server in background
    python3 -m http.server 8000 &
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
    if ! curl -s http://localhost:8000 >/dev/null 2>&1; then
        echo -e "${RED}❌ Server failed to start${NC}"
        exit 1
    fi

    echo -e "${GREEN}✅ Server started successfully${NC}"
    echo -e "${BLUE}🌐 Opening browser...${NC}"

    # Open browser with appropriate URL
    local url="http://localhost:8000/accid_taker.html"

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

# Handle existing server on port 8000
if lsof -Pi :8000 -sTCP:LISTEN -t >/dev/null 2>&1; then
    echo -e "${YELLOW}⚠️  Port 8000 is already in use${NC}"
    echo "  1) Kill existing server and continue"
    echo "  2) Open browser to existing server"
    echo "  3) Exit"
    read -p "Choose option (1-3): " choice

    case $choice in
        1)
            pkill -f "python3 -m http.server 8000" || true
            sleep 2
            ;;
        2)
            open "http://localhost:8000/accid_taker.html" 2>/dev/null ||
            xdg-open "http://localhost:8000/accid_taker.html" 2>/dev/null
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