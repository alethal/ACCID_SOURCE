#!/bin/bash
# Syncs built executables + runtime files to ACCID folder for packaging

set -e

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
SOURCE_DIR="$(dirname "$SCRIPT_DIR")"  # ACCID_SOURCE
ACCID_DIR="$(dirname "$SOURCE_DIR")/ACCID"  # Up one more level

echo -e "${BLUE}=== ACCID Clean Sync ===${NC}"
echo -e "${BLUE}Source: $SOURCE_DIR${NC}"
echo -e "${BLUE}Destination: $ACCID_DIR${NC}"
echo ""

# Create ACCID directory if it doesn't exist
mkdir -p "$ACCID_DIR"

# Sync with careful exclusions
echo -e "${BLUE}Syncing files...${NC}"

rsync -av --del \
    --exclude='.DS_Store' \
    --exclude='._*' \
    --exclude='__pycache__' \
   --exclude='*.pyc' \
    --exclude='.git' \
    --exclude='.venv' \
    --exclude='node_modules/' \
    --exclude='*.log' \
    --exclude='build/' \
    --exclude='dist/' \
    --exclude='.env' \
    "$SOURCE_DIR/" "$ACCID_DIR/"

echo ""
echo -e "${GREEN}=== Sync Complete! ===${NC}"
echo ""
echo -e "${BLUE}ACCID folder ready at: $ACCID_DIR${NC}"
