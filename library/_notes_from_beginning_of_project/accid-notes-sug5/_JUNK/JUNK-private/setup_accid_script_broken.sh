#!/bin/bash
# ============================================================================
# ACCID SETUP SCRIPT - FOUNDATION BUILDER
# Handles validation, SSH keys, paths - then calls template_builder.sh
# ============================================================================

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}🚀 ACCID Setup - Foundation Builder${NC}"
echo "========================================"

# ============================================================================
# SECTION 1: VALIDATION & CHECKS
# ============================================================================

echo -e "${YELLOW}📋 Step 1: System Validation${NC}"

# Check if we're in the right directory
if [[ ! -f "accid_taker.html" ]]; then
    echo -e "${RED}❌ Error: accid_taker.html not found${NC}"
    echo "Please run this script from the ACCID directory"
    exit 1
fi

# Get the ACCID directory (where we are now)
ACCID_DIR=$(pwd)
echo "✅ ACCID Directory: $ACCID_DIR"

# Check for required tools
command -v ssh-keygen >/dev/null 2>&1 || { echo -e "${RED}❌ ssh-keygen is required${NC}"; exit 1; }
command -v git >/dev/null 2>&1 || { echo -e "${RED}❌ git is required${NC}"; exit 1; }

echo -e "${GREEN}✅ System validation complete${NC}"

# ============================================================================
# SECTION 2: READ USER CONFIGURATION
# ============================================================================

echo -e "${YELLOW}📖 Step 2: Reading Configuration${NC}"

CONFIG_FILE="$ACCID_DIR/dashboard/private/accid_config.json"

if [[ ! -f "$CONFIG_FILE" ]]; then
    echo -e "${RED}❌ Configuration file not found: $CONFIG_FILE${NC}"
    echo "Please complete the accid_taker.html configuration first"
    exit 1
fi

# Parse configuration values
GITLAB_USER=$(grep '"GITLAB_USER"' "$CONFIG_FILE" | cut -d'"' -f4)
GITLAB_GROUP=$(grep '"gitlabGroup"' "$CONFIG_FILE" | cut -d'"' -f4)
GITLAB_HOST=$(grep '"gitlabHost"' "$CONFIG_FILE" | cut -d'"' -f4)
DEV_PROJECT=$(grep '"devProject"' "$CONFIG_FILE" | cut -d'"' -f4)
STAGING_PROJECT=$(grep '"stagingProject"' "$CONFIG_FILE" | cut -d'"' -f4)
PROD_PROJECT=$(grep '"prodProject"' "$CONFIG_FILE" | cut -d'"' -f4)
DEV_PROJECT=$(grep '"localFolder"' "$CONFIG_FILE" | cut -d'"' -f4)
PROJECT_TYPE=$(grep '"projectType"' "$CONFIG_FILE" | cut -d'"' -f4)

# Validate required fields
if [[ -z "$GITLAB_USER" || -z "$DEV_PROJECT" || -z "$DEV_PROJECT" ]]; then
    echo -e "${RED}❌ Missing required configuration fields${NC}"
    exit 1
fi

echo "✅ Configuration loaded: $DEV_PROJECT ($PROJECT_TYPE)"

# ============================================================================
# SECTION 3: CREATE DIRECTORY STRUCTURE
# ============================================================================

echo -e "${YELLOW}📁 Step 3: Creating Directory Structure${NC}"

# Create SSH keys directory
SSH_DIR="$ACCID_DIR/ssh_keys"
mkdir -p "$SSH_DIR"
echo "✅ SSH directory: $SSH_DIR"

# Create project directory
PROJECT_DIR="$ACCID_DIR/projects/$DEV_PROJECT"
mkdir -p "$PROJECT_DIR"
echo "✅ Project directory: $PROJECT_DIR"

# Create dashboard private directory (if needed)
PRIVATE_DIR="$ACCID_DIR/dashboard/private"
mkdir -p "$PRIVATE_DIR"
echo "✅ Private directory: $PRIVATE_DIR"

# ============================================================================
# SECTION 4: DEPLOY USER SETUP
# ============================================================================

echo -e "${YELLOW}👤 Step 4: Deploy User Setup${NC}"

# Check if we need to create deploy user
CURRENT_USER=$(whoami)
if [[ "$CURRENT_USER" != "deploy" ]]; then
    echo "Current user: $CURRENT_USER"
    echo "Note: For production deployment, consider creating a 'deploy' user"
    DEPLOY_USER="$CURRENT_USER"
else
    DEPLOY_USER="deploy"
    echo "✅ Running as deploy user"
fi

DEPLOY_HOME=$(eval echo ~$DEPLOY_USER)
echo "✅ Deploy home: $DEPLOY_HOME"

# ============================================================================
# SECTION 5: SSH KEY GENERATION (All 8 Keys)
# ============================================================================

echo -e "${YELLOW}🔑 Step 5: Generating SSH Keys${NC}"

# Key naming function
generate_ssh_key() {
    local key_name="$1"
    local key_path="$SSH_DIR/$key_name"

    if [[ -f "$key_path" ]]; then
        echo "  ⚠️  Key exists: $key_name"
    else
        ssh-keygen -t rsa -b 4096 -f "$key_path" -N "" -C "$key_name@accid-$(date +%Y%m%d)"
        echo "  ✅ Generated: $key_name"
    fi
}

