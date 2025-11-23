#!/bin/bash
# ============================================================================
# A.C.C.I.D. MINIMAL LAUNCHER - JUST START THE SERVER
# ============================================================================

set -e  # Exit on any error

# Change to script directory
cd "$(dirname "$0")"

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m'

echo -e "${BLUE}🚀 A.C.C.I.D. Server Launcher${NC}"
echo "=============================="

# Basic validations
if [[ ! -f "accid_taker.html" ]]; then
    echo -e "${RED}❌ Error: accid_taker.html not found${NC}"
    echo "Please run this script from the ACCID directory"
    exit 1
fi

if ! command -v python3 >/dev/null 2>&1; then
    echo -e "${RED}❌ Python 3 not found${NC}"
    echo "Please install Python 3 first"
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

echo -e "${GREEN}✅ Starting server...${NC}"

# Start Python server in background
python3 -m http.server 9847 &
SERVER_PID=$!

# Cleanup function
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

# Test if server is running
if ! curl -s http://localhost:9847 >/dev/null 2>&1; then
    echo -e "${RED}❌ Server failed to start${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Server started successfully${NC}"

# Open browser
url="http://localhost:9847/accid_taker.html"

OPENED=false
if command -v open >/dev/null 2>&1; then
    open "$url" && OPENED=true
elif command -v xdg-open >/dev/null 2>&1; then
    xdg-open "$url" && OPENED=true
elif command -v start >/dev/null 2>&1; then
    start "$url" && OPENED=true
fi

echo ""
echo -e "${GREEN}🎉 A.C.C.I.D. Ready!${NC}"
echo "==================="
echo -e "${BLUE}📋 Server Info:${NC}"
echo "   🌐 URL: $url"
echo "   🆔 PID: $SERVER_PID"
echo ""

if [ "$OPENED" = false ]; then
    echo -e "${YELLOW}💡 Browser didn't open automatically${NC}"
    echo "   Manually open: $url"
    echo ""
fi

echo -e "${BLUE}🛑 To stop the server: Press Ctrl+C${NC}"
echo -e "${YELLOW}⏳ Server running...${NC}"

# Keep server running
wait $SERVER_PID