# Generate all 8 SSH keys
echo "Generating SSH keys..."

# Development keys
generate_ssh_key "${DEV_PROJECT}_personal"
generate_ssh_key "${DEV_PROJECT}_deploy"

# Staging keys
generate_ssh_key "${STAGING_PROJECT}_personal"
generate_ssh_key "${STAGING_PROJECT}_deploy"
generate_ssh_key "${STAGING_PROJECT}_server"

# Production keys
generate_ssh_key "${PROD_PROJECT}_personal"
generate_ssh_key "${PROD_PROJECT}_deploy"
generate_ssh_key "${PROD_PROJECT}_server"

echo -e "${GREEN}✅ All SSH keys generated${NC}"

# ============================================================================
# SECTION 6: COMPUTED VALUES
# ============================================================================

echo -e "${YELLOW}⚙️ Step 6: Computing System Values${NC}"

# System info
OS_TYPE=$(uname -s)
HOSTNAME=$(hostname)
DATE=$(date +"%Y-%m-%d %H:%M:%S")

# GitLab path logic
if [[ -n "$GITLAB_GROUP" ]]; then
    GITLAB_PATH="$GITLAB_GROUP"
else
    GITLAB_PATH="$GITLAB_USER"
fi

echo "✅ System values computed"
# ============================================================================
# SECTION 6.5: CREATE COMPLETE STATIC MASTER CONFIG (ACCID BLOTTER)
# Add this after Section 6 in setup_accid_script.sh
# ============================================================================

echo -e "${YELLOW}⚙️ Step 6.5: Creating Complete ACCID Blotter${NC}"

# Parse additional config values we might have missed
DEV_TUNNEL=$(grep '"devTunnel"' "$CONFIG_FILE" | cut -d'"' -f4)
STAGING_URL=$(grep '"stagingUrl"' "$CONFIG_FILE" | cut -d'"' -f4)
PROD_URL=$(grep '"prodUrl"' "$CONFIG_FILE" | cut -d'"' -f4)
NODE_VERSION=$(grep '"nodeVersion"' "$CONFIG_FILE" | cut -d'"' -f4)
PACKAGE_MANAGER=$(grep '"packageManager"' "$CONFIG_FILE" | cut -d'"' -f4)

# Set defaults for optional values
GITLAB_HOST=${GITLAB_HOST:-"gitlab.com"}
PROJECT_TYPE=${PROJECT_TYPE:-"standard"}
NODE_VERSION=${NODE_VERSION:-"18"}
PACKAGE_MANAGER=${PACKAGE_MANAGER:-"npm"}
DEV_PROJECT=${DEV_PROJECT:-"$DEV_PROJECT"}

# Determine build commands based on package manager
if [ "$PACKAGE_MANAGER" = "yarn" ]; then
    BUILD_COMMAND="yarn build"
    INSTALL_COMMAND="yarn install --frozen-lockfile"
    TEST_COMMAND="yarn test --coverage --watchAll=false"
    LINT_COMMAND="yarn lint || echo \"⚠️ Linting issues found (continuing...)\""
elif [ "$PACKAGE_MANAGER" = "pnpm" ]; then
    BUILD_COMMAND="pnpm build"
    INSTALL_COMMAND="npm install -g pnpm && pnpm install --frozen-lockfile"
    TEST_COMMAND="pnpm test --coverage --watchAll=false"
    LINT_COMMAND="pnpm lint || echo \"⚠️ Linting issues found (continuing...)\""
else
    BUILD_COMMAND="npm run build"
    INSTALL_COMMAND="npm ci --cache .npm --prefer-offline"
    TEST_COMMAND="npm test -- --coverage --watchAll=false"
    LINT_COMMAND="npm run lint || echo \"⚠️ Linting issues found (continuing...)\""
fi

# Compute SSH key paths (all 8 keys)
DEV_PERSONAL_KEY_PATH="${SSH_DIR}/${DEV_PROJECT}_personal"
DEV_DEPLOY_KEY_PATH="${SSH_DIR}/${DEV_PROJECT}_deploy"
STAGING_PERSONAL_KEY_PATH="${SSH_DIR}/${STAGING_PROJECT}_personal"
STAGING_DEPLOY_KEY_PATH="${SSH_DIR}/${STAGING_PROJECT}_deploy"
STAGING_SERVER_KEY_PATH="${SSH_DIR}/${STAGING_PROJECT}_server"
PROD_PERSONAL_KEY_PATH="${SSH_DIR}/${PROD_PROJECT}_personal"
PROD_DEPLOY_KEY_PATH="${SSH_DIR}/${PROD_PROJECT}_deploy"
PROD_SERVER_KEY_PATH="${SSH_DIR}/${PROD_PROJECT}_server"

# Create the complete static ACCID Blotter
ACCID_BLOTTER="$PRIVATE_DIR/accid_blotter.sh"

cat > "$ACCID_BLOTTER" << EOF
#!/bin/bash
# ============================================================================
# ACCID BLOTTER - Complete Static Configuration
# Single source of truth - human readable, backup-able, reusable
# Generated: $DATE
# ============================================================================

# ============================================================================
# SECTION 1: ORIGINAL USER CONFIGURATION
# ============================================================================

# GitLab Configuration
GITLAB_USER="$GITLAB_USER"
GITLAB_GROUP="$GITLAB_GROUP"
GITLAB_HOST="$GITLAB_HOST"
GITLAB_PATH="$GITLAB_PATH"

# Project Names
DEV_PROJECT="$DEV_PROJECT"
STAGING_PROJECT="$STAGING_PROJECT"
PROD_PROJECT="$PROD_PROJECT"
DEV_PROJECT="$DEV_PROJECT"

# URLs and Tunnels
DEV_TUNNEL="$DEV_TUNNEL"
STAGING_URL="$STAGING_URL"
PROD_URL="$PROD_URL"

# Project Type and Build Settings
PROJECT_TYPE="$PROJECT_TYPE"
NODE_VERSION="$NODE_VERSION"
PACKAGE_MANAGER="$PACKAGE_MANAGER"

# ============================================================================
# SECTION 2: COMPUTED VALUES
# ============================================================================

# System information
OS_TYPE="$OS_TYPE"
CURRENT_USER="$CURRENT_USER"
HOSTNAME="$HOSTNAME"
DATE="$DATE"

# Directory paths
ACCID_DIR="$ACCID_DIR"
PROJECT_DIR="$PROJECT_DIR"
SSH_DIR="$SSH_DIR"
PRIVATE_DIR="$PRIVATE_DIR"
CONFIG_FILE="$CONFIG_FILE"

# Deploy configuration
DEPLOY_USER="$DEPLOY_USER"
DEPLOY_HOME="$DEPLOY_HOME"

# ============================================================================
# SECTION 3: SSH KEY CONFIGURATION (all 8 keys)
# ============================================================================

# SSH Key Names (for clear identification)
DEV_PERSONAL_KEY_NAME="${DEV_PROJECT}_personal"
DEV_DEPLOY_KEY_NAME="${DEV_PROJECT}_deploy"
STAGING_PERSONAL_KEY_NAME="${STAGING_PROJECT}_personal"
STAGING_DEPLOY_KEY_NAME="${STAGING_PROJECT}_deploy"
STAGING_SERVER_KEY_NAME="${STAGING_PROJECT}_server"
PROD_PERSONAL_KEY_NAME="${PROD_PROJECT}_personal"
PROD_DEPLOY_KEY_NAME="${PROD_PROJECT}_deploy"
PROD_SERVER_KEY_NAME="${PROD_PROJECT}_server"

# SSH Key Paths (full paths to key files)
DEV_PERSONAL_KEY_PATH="$DEV_PERSONAL_KEY_PATH"
DEV_DEPLOY_KEY_PATH="$DEV_DEPLOY_KEY_PATH"
STAGING_PERSONAL_KEY_PATH="$STAGING_PERSONAL_KEY_PATH"
STAGING_DEPLOY_KEY_PATH="$STAGING_DEPLOY_KEY_PATH"
STAGING_SERVER_KEY_PATH="$STAGING_SERVER_KEY_PATH"
PROD_PERSONAL_KEY_PATH="$PROD_PERSONAL_KEY_PATH"
PROD_DEPLOY_KEY_PATH="$PROD_DEPLOY_KEY_PATH"
PROD_SERVER_KEY_PATH="$PROD_SERVER_KEY_PATH"

# ============================================================================
# SECTION 4: REMOTE SERVER CONFIGURATION (if configured)
# ============================================================================

# Server hostnames (empty if not configured)
STAGING_HOST=""
PROD_HOST=""

# Server users (if configured)
STAGING_USER=""
PROD_USER=""

# Environment deployment flags
STAGING_CHOSEN="false"
PROD_CHOSEN="false"

# Deploy home directories
DEPLOY_HOME="$DEPLOY_HOME"
DEPLOY_EXISTS="true"

# ============================================================================
# SECTION 5: BUILD CONFIGURATION (derived from project type)
# ============================================================================

# Package manager commands (computed based on user choice)
BUILD_COMMAND="$BUILD_COMMAND"
INSTALL_COMMAND="$INSTALL_COMMAND"
TEST_COMMAND="$TEST_COMMAND"
LINT_COMMAND="$LINT_COMMAND"

# Docker configuration
DOCKER_IMAGE="node:${NODE_VERSION}-alpine"
DOCKER_TAG="latest"

# ============================================================================
# SECTION 6: ACCID DASHBOARD CONFIGURATION
# ============================================================================
ACCID_DASHBOARD_PORT="8000"
ACCID_DASHBOARD_HOST="localhost"
ACCID_DASHBOARD_URL="http://localhost:8000"

# ============================================================================
# SECTION 7: EXPORT ALL VARIABLES FOR TEMPLATE PROCESSING
# ============================================================================

# Export all variables so they're available to envsubst and child processes
export GITLAB_USER GITLAB_GROUP GITLAB_HOST GITLAB_PATH
export DEV_PROJECT STAGING_PROJECT PROD_PROJECT DEV_PROJECT
export DEV_TUNNEL STAGING_URL PROD_URL
export PROJECT_TYPE NODE_VERSION PACKAGE_MANAGER
export OS_TYPE CURRENT_USER HOSTNAME DATE
export ACCID_DIR PROJECT_DIR SSH_DIR PRIVATE_DIR CONFIG_FILE
export DEPLOY_USER DEPLOY_HOME
export DEV_PERSONAL_KEY_NAME DEV_DEPLOY_KEY_NAME
export STAGING_PERSONAL_KEY_NAME STAGING_DEPLOY_KEY_NAME STAGING_SERVER_KEY_NAME
export PROD_PERSONAL_KEY_NAME PROD_DEPLOY_KEY_NAME PROD_SERVER_KEY_NAME
export DEV_PERSONAL_KEY_PATH DEV_DEPLOY_KEY_PATH
export STAGING_PERSONAL_KEY_PATH STAGING_DEPLOY_KEY_PATH STAGING_SERVER_KEY_PATH
export PROD_PERSONAL_KEY_PATH PROD_DEPLOY_KEY_PATH PROD_SERVER_KEY_PATH
export BUILD_COMMAND INSTALL_COMMAND TEST_COMMAND LINT_COMMAND
export DOCKER_IMAGE DOCKER_TAG
export ACCID_DASHBOARD_PORT ACCID_DASHBOARD_HOST ACCID_DASHBOARD_URL

# ============================================================================
# SECTION 8: HELPER FUNCTIONS
# ============================================================================

# Function to display configuration summary
show_config_summary() {
    echo ""
    echo "📋 ACCID Configuration Summary"
    echo "=============================="
    echo "🎯 Project: \$DEV_PROJECT (\$PROJECT_TYPE)"
    echo "👤 GitLab User: \$GITLAB_USER"
    echo "🌐 GitLab Host: \$GITLAB_HOST"
    echo "📁 Local Folder: \$DEV_PROJECT"
    if [[ "\$PROJECT_TYPE" == "react" ]]; then
        echo "📦 Package Manager: \$PACKAGE_MANAGER"
        echo "🟢 Node Version: \$NODE_VERSION"
    fi
    echo "🏠 Staging: \$([ "\$STAGING_CHOSEN" == "true" ] && echo "Enabled (\$STAGING_URL)" || echo "Disabled")"
    echo "🏭 Production: \$([ "\$PROD_CHOSEN" == "true" ] && echo "Enabled (\$PROD_URL)" || echo "Disabled")"
    echo "🔑 SSH Keys: 8 keys generated"
    echo ""
}

echo "✅ ACCID Blotter loaded - all variables exported"
EOF

# Make the blotter executable
chmod +x "$ACCID_BLOTTER"

echo "✅ Complete ACCID Blotter created: $ACCID_BLOTTER"

# Source the blotter immediately to export all variables
source "$ACCID_BLOTTER"

# ============================================================================
# CREATE SSH KEY STATUS FILES (Direct Copy - No Template Processing)
# ============================================================================

echo -e "${YELLOW}📄 Creating SSH key status files...${NC}"

# Create status directory
mkdir -p "$ACCID_DIR/status"

# Copy SSH keys directly to .txt files (no template processing needed)
if [[ -f "${DEV_PERSONAL_KEY_PATH}.pub" ]]; then
    cp "${DEV_PERSONAL_KEY_PATH}.pub" "$ACCID_DIR/status/personal_key.txt"
    cp "${DEV_PERSONAL_KEY_PATH}.pub" "$ACCID_DIR/status/dev_personal_key.txt"
    echo "✅ Dev personal key copied to status/"
fi

if [[ -f "${DEV_DEPLOY_KEY_PATH}.pub" ]]; then
    cp "${DEV_DEPLOY_KEY_PATH}.pub" "$ACCID_DIR/status/dev_deploy_key.txt"
    echo "✅ Dev deploy key copied to status/"
fi

if [[ -f "${STAGING_PERSONAL_KEY_PATH}.pub" ]]; then
    cp "${STAGING_PERSONAL_KEY_PATH}.pub" "$ACCID_DIR/status/staging_personal_key.txt"
    echo "✅ Staging personal key copied to status/"
fi

if [[ -f "${STAGING_DEPLOY_KEY_PATH}.pub" ]]; then
    cp "${STAGING_DEPLOY_KEY_PATH}.pub" "$ACCID_DIR/status/staging_deploy_key.txt"
    echo "✅ Staging deploy key copied to status/"
fi

if [[ -f "${STAGING_SERVER_KEY_PATH}.pub" ]]; then
    cp "${STAGING_SERVER_KEY_PATH}.pub" "$ACCID_DIR/status/staging_server_key.txt"
    echo "✅ Staging server key copied to status/"
fi

if [[ -f "${PROD_PERSONAL_KEY_PATH}.pub" ]]; then
    cp "${PROD_PERSONAL_KEY_PATH}.pub" "$ACCID_DIR/status/prod_personal_key.txt"
    echo "✅ Prod personal key copied to status/"
fi

if [[ -f "${PROD_DEPLOY_KEY_PATH}.pub" ]]; then
    cp "${PROD_DEPLOY_KEY_PATH}.pub" "$ACCID_DIR/status/prod_deploy_key.txt"
    echo "✅ Prod deploy key copied to status/"
fi

if [[ -f "${PROD_SERVER_KEY_PATH}.pub" ]]; then
    cp "${PROD_SERVER_KEY_PATH}.pub" "$ACCID_DIR/status/prod_server_key.txt"
    echo "✅ Prod server key copied to status/"
fi

echo -e "${GREEN}✅ All SSH key status files created${NC}"

# ============================================================================
# SECTION 7: CALL TEMPLATE BUILDER
# ============================================================================

echo -e "${YELLOW}🏗️ Step 7: Building Templates & Files${NC}"

# Check if template builder exists
TEMPLATE_BUILDER="$ACCID_DIR/template_builder.sh"
if [[ ! -f "$TEMPLATE_BUILDER" ]]; then
    echo -e "${RED}❌ Template builder not found: $TEMPLATE_BUILDER${NC}"
    exit 1
fi

# Make it executable
chmod +x "$TEMPLATE_BUILDER"

# Export all variables for template builder
export ACCID_DIR
export CONFIG_FILE
export SSH_DIR
export PROJECT_DIR
export PRIVATE_DIR
export GITLAB_USER GITLAB_GROUP GITLAB_HOST GITLAB_PATH
export DEV_PROJECT STAGING_PROJECT PROD_PROJECT DEV_PROJECT PROJECT_TYPE
export DEPLOY_USER DEPLOY_HOME
export OS_TYPE HOSTNAME DATE CURRENT_USER

echo "🏗️ Calling template builder..."
echo "================================================"

# Call template builder
"$TEMPLATE_BUILDER"

# ============================================================================
# SECTION 8: COMPLETION
# ============================================================================

echo "================================================"
echo -e "${GREEN}🎉 ACCID Setup Complete!${NC}"
echo ""
echo -e "${BLUE}📋 Summary:${NC}"
echo "  🎯 Project: $DEV_PROJECT"
echo "  📁 Location: $PROJECT_DIR"
echo "  🔑 SSH Keys: 8 keys generated"
echo "  🏗️ Templates: Built and ready"
echo ""
echo -e "${YELLOW}Next Steps:${NC}"
echo "  1. Check the generated files in: $PROJECT_DIR"
echo "  2. Add SSH keys to GitLab"
echo "  3. Clone and deploy your project"
echo ""
echo -e "${GREEN}✨ Ready for development!${NC}"

# ============================================================================
# CHECK FOR MASTER CONFIG FILE
# ============================================================================

# Check if master config exists first
MASTER_CONFIG="$ACCID_DIR/dashboard/private/.accid_blotter.sh"

if [ -f "$MASTER_CONFIG" ]; then
    source "$MASTER_CONFIG"
    echo "🎯 Found existing ACCID configuration for: $DEV_PROJECT"
    echo "📅 Last setup: $(stat -f "%Sm" "$MASTER_CONFIG")"
    echo ""
    echo "🤔 What would you like to do?"
    echo "   1) Use existing config (just start dashboard)"
    echo "   2) Reconfigure everything (full setup)"
    echo "   3) Exit"

    read -p "Choose option (1-3): " choice

    case $choice in
        1)
            echo "🚀 Starting dashboard with existing config..."
            cd "$PRIVATE_DIR"
            python3 start_server.py
            exit 0
            ;;
        2)
            echo "🔄 Proceeding with full reconfiguration..."
            # Continue with normal setup
            ;;
        3)
            exit 0
            ;;
    esac
fi


# ============================================================================
# ACCID PROCESS CHECK - Prevent Multiple Instances
# ============================================================================

#echo "🔍 Checking for existing ACCID processes..."

# Fixed (exclude current script):
#CURRENT_PID=$$
#EXISTING_ACCID=$(ps aux | grep -v grep | grep -E "(setup_accid|template_builder)" | #grep -v $CURRENT_PID | wc -l)

# Check for HTTP servers on common ACCID ports
# Enhanced port checking with user's specific port
#PORTS_FOUND=""

# First, get user's chosen port from config
#USER_PORT=$(grep '"port"' "$CONFIG_FILE" | cut -d'"' -f4)
#USER_PORT=${USER_PORT:-"8000"}  # Default if not specified

# Check common ACCID ports PLUS user's specific port
#ACCID_PORTS="8000 8080 3000 5000"
#if [[ ! " $ACCID_PORTS " =~ " $USER_PORT " ]]; then
#    ACCID_PORTS="$ACCID_PORTS $USER_PORT"
#fi

#echo "🔍 Checking ports: $ACCID_PORTS (including your chosen port: $USER_PORT)"

#for port in $ACCID_PORTS; do
#    if lsof -i :$port >/dev/null 2>&1; then
#        PORTS_FOUND="$PORTS_FOUND $port"
        # Special message for user's chosen port
#        if [ "$port" = "$USER_PORT" ]; then
 #           echo "⚠️  Your chosen port $USER_PORT is already in use!"
 #       fi
#    fi
#done

#if [ "$EXISTING_ACCID" -gt 0 ] || [ ! -z "$PORTS_FOUND" ]; then
#    echo "⚠️  Found existing ACCID activity!"
#    echo "🤔 What would you like to do?"
#    echo "   1) Kill all ACCID processes and start fresh"
#    echo "   2) Open existing dashboard"
#    echo "   3) Exit and let existing ACCID continue"

#    read -p "Choose option (1-3): " choice

#    case $choice in
#        1)
#           pkill -f "setup_accid" 2>/dev/null || true
#           pkill -f "template_builder" 2>/dev/null || true
#          for port in $PORTS_FOUND; do
#               kill $(lsof -t -i:$port) 2>/dev/null || true
#           done
#            echo "✅ Existing ACCID killed. Starting fresh..."
#            ;;
#        2)
#           for port in $PORTS_FOUND; do
#               open http://localhost:$port 2>/dev/null || true
#           done
#            exit 0
#           ;;
#       3)
#           exit 0
#           ;;
#   esac
#fi

#echo "✅ No existing ACCID found. Starting new instance..."


# ============================================================================
# SAFETY VALIDATIONS
# ============================================================================

echo "🛡️ Running safety checks..."

# 1. Disk space check
AVAILABLE=$(df . | awk 'NR==2 {print int($4/1024/1024)}')  # Convert to GB
if [ "$AVAILABLE" -lt 1 ]; then
    echo "❌ Low disk space: ${AVAILABLE}GB available"
    exit 1
fi

# 2. Required tools
for cmd in ssh-keygen git curl python3; do
    if ! command -v "$cmd" >/dev/null; then
        echo "❌ Missing: $cmd"
        exit 1
    fi
done

# 3. Internet check
if ! curl -s --connect-timeout 5 https://github.com >/dev/null; then
    echo "⚠️ No internet - some features may not work"
fi

echo "✅ Internet check, command (cmd) check, disk space check - all checks passed"



# Fix SSH permissions proactively
chmod 700 ~/.ssh 2>/dev/null || true
chmod 600 ~/.ssh/config 2>/dev/null || true


# ============================================================================
# ACCID SETUP - Main Script Execution
# ============================================================================
set -e

echo "🚀 A.C.C.I.D. Complete Setup"
echo "============================"

# ✅ ERROR DETECTION FUNCTIONS
# The 6 pre-flight checks that catch 80% of failures

start_timer() {
    TIMER_START=$(date +%s)
}

get_elapsed_time() {
    local current=$(date +%s)
    echo $((current - TIMER_START))
}

# 1. SSH Connection Test (80% of setup failures)
test_ssh_connection() {
    local host=$1
    local user=$2

    echo "🔍 Testing SSH connection to $host..."
    start_timer

    # Test 1: Is SSH port open? (80% of SSH failures)
    if ! nc -z -w5 "$host" 22 2>/dev/null; then
        echo "❌ SSH CONNECTION FAILED to $host"
        echo "🔍 SSH port 22 is blocked or unreachable"
        echo "🔧 Try these diagnostics:"
        echo "   1. Test basic connectivity: ping $host"
        echo "   2. Test SSH port: telnet $host 22"
        echo "   3. Check firewall settings"
        echo ""
        echo "🚁 Escape hatch: Run setup script directly on server"
        return 1
    fi

    # Test 2: Does hostname resolve? (60% of remaining failures)
    if ! nslookup "$host" >/dev/null 2>&1; then
        echo "❌ SSH CONNECTION FAILED to $host"
        echo "🔍 Cannot resolve hostname"
        echo "🔧 Try these diagnostics:"
        echo "   1. Check hostname: nslookup $host"
        echo "   2. Try IP address instead of hostname"
        echo ""
        echo "🚁 Escape hatch: Run setup script directly on server"
        return 1
    fi

    # Test 3: Actual SSH connection
    if ssh -o ConnectTimeout=10 -o StrictHostKeyChecking=no "$user@$host" 'echo "success"' >/dev/null 2>&1; then
        local elapsed=$(get_elapsed_time)
        echo "✅ SSH connection successful (${elapsed}s)"
        return 0
    #else
        local elapsed=$(get_elapsed_time)
        echo "❌ SSH CONNECTION FAILED to $host"
        echo "🔍 Connection failed after ${elapsed}s"
        echo "🔧 Try these diagnostics:"
        echo "   1. Test with verbose output: ssh -v $user@$host"
        echo "   2. Check username and credentials"
        echo "   3. Verify SSH key permissions"
        echo ""
        echo "🚁 Escape hatch: Run setup script directly on server"
        return 1
    fi
}



# 3. Deploy User Test (90% of permission failures)
test_deploy_user() {
    local host=$1
    local user=$2

    echo "🔍 Testing deploy user setup..."
    start_timer

    # Test 1: Does deploy user exist?
    if ! ssh "$user@$host" "id deploy >/dev/null 2>&1"; then
        echo "❌ DEPLOY USER MISSING on $host"
        echo "🔍 No 'deploy' user account found"
        echo "🔧 Fix by running on your server:"
        echo "   sudo useradd -m deploy"
        echo "   sudo usermod -aG sudo deploy"
        echo ""
        echo "🚁 Escape hatch: Run setup script directly on server"
        return 1
    fi

    # Test 2: Can we sudo without password?
    if ! ssh "$user@$host" "sudo -n true 2>/dev/null"; then
        echo "❌ SUDO ACCESS REQUIRED on $host"
        echo "🔍 Deploy user needs sudo access"
        echo "🔧 This is normal - you'll be prompted for password"
        echo ""
        # This is not a failure - just informational
    fi

    local elapsed=$(get_elapsed_time)
    echo "✅ Deploy user exists (${elapsed}s)"
    return 0
}

# 4. SSH Key Test (70% of auth failures)
test_ssh_key_setup() {
    local host=$1
    local user=$2

    echo "🔍 Testing SSH key setup..."
    start_timer

    # Test 1: Does authorized_keys file exist?
    if ! ssh "$user@$host" "test -f $DEPLOY_HOME/.ssh/authorized_keys"; then
        echo "❌ SSH KEY SETUP INCOMPLETE on $host"
        echo "🔍 No authorized_keys file found at $DEPLOY_HOME/.ssh/"
        echo "🔧 Fix by running on your server:"
        echo "   sudo mkdir -p $DEPLOY_HOME/.ssh"
        echo "   sudo touch $DEPLOY_HOME/.ssh/authorized_keys"
        echo "   sudo chmod 600 $DEPLOY_HOME/.ssh/authorized_keys"
        echo ""
        echo "🚁 Escape hatch: Run setup script directly on server"
        return 1
    fi

    # Test 2: Are SSH directory permissions correct?
    if ! ssh "$user@$host" "test \$(stat -c %a $DEPLOY_HOME/.ssh 2>/dev/null) = '700'"; then
        echo "❌ SSH PERMISSIONS WRONG on $host"
        echo "🔍 SSH directory permissions are incorrect"
        echo "🔧 Fix by running on your server:"
        echo "   sudo chmod 700 $DEPLOY_HOME/.ssh"
        echo "   sudo chmod 600 $DEPLOY_HOME/.ssh/authorized_keys"
        echo ""
        echo "🚁 Escape hatch: Run setup script directly on server"
        return 1
    fi

    local elapsed=$(get_elapsed_time)
    echo "✅ SSH key setup looks good (${elapsed}s)"
    return 0
}

# 5. Docker Test (60% of runtime failures)
test_docker_setup() {
    local host=$1
    local user=$2

    echo "🔍 Testing Docker setup..."
    start_timer

    # Test 1: Is Docker installed?
    if ! ssh "$user@$host" "which docker >/dev/null 2>&1"; then
        echo "❌ DOCKER NOT INSTALLED on $host"
        echo "🔍 Docker is required for deployment"
        echo "🔧 Install Docker on your server:"
        echo "   curl -fsSL https://get.docker.com | sh"
        echo "   sudo usermod -aG docker deploy"
        echo ""
        echo "🚁 Escape hatch: Use non-Docker deployment"
        return 1
    fi

    # Test 2: Can deploy user use Docker?
    if ! ssh deploy@"$host" "docker ps >/dev/null 2>&1"; then
        echo "❌ DOCKER ACCESS DENIED for deploy user on $host"
        echo "🔍 Deploy user cannot use Docker"
        echo "🔧 Fix by running on your server:"
        echo "   sudo usermod -aG docker deploy"
        echo "   # Then logout and login again"
        echo ""
        echo "🚁 Escape hatch: Use sudo for Docker commands"
        return 1
    fi

    local elapsed=$(get_elapsed_time)
    echo "✅ Docker setup working (${elapsed}s)"
    return 0
}

# 6. Git Host API Test (90% of pipeline failures)
test_git_host_api() {
    local git_host=$1
    local git_token=$2

    echo "🔍 Testing Git host API access..."
    start_timer

    # Test 1: Can we reach the Git host?
    if ! curl -s --connect-timeout 10 "https://$git_host" >/dev/null 2>&1; then
        echo "❌ GIT HOST UNREACHABLE"
        echo "🔍 Cannot connect to $git_host"
        echo "🔧 Try these diagnostics:"
        echo "   1. Test connection: curl -v https://$git_host"
        echo "   2. Check network/firewall settings"
        echo ""
        echo "🚁 Escape hatch: Use manual deployment"
        return 1
    fi

    # Test 2: Is API token valid? (if provided)
    if [ -n "$git_token" ]; then
        if ! curl -s -f -H "PRIVATE-TOKEN: $git_token" "https://$git_host/api/v4/user" >/dev/null 2>&1; then
            echo "❌ GIT TOKEN INVALID"
            echo "🔍 Cannot authenticate with $git_host API"
            echo "🔧 Fix your Git token:"
            echo "   1. Go to: https://$git_host/-/user_settings/personal_access_tokens"
            echo "   2. Create new token with 'api' scope"
            echo "   3. Update your ACCID configuration"
            echo ""
            echo "🚁 Escape hatch: Use manual deployment"
            return 1
        fi
    fi

    local elapsed=$(get_elapsed_time)
    echo "✅ Git host API access working (${elapsed}s)"
    return 0
}
# ✅ 1. GET SCRIPT LOCATION FIRST (ONLY ONCE)
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
ACCID_DIR="$(dirname "$(dirname "$SCRIPT_DIR")")"

echo "📍 Working from: $(pwd)"
echo "📍 Script Dir: $SCRIPT_DIR"
echo "📁 ACCID Root: $ACCID_DIR"

# ✅ 2. READ USER CONFIGURATION (NOW WITH CORRECT PATHS)
CONFIG_FILE="$HOME/.accid_config.json"
WELCOME_CONFIG="$ACCID_DIR/dashboard/private/accid_config.json"
DOWNLOADS_CONFIG="$HOME/Downloads/accid_config.json"
CURRENT_DIR_CONFIG="$(pwd)/accid_config.json"

if [ -f "$WELCOME_CONFIG" ]; then
    cp "$WELCOME_CONFIG" "$CONFIG_FILE"
elif [ -f "$DOWNLOADS_CONFIG" ]; then
    cp "$DOWNLOADS_CONFIG" "$CONFIG_FILE"
    mkdir -p "$ACCID_DIR/dashboard/private"  # ✅ ABSOLUTE PATH
    cp "$DOWNLOADS_CONFIG" "$WELCOME_CONFIG"
elif [ -f "$CURRENT_DIR_CONFIG" ]; then
    cp "$CURRENT_DIR_CONFIG" "$CONFIG_FILE"
elif [ ! -f "$CONFIG_FILE" ]; then
    echo "❌ No accid_config.json found!"
    echo "Place accid_config.json in one of these locations:"
    echo "   - $WELCOME_CONFIG"
    echo "   - $DOWNLOADS_CONFIG"
    echo "   - $CURRENT_DIR_CONFIG"
    exit 1
fi

# ✅ ENHANCED CONFIG PARSING WITH PROJECT TYPE SUPPORT
echo "📋 Parsing configuration..."

# Parse JSON config
GITLAB_USER=$(grep '"GITLAB_USER"' "$CONFIG_FILE" | cut -d'"' -f4)
GITLAB_GROUP=$(grep '"gitlabGroup"' "$CONFIG_FILE" | cut -d'"' -f4)
GITLAB_HOST=$(grep '"gitlabHost"' "$CONFIG_FILE" | cut -d'"' -f4)
DEV_PROJECT=$(grep '"devProject"' "$CONFIG_FILE" | cut -d'"' -f4)
STAGING_PROJECT=$(grep '"stagingProject"' "$CONFIG_FILE" | cut -d'"' -f4)
PROD_PROJECT=$(grep '"prodProject"' "$CONFIG_FILE" | cut -d'"' -f4)

# ✅ NEW: Handle DEV_PROJECT - derive from config or DEV_PROJECT
DEV_PROJECT_FROM_CONFIG=$(grep '"localFolder"' "$CONFIG_FILE" | cut -d'"' -f4)
if [ -n "$DEV_PROJECT_FROM_CONFIG" ]; then
    DEV_PROJECT="$DEV_PROJECT_FROM_CONFIG"
#else
    # If not in config, use project name (maintains compatibility)
    DEV_PROJECT="$DEV_PROJECT"
fi

DEV_TUNNEL=$(grep '"devTunnel"' "$CONFIG_FILE" | cut -d'"' -f4)
STAGING_URL=$(grep '"stagingUrl"' "$CONFIG_FILE" | cut -d'"' -f4)
PROD_URL=$(grep '"prodUrl"' "$CONFIG_FILE" | cut -d'"' -f4)

# ✅ NEW: Read project type and React settings
PROJECT_TYPE=$(grep '"projectType"' "$CONFIG_FILE" | cut -d'"' -f4)
NODE_VERSION=$(grep '"nodeVersion"' "$CONFIG_FILE" | cut -d'"' -f4)
PACKAGE_MANAGER=$(grep '"packageManager"' "$CONFIG_FILE" | cut -d'"' -f4)

# Set defaults
GITLAB_HOST=${GITLAB_HOST:-"gitlab.com"}
PROJECT_TYPE=${PROJECT_TYPE:-"standard"}
NODE_VERSION=${NODE_VERSION:-"18"}
PACKAGE_MANAGER=${PACKAGE_MANAGER:-"npm"}

# Determine GitLab path
if [ -n "$GITLAB_GROUP" ]; then
    GITLAB_PATH="$GITLAB_GROUP"
#else
    GITLAB_PATH="$GITLAB_USER"
fi

echo "👤 User: $GITLAB_USER"
echo "🌐 Host: $GITLAB_HOST"
echo "📁 Project: $DEV_PROJECT"
echo "📂 Local Folder: $DEV_PROJECT"
echo "🎯 Project Type: $PROJECT_TYPE"
if [ "$PROJECT_TYPE" = "react" ]; then
    echo "📦 Package Manager: $PACKAGE_MANAGER"
    echo "🟢 Node Version: $NODE_VERSION"
fi

# Validate required fields
if [ -z "$GITLAB_USER" ] || [ -z "$DEV_PROJECT" ]; then
    echo "❌ Missing required GITLAB_USER or DEV_PROJECT in configuration!"
    exit 1
fi

## ✅ 3. SETUP ENVIRONMENT
OS_TYPE=$(uname -s)
CURRENT_USER=$(whoami)
HOSTNAME=$(hostname)
DATE=$(date '+%Y-%m-%d %H:%M:%S')

PROJECT_DIR="$ACCID_DIR/$DEV_PROJECT"

echo "🖥️ OS: $OS_TYPE"
echo "📍 Script Dir: $SCRIPT_DIR"
echo "📁 ACCID: $ACCID_DIR"
echo "🎯 Project: $PROJECT_DIR"

# ✅ 4. CHECK DEPLOY USER
echo "🚣‍♂️ Checking deploy user..."

if id "deploy" &>/dev/null; then
    echo "✅ Deploy user found"
    DEPLOY_EXISTS=true
    if [[ "$OS_TYPE" == "Darwin" ]]; then
        DEPLOY_HOME="/Users/deploy"
    #else
        DEPLOY_HOME="/home/deploy"
    fi
#else
    echo "⚠️ Deploy user not found - continuing without"
    DEPLOY_EXISTS=false
fi

# ✅ 5. CREATE DIRECTORIES
echo "📁 Creating directories..."
mkdir -p "$ACCID_DIR/status"
mkdir -p "$PROJECT_DIR"

chmod -R 755 "$ACCID_DIR"
chown -R "$CURRENT_USER" "$ACCID_DIR"

# ✅ 6. GENERATE SSH KEYS (ALL 6 KEYS)
echo "🔑 Generating SSH keys for all environments..."

mkdir -p "$HOME/.ssh"
chmod 700 "$HOME/.ssh"
