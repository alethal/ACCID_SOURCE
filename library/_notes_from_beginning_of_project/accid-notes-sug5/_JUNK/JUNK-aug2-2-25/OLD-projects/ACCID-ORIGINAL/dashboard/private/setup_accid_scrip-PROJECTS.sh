#!/bin/bash
# ============================================================================
# ACCID SETUP SCRIPT - FOUNDATION BUILDER
# Handles validation, SSH keys, paths - then calls template_builder.sh
# ============================================================================

set -e  # Exit on any error


# FIRST: Establish ACCID_DIR before anything else
#SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
#ACCID_DIR="$(cd "$SCRIPT_DIR/../.." && pwd)"  # Go up two levels from dashboard/private/

# Source and run demo cleanup
#source "$ACCID_DIR/dashboard/utilities/demo_cleanup_service.sh"
#cleanup_demo_mode


# ============================================================================
# SECTION 1: LOAD UTILITIES
# ============================================================================

# In dashboard/private/setup_accid_script.sh
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ACCID_DIR="$(cd "$SCRIPT_DIR/../.." && pwd)"  # Go up 2 levels to reach ACCID root

load_accid_utilities() {
    local utility_paths=(
        "$ACCID_DIR/dashboard/utilities/accid_utilities.sh"    # This will now work!
        "$SCRIPT_DIR/../utilities/accid_utilities.sh"         # Alternative relative path
        "$(dirname "$0")/../utilities/accid_utilities.sh"     # Another fallback
    )

    for util_path in "${utility_paths[@]}"; do
        if [[ -f "$util_path" ]]; then
            echo "✅ Loading ACCID utilities from: $util_path"
            source "$util_path"
            return 0
        fi
    done

    echo "❌ ACCID utilities not found"
    echo "🔍 Looking in: ${utility_paths[*]}"
    exit 1
}

load_accid_utilities

echo -e "${BLUE}🚀 ACCID Setup - Foundation Builder${NC}"
echo "========================================"

# ============================================================================
# SECTION 2: SMART ERROR DETECTION
# ============================================================================

echo -e "${YELLOW}📋 Step 2: Smart Error Detection${NC}"

smart_error_check() {
    local context="$1"
    local error_code="$2"

    case "$context" in
        "config_parse")
            if [[ $error_code -ne 0 ]]; then
                echo "❌ CONFIG PARSING FAILED"
                echo "🔍 Your accid_config.json has syntax issues"
                echo "🔧 Most common fixes:"
                echo "   1. Check for missing quotes around values"
                echo "   2. Ensure all values end with comma (except last)"
                echo "   3. Validate JSON: cat accid_config.json | python3 -m json.tool"
                echo ""
                echo "🚁 Quick fix: Re-launch from startup script and re-enter values"
                exit 1
            fi
            ;;
        "ssh_keygen")
            if [[ $error_code -ne 0 ]]; then
                echo "❌ SSH KEY GENERATION FAILED"
                echo "🔍 Cannot create SSH keys in $SSH_DIR"
                echo "🔧 Most common fixes:"
                echo "   1. Check disk space: df -h"
                echo "   2. Check permissions: ls -la $SSH_DIR"
                echo "   3. Try: chmod 755 $SSH_DIR"
                echo ""
                echo "🚁 Quick fix: Run with sudo or change SSH_DIR location"
                exit 1
            fi
            ;;
        "template_missing")
            echo "❌ CI/CD TEMPLATES MISSING"
            echo "🔍 Your templates/ci/ directory is incomplete"
            echo "🔧 Required templates:"
            echo "   - templates/ci/accid-orchestrator-react.yml.template"
            echo "   - templates/ci/standalone-project-react.yml.template"
            echo ""
            echo "🚁 Quick fix: Download latest ACCID release with all templates"
            exit 1
            ;;
        "envsubst_failed")
            echo "❌ TEMPLATE PROCESSING FAILED"
            echo "🔍 envsubst cannot process template variables"
            echo "🔧 Most common causes:"
            echo "   1. Missing envsubst: brew install gettext (Mac) or apt install gettext-base (Linux)"
            echo "   2. Template has undefined variables"
            echo "   3. ACCID Blotter not sourced properly"
            echo ""
            echo "🚁 Quick fix: Install gettext and re-run setup"
            exit 1
            ;;
    esac
}

echo -e "${BLUE}🚀 Smart Error Detection: PASSED${NC}"
echo "========================================"

# ============================================================================
# SECTION 3: PRE-FLIGHT CHECKS
# ============================================================================

echo -e "${YELLOW}📋 Step 3: Pre-Flight Checks${NC}"

preflight_checks() {
    echo "🔍 Running pre-flight checks..."

    # 1. Disk space (catch before SSH key generation)
    AVAILABLE=$(df . | awk 'NR==2 {print int($4/1024/1024)}')
    if [ "$AVAILABLE" -lt 1 ]; then
        echo "❌ INSUFFICIENT DISK SPACE"
        echo "🔍 Only ${AVAILABLE}GB available"
        echo "🔧 Need at least 1GB for ACCID setup"
        echo "🚁 Quick fix: Free up disk space or run in different directory"
        exit 1
    fi

    # 2. Required commands (catch before any operations)
    missing_commands=()
    for cmd in ssh-keygen git envsubst python3; do
        if ! command -v "$cmd" >/dev/null; then
            missing_commands+=("$cmd")
        fi
    done

    if [ ${#missing_commands[@]} -gt 0 ]; then
        echo "❌ MISSING REQUIRED TOOLS"
        echo "🔍 Cannot find: ${missing_commands[*]}"
        echo "🔧 Install missing tools:"
        echo "   Mac: brew install git gettext python3"
        echo "   Ubuntu: apt update && apt install git gettext-base python3 openssh-client"
        echo "   CentOS: yum install git gettext python3 openssh-clients"
        echo ""
        echo "🚁 Quick fix: Install missing tools and re-run setup"
        exit 1
    fi

    # 3. Internet connectivity (warn, don't fail)
    if ! curl -s --connect-timeout 5 https://github.com >/dev/null; then
        echo "⚠️ NO INTERNET CONNECTION"
        echo "🔍 Some ACCID features require internet"
        echo "🔧 GitLab operations and Docker pulls will fail"
        echo "💡 Continue anyway? (y/N)"
        read -r continue_offline
        if [[ ! "$continue_offline" =~ ^[Yy]$ ]]; then
            exit 1
        fi
    fi

    # 4. iCloud sync location warning
    CURRENT_PATH=$(pwd)
    if [[ "$CURRENT_PATH" == *"/Desktop"* ]] || [[ "$CURRENT_PATH" == *"/Documents"* ]] || [[ "$CURRENT_PATH" == *"iCloud"* ]]; then
        echo "⚠️  iCLOUD SYNC WARNING"
        echo "   Current location may have active iCloud sync"
        echo ""
        echo "💡 For best results, avoid active iCloud folders"
        echo "   (if iCloud sync is active, this includes Desktop and Documents folders)"
        echo "   during initial setup"
        echo ""
        echo "🎯 Recommended locations:"
        echo "   • ~/Developer/accid/"
        echo "   • ~/Projects/accid/"
        echo "   • Any non-synced folder"
        echo ""
        read -p "Continue anyway? (y/N): " CONTINUE
        [[ "$CONTINUE" != "y" ]] && exit 1
    fi

    echo "✅ Pre-flight checks passed"
}

# Run pre-flight checks immediately
preflight_checks

echo -e "${BLUE}🚀 PreFlight Checks: PASSED${NC}"
echo "========================================"

# ============================================================================
# SECTION 4: SYSTEM VALIDATION
# ============================================================================

echo -e "${YELLOW}📋 Step 4: System Validation${NC}"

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


??????? how are we[processing this now (all in terminal / browser)
this init is necessary to crate the .accin_blotter.json but THAT is the file
we wil be using to drive the rest of the process.

DO we wnat to addd any fields to the .accid_blotter.json file foom this point?

CUSTOM FIELDS:
what if they create some - how are they processed?

POSSIBLE ADDITOINS:
CREATOIN_DATE:
PROJECT_NOTES:
PROEJCT_OFFSITE_BACKUP_URL:
LAST_UPDATE_DATE:

CLARIFICATIONS:
GIT_REMOTE: git@gitlab.com:demo-user-gitlab/dev-demo.git
GITLAB_REPO: personal / group
(we have GITLAB_GROUP - for group name alreadddy)
GJTLAB_HOST_CUSTOM_DOMAIN:
ACCID_EXPORT_PATH_FULL: (zip file)
ACCID_EXPORT_PATH_FULL_DATE:
${DEV_PROJECT}_EXPORT_PATH: (zip file)
${DEV_PROJECT}_EXPORT_PATH_DATE:

# ============================================================================
# SECTION 6: READ USER CONFIGURATION
# ============================================================================

echo -e "${YELLOW}📖 Step 6: Reading Configuration${NC}"

CONFIG_FILE="$ACCID_DIR/dashboard/private/accid_config.json"

if [[ ! -f "$CONFIG_FILE" ]]; then
    echo -e "${RED}❌ Configuration file not found: $CONFIG_FILE${NC}"
    echo "Please complete the accid_taker.html configuration first"
    exit 1
fi
# Parse configuration values
GITLAB_USER=$(grep '"GITLAB_USER"' "$CONFIG_FILE" | cut -d'"' -f4)
GITLAB_GROUP=$(grep '"GITLAB_GROUP"' "$CONFIG_FILE" | cut -d'"' -f4)
GITLAB_HOST=$(grep '"GITLAB_HOST"' "$CONFIG_FILE" | cut -d'"' -f4)
DEV_PROJECT=$(grep '"DEV_PROJECT"' "$CONFIG_FILE" | cut -d'"' -f4)
STAGING_PROJECT=$(grep '"STAGING_PROJECT"' "$CONFIG_FILE" | cut -d'"' -f4)
PROD_PROJECT=$(grep '"PROD_PROJECT"' "$CONFIG_FILE" | cut -d'"' -f4)
PROJECT_TYPE=$(grep '"PROJECT_TYPE"' "$CONFIG_FILE" | cut -d'"' -f4)

# Parse localhost.run configuration
LHRUN_CUSTOM_DOMAIN=$(grep '"LHRUN_CUSTOM_DOMAIN"' "$CONFIG_FILE" | cut -d'"' -f4)
LHRUN_SUB_DOMAIN=$(grep '"LHRUN_SUB_DOMAIN"' "$CONFIG_FILE" | cut -d'"' -f4)

# Set defaults for empty values
LHRUN_CUSTOM_DOMAIN=${LHRUN_CUSTOM_DOMAIN:-""}
LHRUN_SUB_DOMAIN=${LHRUN_SUB_DOMAIN:-""}

# Validate required fields
if [[ -z "$GITLAB_USER" || -z "$DEV_PROJECT" ]]; then
    echo -e "${RED}❌ Missing required configuration fields${NC}"
    exit 1
fi

echo "✅ Configuration loaded: $DEV_PROJECT ($PROJECT_TYPE)"
if [[ -n "$LHRUN_CUSTOM_DOMAIN" ]]; then
    echo "✅ Localhost.run custom domain: $LHRUN_CUSTOM_DOMAIN"
    echo "✅ Project subdomain: $LHRUN_SUB_DOMAIN"
fi

echo "✅ Configuration loaded: $DEV_PROJECT ($PROJECT_TYPE)"

# ============================================================================
# SECTION 7: CREATE DIRECTORY STRUCTURE
# ============================================================================

DO WE NEED SHORTCUTS!?

echo -e "${YELLOW}📁 Step 7: Creating Directory Structure${NC}"

# Create project directory
PROJECT_DIR="$ACCID_DIR/$DEV_PROJECT"
mkdir -p "$ACCID_DIR/$PROJECT_DIR"
echo "✅ Project directory: $PROJECT_DIR"


# Create SSH keys directory
SSH_DIR="$ACCID_DIR/$PROJECT_DIR/ssh_keys"
mkdir -p "$SSH_DIR"
echo "✅ SSH directory: $SSH_DIR"



# Create dashboard private directory (if needed)
PRIVATE_DIR="$ACCID_DIR/dashboard/private"
mkdir -p "$PRIVATE_DIR"
echo "✅ Private directory: $PRIVATE_DIR"

# ============================================================================
# SECTION 8: DEPLOY USER SETUP
# ============================================================================

echo -e "${YELLOW}👤 Step 8: Deploy User Setup${NC}"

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
# SECTION 9: SSH KEY GENERATION
# ============================================================================

echo -e "${YELLOW}🔑 Step 9: SSH Key Generation${NC}"

# Check for existing ACCID keys and backup if found

DP WE COPY BACKUP TO THIER FOLDER AS WELL?

BACKUP_DIR -

existing_keys=$(ls ~/.ssh/accid_* 2>/dev/null | wc -l)
if [ "$existing_keys" -gt 0 ]; then
    echo "📦 Found existing ACCID keys - creating backup..."
    BACKUP_DIR="$ACCID_DIR/dashboard/backups/ssh_backup_$(date +%Y%m%d_%H%M%S)"
    mkdir -p "$BACKUP_DIR"
    &&
     echo "Backing up to project directory as well"
      mkdir -p "$ACCID_DIR/projects/${DEV_PROJECT}_trip/sugarcube/ssh_keys/ssh_backup_$(date +%Y%m%d_%H%M%S)"
      cp ~/.ssh/accid_* "$ACCID_DIR/projects/${DEV_PROJECT}_trip/sugarcube/ssh_keys/ssh_backup_$(date +%Y%m%d_%H%M%S)/" 2>/dev/null || true

    # Backup all existing ACCID keys
    cp ~/.ssh/accid_* "$$ACCID_DIR/projects/${DEV_PROJECT}_trip/sugarcube/accid_config/accid_config_backup_$(date +%Y%m%d_%H%M%S)" 2>/dev/null || true

    # Backup SSH config entries
    if grep -q "accid" ~/.ssh/config 2>/dev/null; then
        cp ~/.ssh/config "$ACCID_DIR/projects/${DEV_PROJECT}_trip/sugarcube/ssh_keys/ssh_config_backup_$(date +%Y%m%d_%H%M%S)"
    fi

    echo "✅ Existing keys backed up to: $ACCID_DIR/projects/${DEV_PROJECT}_trip/sugarcube/ssh_keys/ssh_backup_$(date +%Y%m%d_%H%M%S)"
    ech0 "✅ Existing keccid_configys backed up to: $ACCID_DIR/projects/${DEV_PROJECT}_trip/sugarcube/accid_config/accid_config_backup_$(date +%Y%m%d_%H%M%S)"
    echo "✅ Existing SSH config backed up to: $ACCID_DIR/projects/${DEV_PROJECT}_trip/sugarcube/ssh_keys/ssh_config_backup_$(date +%Y%m%d_%H%M%S)"
    echo ""
     echo "🔄 Proceeding with new key generation..."
fi

# Key naming function

$SSH_DIR

generate_ssh_key() {
    local key_name="$1"
    #local key_path="$SSH_DIR/$key_name"
  local key_path=""$ACCID_DIR/projects/${DEV_PROJECT}_trip/sugarcube/ssh_keys/$key_name"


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
# SECTION 9v: SSH CONFIG SETUP
# ============================================================================

echo -e "${YELLOW}🔑 Step 9b: SSH Key Generation${NC}"

# Check if running from bridge (non-interactive)
if [[ "$1" == "--auto" ]] || [[ -n "$ACCID_AUTO_MODE" ]]; then
    AUTO_MODE="true"
    echo "🤖 Auto mode: Using defaults for all prompts"
else
    AUTO_MODE="false"
fi

# SSH Configuration Setup
echo ""
echo "🔑 SSH Configuration Setup"
echo "=========================="
if [[ "$AUTO_MODE" == "true" ]]; then
    ADD_SSH_CONFIG="y"
    echo "🤖 Auto-selecting: Add ACCID SSH configuration"
else
    echo "ACCID needs to add SSH configurations for GitLab and your servers."
    echo ""
    echo "🎯 We will:"
    echo "   1. Create ~/.ssh/accid_config (ACCID's SSH settings)"
    echo "   2. Add one line to ~/.ssh/config: 'Include ~/.ssh/accid_config'"
    echo "   3. Your existing SSH config stays completely untouched"
    echo ""
    read -p "Add ACCID SSH configuration? (y/n): " ADD_SSH_CONFIG
fi

if [[ ! "$ADD_SSH_CONFIG" =~ ^[Yy]$ ]]; then
    echo "⏭️  Skipping SSH configuration"
    echo "💡 You can manually add SSH configs later if needed"
    SSH_CONFIG_ADDED="false"
else
    echo "✅ Proceeding with SSH configuration..."
    SSH_CONFIG_ADDED="true"

     cp "~/.ssh/accid_config"  "$ACCID_DIR/projects/${DEV_PROJECT}_trip/sugarcube/ssh_keys/ssh_keys_config/p_$(date +%Y%m%d_%H%M%S)"

    # Show them exactly what we're adding
    echo ""
    echo "📝 We will add this line to ~/.ssh/config:"
    echo "   Include ~/.ssh/accid_config"
    echo ""
    read -p "Continue? (y/n): " CONFIRM_SSH

    if [[ ! "$CONFIRM_SSH" =~ ^[Yy]$ ]]; then
        echo "⏭️  SSH configuration cancelled"
        SSH_CONFIG_ADDED="false"
    fi
fi

# ============================================================================
# SECTION 10: COMPUTE ALL VALUES
# ============================================================================

WHAT ARE WE KEEPING / ADDING

??????? how are we[processing this now (all in terminal / browser)
this init is necessary to crate the .accin_blotter.json but THAT is the file
we wil be using to drive the rest of the process.

DO we wnat to addd any fields to the .accid_blotter.json file foom this point?

CUSTOM FIELDS:
what if they create some - how are they processed?

POSSIBLE ADDITOINS:
CREATOIN_DATE:
PROJECT_NOTES:
PROEJCT_OFFSITE_BACKUP_URL:
LAST_UPDATE_DATE:

CLARIFICATIONS:
GIT_REMOTE: git@gitlab.com:demo-user-gitlab/dev-demo.git
GITLAB_REPO: personal / group
(we have GITLAB_GROUP - for group name alreadddy)
GJTLAB_HOST_CUSTOM_DOMAIN:
ACCID_EXPORT_PATH_FULL: (zip file)
ACCID_EXPORT_PATH_FULL_DATE:
${DEV_PROJECT}_EXPORT_PATH: (zip file)
${DEV_PROJECT}_EXPORT_PATH_DATE:



echo -e "${YELLOW}⚙️ Step 10: Computing All Values${NC}"

# System info
OS_TYPE=$(uname -s)
HOSTNAME=$(hostname)
DATE=$(date +"%Y-%m-%d %H:%M:%S")

#ACCID_DIR=${"$HOME/accid"}


# GitLab path logic
if [[ -n "$GITLAB_GROUP" ]]; then
    GITLAB_PATH="$GITLAB_GROUP"
else
    GITLAB_PATH="$GITLAB_USER"
fi

# Parse additional config values
#DEV_TUNNEL=$(grep '"devTunnel"' "$CONFIG_FILE" | cut -d'"' -f4)
STAGING_URL=$(grep '"STAGING_URL"' "$CONFIG_FILE" | cut -d'"' -f4)
PROD_URL=$(grep '"PROD_URL)"' "$CONFIG_FILE" | cut -d'"' -f4)
NODE_VERSION=$(grep '"NODE_VERSION"' "$CONFIG_FILE" | cut -d'"' -f4)
PACKAGE_MANAGER=$(grep '"PACKAGE_MANAGER"' "$CONFIG_FILE" | cut -d'"' -f4)

# Parse localhost.run configuration
LHRUN_CUSTOM_DOMAIN=$(grep '"LHRUN_CUSTOM_DOMAIN"' "$CONFIG_FILE" | cut -d'"' -f4)
LHRUN_SUB_DOMAIN=$(grep '"LHRUN_SUB_DOMAIN"' "$CONFIG_FILE" | cut -d'"' -f4)

# Set defaults for optional values
GIT_REMOTE=${GIT_REMOTE:-"git@$GITLAB_HOST:$GITLAB_PATH/$DEV_PROJECT.git"}
GITLAB_HOST=${GITLAB_HOST:-"gitlab.com"}
PROJECT_TYPE=${PROJECT_TYPE:-"standard"}
NODE_VERSION=${NODE_VERSION:-"18"}
PACKAGE_MANAGER=${PACKAGE_MANAGER:-"npm"}

# Compute SSH key paths (all 8 keys)
DEV_PERSONAL_KEY_PATH="${SSH_DIR}/${DEV_PROJECT}_personal"
DEV_DEPLOY_KEY_PATH="${SSH_DIR}/${DEV_PROJECT}_deploy"
STAGING_PERSONAL_KEY_PATH="${SSH_DIR}/${STAGING_PROJECT}_personal"
STAGING_DEPLOY_KEY_PATH="${SSH_DIR}/${STAGING_PROJECT}_deploy"
STAGING_SERVER_KEY_PATH="${SSH_DIR}/${STAGING_PROJECT}_server"
PROD_PERSONAL_KEY_PATH="${SSH_DIR}/${PROD_PROJECT}_personal"
PROD_DEPLOY_KEY_PATH="${SSH_DIR}/${PROD_PROJECT}_deploy"
PROD_SERVER_KEY_PATH="${SSH_DIR}/${PROD_PROJECT}_server"

# Determine build commands based on package manager
if [ "$PACKAGE_MANAGER" = "yarn" ]; then
    BUILD_COMMAND="yarn build"
    INSTALL_COMMAND="yarn install --frozen-lockfile"
    TEST_COMMAND="yarn test --coverage --watchAll=false"
    LINT_COMMAND="yarn lint || echo '⚠️ Linting issues found (continuing...)'"
    BUILT_IN_PREVIEW_COMMAND="yarn build && yarn copy-to-preview"
    COPY_TO_PREVIEW_COMMAND="rm -rf public/built-in-preview && cp -r dist public/built-in-preview && echo '✅ Built-in preview updated!'"
elif [ "$PACKAGE_MANAGER" = "pnpm" ]; then
    BUILD_COMMAND="pnpm build"
    INSTALL_COMMAND="npm install -g pnpm && pnpm install --frozen-lockfile"
    TEST_COMMAND="pnpm test --coverage --watchAll=false"
    LINT_COMMAND="pnpm lint || echo '⚠️ Linting issues found (continuing...)'"
    BUILT_IN_PREVIEW_COMMAND="pnpm build && pnpm copy-to-preview"
    COPY_TO_PREVIEW_COMMAND="rm -rf public/built-in-preview && cp -r dist public/built-in-preview && echo '✅ Built-in preview updated!'"
else
    BUILD_COMMAND="npm run build"
    INSTALL_COMMAND="npm ci --cache .npm --prefer-offline"
    TEST_COMMAND="npm test -- --coverage --watchAll=false"
    LINT_COMMAND="npm run lint || echo '⚠️ Linting issues found (continuing...)'"
    BUILT_IN_PREVIEW_COMMAND="npm run build && npm run copy-to-preview"
    COPY_TO_PREVIEW_COMMAND="rm -rf public/built-in-preview && cp -r dist public/built-in-preview && echo '✅ Built-in preview updated!'"
fi

# Compute project URL paths
if [ "$PROJECT_TYPE" = "react" ]; then
    PROJECT_LANDING_PAGE="${DEV_PROJECT}/"
    PROJECT_BUILT_IN_PREVIEW_PATH="${DEV_PROJECT}/public/built-in-preview/"
    PROJECT_DEV_SERVER_PORT="5173"
    echo "✅ React project URL: http://localhost:${ACCID_DASHBOARD_PORT}/${PROJECT_LANDING_PAGE}"
    echo "✅ React built-in preview: http://localhost:${ACCID_DASHBOARD_PORT}/${PROJECT_BUILT_IN_PREVIEW_PATH}"
else
    PROJECT_LANDING_PAGE="${DEV_PROJECT}/"
    PROJECT_BUILT_IN_PREVIEW_PATH="${DEV_PROJECT}/"
    PROJECT_DEV_SERVER_PORT="5137"
    echo "✅ Standard project URL: http://localhost:${ACCID_DASHBOARD_PORT}/${PROJECT_LANDING_PAGE}"
fi

# Export for templates
export PROJECT_LANDING_PAGE
export PROJECT_BUILT_IN_PREVIEW_PATH
export PROJECT_DEV_SERVER_PORT
export BUILT_IN_PREVIEW_COMMAND
export COPY_TO_PREVIEW_COMMAND

echo "✅ All values computed"

# ============================================================================
# SECTION 10.5: DETERMINE AVAILABLE PORT
# ============================================================================

echo -e "${YELLOW}🔍 Checking available ports...${NC}"

# Check port availability (same logic as start_server.py)
ACCID_DASHBOARD_PORT="8000"
if command -v lsof >/dev/null 2>&1; then
    if lsof -i :8000 >/dev/null 2>&1; then
        echo "⚠️ Port 8000 is busy, checking alternatives..."
        for alt_port in 8888 9000; do
            if ! lsof -i :$alt_port >/dev/null 2>&1; then
                ACCID_DASHBOARD_PORT="$alt_port"
                echo "✅ Using port: $ACCID_DASHBOARD_PORT"
                break
            fi
        done
    fi
fi

ACCID_DASHBOARD_URL="http://localhost:$ACCID_DASHBOARD_PORT"
echo "✅ Dashboard will be: $ACCID_DASHBOARD_URL"

# ============================================================================
# SECTION 11: CREATE ACCID BLOTTER
# ============================================================================

POSSIBLE PATH? PRIVATE DIR - but mighty lwy relate to ACCID fodler

echo -e "${YELLOW}⚙️ Step 11: Creating Complete ACCID Blotter${NC}"

# Create the complete static ACCID Blotter
ACCID_BLOTTER="$ACCID_DIR/projects/${DEV_PROJECT}_trip/sugarcube/.accid_blotter.sh"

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
export GITLAB_USER="$GITLAB_USER"
export GITLAB_GROUP="$GITLAB_GROUP"
export GITLAB_HOST="$GITLAB_HOST"
export GITLAB_PATH="$GITLAB_PATH"

# Project Names
export DEV_PROJECT="$DEV_PROJECT"
export STAGING_PROJECT="$STAGING_PROJECT"
export PROD_PROJECT="$PROD_PROJECT"

# URLs and Tunnels
export STAGING_URL="$STAGING_URL"
export PROD_URL="$PROD_URL"

# Localhost.run configuration
export LHRUN_CUSTOM_DOMAIN="$LHRUN_CUSTOM_DOMAIN"
export LHRUN_SUB_DOMAIN="$LHRUN_SUB_DOMAIN"

# Project Type and Build Settings
export PROJECT_TYPE="$PROJECT_TYPE"
export NODE_VERSION="$NODE_VERSION"
export PACKAGE_MANAGER="$PACKAGE_MANAGER"

# ============================================================================
# SECTION 2: COMPUTED VALUES
# ============================================================================

# System information
export OS_TYPE="$OS_TYPE"
export CURRENT_USER="$CURRENT_USER"
export HOSTNAME="$HOSTNAME"
export DATE="$DATE"

# Directory paths
export ACCID_DIR="$ACCID_DIR"
export PROJECT_DIR="$ACCID_DIR/$PROJECT_DIR"
export SSH_DIR="$SSH_DIR"
export PRIVATE_DIR="$PRIVATE_DIR"
export CONFIG_FILE="$CONFIG_FILE"

# Deploy configuration
export DEPLOY_USER="$DEPLOY_USER"
export DEPLOY_HOME="$DEPLOY_HOME"

# ============================================================================
# SECTION 3: SSH KEY CONFIGURATION (all 8 keys)
# ============================================================================

# SSH Key Paths (full paths to key files)
export DEV_PERSONAL_KEY_PATH="$DEV_PERSONAL_KEY_PATH"
export DEV_DEPLOY_KEY_PATH="$DEV_DEPLOY_KEY_PATH"
export STAGING_PERSONAL_KEY_PATH="$STAGING_PERSONAL_KEY_PATH"
export STAGING_DEPLOY_KEY_PATH="$STAGING_DEPLOY_KEY_PATH"
export STAGING_SERVER_KEY_PATH="$STAGING_SERVER_KEY_PATH"
export PROD_PERSONAL_KEY_PATH="$PROD_PERSONAL_KEY_PATH"
export PROD_DEPLOY_KEY_PATH="$PROD_DEPLOY_KEY_PATH"
export PROD_SERVER_KEY_PATH="$PROD_SERVER_KEY_PATH"

# ============================================================================
# SECTION 4: REMOTE SERVER CONFIGURATION (if configured)
# ============================================================================

# Server hostnames (empty if not configured)
export STAGING_HOST=""
export PROD_HOST=""

# Server users (if configured)
export STAGING_USER=""
export PROD_USER=""

# Environment deployment flags
export STAGING_CHOSEN="false"
export PROD_CHOSEN="false"

# Deploy home directories
export DEPLOY_HOME="$DEPLOY_HOME"
export DEPLOY_EXISTS="true"

# ============================================================================
# SECTION 5: BUILD CONFIGURATION (derived from project type)
# ============================================================================

# Package manager commands (computed based on user choice)
export BUILD_COMMAND="$BUILD_COMMAND"
export INSTALL_COMMAND="$INSTALL_COMMAND"
export TEST_COMMAND="$TEST_COMMAND"
export LINT_COMMAND="$LINT_COMMAND"

# Docker configuration
export DOCKER_IMAGE="node:${NODE_VERSION}-alpine"
export DOCKER_TAG="latest"

# ============================================================================
# SECTION 6: ACCID DASHBOARD CONFIGURATION
# ============================================================================
export ACCID_DASHBOARD_PORT="$ACCID_DASHBOARD_PORT"
export ACCID_DASHBOARD_HOST="localhost"
export ACCID_DASHBOARD_URL="$ACCID_DASHBOARD_URL"
export PROJECT_LANDING_PAGE="$PROJECT_LANDING_PAGE"

# ============================================================================
# SECTION 7: HELPER FUNCTIONS
# ============================================================================

# Function to display configuration summary
show_config_summary() {
    echo ""
    echo "📋 ACCID Configuration Summary"
    echo "=============================="
    echo "🎯 Project: \$DEV_PROJECT (\$PROJECT_TYPE)"
    echo "👤 GitLab User: \$GITLAB_USER"
    echo "🌐 GitLab Host: \$GITLAB_HOST"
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

# ============================================================================
# SECTION 12: CONVERT BLOTTER TO JSON
# ============================================================================

ADDITIONS HERE AS WELL!!!!!!!!!!!!!!!!!!!


echo "📄 Converting blotter to JSON format..."

# Convert all variables to JSON for HTML form
cat > "$PRIVATE_DIR/.accid_blotter.json" << EOF
{
  "GITLAB_USER": "$GITLAB_USER",
  "GITLAB_GROUP": "$GITLAB_GROUP",
  "GITLAB_HOST": "$GITLAB_HOST",
  "GITLAB_PATH": "$GITLAB_PATH",
  "DEV_PROJECT": "$DEV_PROJECT",
  "STAGING_PROJECT": "$STAGING_PROJECT",
  "PROD_PROJECT": "$PROD_PROJECT",
  "LHRUN_CUSTOM_DOMAIN": "$LHRUN_CUSTOM_DOMAIN",
  "LHRUN_SUB_DOMAIN": "$LHRUN_SUB_DOMAIN",
  "STAGING_URL": "$STAGING_URL",
  "PROD_URL": "$PROD_URL",
  "PROJECT_TYPE": "$PROJECT_TYPE",
  "NODE_VERSION": "$NODE_VERSION",
  "PACKAGE_MANAGER": "$PACKAGE_MANAGER",
  "OS_TYPE": "$OS_TYPE",
  "CURRENT_USER": "$CURRENT_USER",
  "HOSTNAME": "$HOSTNAME",
  "DATE": "$DATE",
  "ACCID_DIR": "$ACCID_DIR",
  "PROJECT_DIR": "$ACCID_DIR/$PROJECT_DIR",
  "SSH_DIR": "$SSH_DIR",
  "PRIVATE_DIR": "$PRIVATE_DIR",
  "CONFIG_FILE": "$CONFIG_FILE",
  "DEPLOY_USER": "$DEPLOY_USER",
  "DEPLOY_HOME": "$DEPLOY_HOME",
  "DEV_PERSONAL_KEY_NAME": "${DEV_PROJECT}_personal",
  "DEV_DEPLOY_KEY_NAME": "${DEV_PROJECT}_deploy",
  "STAGING_PERSONAL_KEY_NAME": "${STAGING_PROJECT}_personal",
  "STAGING_DEPLOY_KEY_NAME": "${STAGING_PROJECT}_deploy",
  "STAGING_SERVER_KEY_NAME": "${STAGING_PROJECT}_server",
  "PROD_PERSONAL_KEY_NAME": "${PROD_PROJECT}_personal",
  "PROD_DEPLOY_KEY_NAME": "${PROD_PROJECT}_deploy",
  "PROD_SERVER_KEY_NAME": "${PROD_PROJECT}_server",
  "DEV_PERSONAL_KEY_PATH": "$DEV_PERSONAL_KEY_PATH",
  "DEV_DEPLOY_KEY_PATH": "$DEV_DEPLOY_KEY_PATH",
  "STAGING_PERSONAL_KEY_PATH": "$STAGING_PERSONAL_KEY_PATH",
  "STAGING_DEPLOY_KEY_PATH": "$STAGING_DEPLOY_KEY_PATH",
  "STAGING_SERVER_KEY_PATH": "$STAGING_SERVER_KEY_PATH",
  "PROD_PERSONAL_KEY_PATH": "$PROD_PERSONAL_KEY_PATH",
  "PROD_DEPLOY_KEY_PATH": "$PROD_DEPLOY_KEY_PATH",
  "PROD_SERVER_KEY_PATH": "$PROD_SERVER_KEY_PATH",
  "STAGING_HOST": "",
  "PROD_HOST": "",
  "STAGING_USER": "",
  "PROD_USER": "",
  "STAGING_CHOSEN": "false",
  "PROD_CHOSEN": "false",
  "DEPLOY_EXISTS": "true",
  "BUILD_COMMAND": "$BUILD_COMMAND",
  "INSTALL_COMMAND": "$INSTALL_COMMAND",
  "TEST_COMMAND": "$TEST_COMMAND",
  "LINT_COMMAND": "$LINT_COMMAND",
  "DOCKER_IMAGE": "node:${NODE_VERSION}-alpine",
  "DOCKER_TAG": "latest",
  "ACCID_DASHBOARD_PORT": "$ACCID_DASHBOARD_PORT",
  "ACCID_DASHBOARD_HOST": "localhost",
  "ACCID_DASHBOARD_URL": "$ACCID_DASHBOARD_URL",
  "PROJECT_LANDING_PAGE": "$PROJECT_LANDING_PAGE"
}
EOF

echo "✅ JSON config created: $PRIVATE_DIR/.accid_blotter.json"

# Source the blotter immediately to export all variables
source "$ACCID_BLOTTER"

# ============================================================================
# SECTION 13: CREATE SSH KEY STATUS FILES
# ============================================================================

echo -e "${YELLOW}📄 Step 13: Creating SSH key status files...${NC}"

# Create status directory
#mkdir -p "$ACCID_DIR/status"

$ACCID_DIR/projects/${DEV_PROJECT}_trip/sugarcube/status/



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
# SECTION 14: REMOTE SERVER SETUP (OPTIONAL) - FIXED VERSION
# ============================================================================

echo ""
echo -e "${BLUE}🌐 Remote Server Setup (Optional)${NC}"
echo "================================="
echo "🐻 Your local setup is complete! SSH keys ready, CI/CD configured."
echo ""
echo "Want to set up remote servers too? We'll show you exactly what we'll do."
echo "These are simple, standard commands every developer knows - no surprises!"
echo ""
echo "📋 HOW REMOTE SERVER SETUP WORKS:"
echo "================================="
echo "🎭 STAGING: We'll give you 2 options:"
echo "   • Automatic setup (we'll ask for your server password)"
echo "   • Manual commands (copy/paste approach)"
echo ""
echo "🏭 PRODUCTION: Manual commands only (safer)"
echo "   • We generate the commands"
echo "   • You copy/paste them on your server"
echo "   • Takes 2 minutes total"
echo ""
echo "💡 All commands are saved to files for easy copy/paste!"
echo ""

read -p "Set up remote servers now? (y/n): " SETUP_REMOTE

if [[ "$SETUP_REMOTE" =~ ^[Yy] ]]; then
    echo ""
    echo "🎭 Staging Server Setup"
    echo "======================"
    read -p "Staging server hostname or IP (e.g., staging.example.com or 192.168.1.100): " STAGING_HOST

    if [[ -n "$STAGING_HOST" ]]; then
        read -p "SSH username for staging server: " STAGING_USER
        echo ""

        # Use the computed staging SSH key path (not the placeholder variable)
        echo "🔑 Using existing staging SSH key..."
        STAGING_KEY_PATH="${SSH_DIR}/${STAGING_PROJECT}_server"

        echo "🔍 Debug: Looking for key at: $STAGING_KEY_PATH.pub"

        # Check if the key actually exists
        if [[ -f "$STAGING_KEY_PATH.pub" ]]; then
            # Store public key in status folder
            cat "$STAGING_KEY_PATH.pub" > "$ACCID_DIR/status/staging_key.txt"
            echo "✅ Staging key found and stored"
        else
            echo -e "${RED}❌ Staging SSH key not found at: $STAGING_KEY_PATH.pub${NC}"
            echo "🔧 Available SSH keys:"
            ls -la "$SSH_DIR"/*.pub 2>/dev/null || echo "No SSH keys found in $SSH_DIR"
            echo ""
            echo "⏭️ Skipping staging server setup"
            STAGING_CHOSEN="false"
            return 0
        fi
        echo ""

        # Show them exactly what we'll do (using the actual key)
        echo "📋 Here's exactly what we'll run on your server:"
        echo "   ssh $STAGING_USER@$STAGING_HOST"
        echo "   sudo mkdir -p /home/deploy/.ssh"
        echo "   echo \"$(cat $STAGING_KEY_PATH.pub)\" | sudo tee -a /home/deploy/.ssh/authorized_keys"
        echo "   sudo chown -R deploy:deploy /home/deploy/.ssh"
        echo "   sudo chmod 700 /home/deploy/.ssh"
        echo "   sudo chmod 600 /home/deploy/.ssh/authorized_keys"
        echo ""
        echo "🤔 Choose your approach:"
        echo "   [1] Enter your server password - we'll test connection and upload SSH key automatically"
        echo "   [2] Show me manual copy/paste commands (no password needed)"
        echo "   [3] Skip staging server setup"
        echo ""
        read -p "Your choice (1/2/3): " STAGING_CHOICE

        case $STAGING_CHOICE in
            1)
                echo ""
                echo "🔑 Step 1A: First, we need your server password to test the connection"
                read -s -p "Enter SSH password for $STAGING_USER@$STAGING_HOST: " STAGING_PASS
                echo ""
                echo ""
                echo "🔍 Step 1B: Testing connection to $STAGING_HOST with your password..."
                echo ""

                # Test connection WITH the password (requires sshpass)
                if command -v sshpass >/dev/null 2>&1; then
                    if sshpass -p "$STAGING_PASS" ssh -o ConnectTimeout=10 -o StrictHostKeyChecking=no "$STAGING_USER@$STAGING_HOST" 'echo "Connection test"' >/dev/null 2>&1; then
                        echo "✅ Connection successful!"

                        echo "🚀 Connection successful! Now uploading SSH key to staging server..."
                        echo "📤 Uploading SSH key and configuring deploy user..."
                        # Run the setup commands
                        sshpass -p "$STAGING_PASS" ssh -o StrictHostKeyChecking=no "$STAGING_USER@$STAGING_HOST" "
                            echo '$STAGING_PASS' | sudo -S mkdir -p /home/deploy/.ssh >/dev/null 2>&1 &&
                            echo '$(cat $STAGING_KEY_PATH.pub)' | echo '$STAGING_PASS' | sudo -S tee -a /home/deploy/.ssh/authorized_keys >/dev/null 2>&1 &&
                            echo '$STAGING_PASS' | sudo -S chown -R deploy:deploy /home/deploy/.ssh >/dev/null 2>&1 &&
                            echo '$STAGING_PASS' | sudo -S chmod 700 /home/deploy/.ssh >/dev/null 2>&1 &&
                            echo '$STAGING_PASS' | sudo -S chmod 600 /home/deploy/.ssh/authorized_keys >/dev/null 2>&1
                        "

                        if [ $? -eq 0 ]; then
                            echo "✅ Staging server setup complete!"
                            STAGING_CHOSEN="true"
                        else
                            echo "❌ Setup failed. Try manual approach instead."
                            STAGING_CHOSEN="false"
                        fi

                        # Clear password
                        unset STAGING_PASS
                    else
                        echo "❌ Cannot connect to staging server. Check hostname/credentials."
                        echo "💡 Try the manual approach instead"
                        STAGING_CHOSEN="false"
                    fi
                else
                    echo "❌ sshpass not installed. Using manual approach..."
                    STAGING_CHOICE="2"  # Fall through to manual
                fi
                ;;
            2)
                echo ""
                echo "📋 Manual Setup Commands for Staging Server"
                echo "==========================================="
                echo ""
                echo "Step 1: SSH into your server"
                echo "   ssh $STAGING_USER@$STAGING_HOST"
                echo ""
                echo "Step 2: Run these commands one by one:"
                echo "   sudo mkdir -p /home/deploy/.ssh"
                echo "   echo '$(cat $STAGING_KEY_PATH.pub)' | sudo tee -a /home/deploy/.ssh/authorized_keys"
                echo "   sudo chown -R deploy:deploy /home/deploy/.ssh"
                echo "   sudo chmod 700 /home/deploy/.ssh"
                echo "   sudo chmod 600 /home/deploy/.ssh/authorized_keys"
                echo ""
                echo "Step 3: Test the setup (from your local machine):"
                echo "   ssh -i $STAGING_KEY_PATH deploy@$STAGING_HOST 'whoami'"
                echo ""
                echo "💡 These commands are also saved in: $ACCID_DIR/status/staging_setup_commands.txt"

                # Save commands to file for easy copy/paste
                cat > "$ACCID_DIR/status/staging_setup_commands.txt" << EOF
# Staging Server Setup Commands
# Run these on your staging server: $STAGING_HOST

sudo mkdir -p /home/deploy/.ssh
echo '$(cat $STAGING_KEY_PATH.pub)' | sudo tee -a /home/deploy/.ssh/authorized_keys
sudo chown -R deploy:deploy /home/deploy/.ssh
sudo chmod 700 /home/deploy/.ssh
sudo chmod 600 /home/deploy/.ssh/authorized_keys

# Test from local machine:
ssh -i $STAGING_KEY_PATH deploy@$STAGING_HOST 'whoami'
EOF
                echo "✅ Commands saved for easy copy/paste"
                STAGING_CHOSEN="true"
                ;;
            3)
                echo "⏭️  Skipping staging server setup"
                STAGING_CHOSEN="false"
                ;;
            *)
                echo "⏭️  Invalid choice. Skipping staging server setup"
                STAGING_CHOSEN="false"
                ;;
        esac
    else
        echo "⏭️  No staging hostname provided. Skipping staging setup."
        STAGING_CHOSEN="false"
    fi

# PRODUCTION SERVER SETUP
    echo ""
    echo "🏭 Production Server Setup"
    echo "========================="
    echo "⚠️  This will give you the commands and files needed, so you can manually configure your production server in less than 2 minutes!"
    read -p "Continue with production setup? (y/n): " SETUP_PROD

    if [[ "$SETUP_PROD" =~ ^[Yy] ]]; then
        read -p "Production server hostname or IP (e.g., prod.example.com or 192.168.1.22): " PROD_HOST

        if [[ -n "$PROD_HOST" ]]; then
            read -p "SSH username for production server: " PROD_USER
            echo ""

            # Use the computed production SSH key path (not the placeholder variable)
            echo "🔑 Using existing production SSH key..."
            PROD_KEY_PATH="${SSH_DIR}/${PROD_PROJECT}_server"

            echo "🔍 Debug: Looking for key at: $PROD_KEY_PATH.pub"

            # Check if the key actually exists
            if [[ -f "$PROD_KEY_PATH.pub" ]]; then
                # Store public key in status folder
                cat "$PROD_KEY_PATH.pub" > "$ACCID_DIR/status/production_key.txt"
                echo "✅ Production key found and stored"
            else
                echo -e "${RED}❌ Production SSH key not found at: $PROD_KEY_PATH.pub${NC}"
                echo "🔧 Available SSH keys:"
                ls -la "$SSH_DIR"/*.pub 2>/dev/null || echo "No SSH keys found in $SSH_DIR"
                echo ""
                echo "⏭️ Skipping production server setup"
                PROD_CHOSEN="false"
                return 0
            fi
            echo ""

            echo "📋 Manual Setup Commands for Production Server"
            echo "=============================================="
            echo ""
            echo "Step 1: SSH into your production server"
            echo "   ssh $PROD_USER@$PROD_HOST"
            echo ""
            echo "Step 2: Run these commands one by one:"
            echo "   sudo mkdir -p /home/deploy/.ssh"
            echo "   echo '$(cat $PROD_KEY_PATH.pub)' | sudo tee -a /home/deploy/.ssh/authorized_keys"
            echo "   sudo chown -R deploy:deploy /home/deploy/.ssh"
            echo "   sudo chmod 700 /home/deploy/.ssh"
            echo "   sudo chmod 600 /home/deploy/.ssh/authorized_keys"
            echo ""
            echo "💡 These commands are also saved in: $ACCID_DIR/status/production_setup_commands.txt"

            # Save commands to file
            cat > "$ACCID_DIR/status/production_setup_commands.txt" << EOF
# Production Server Setup Commands
# Run these on your production server: $PROD_HOST

sudo mkdir -p /home/deploy/.ssh
echo '$(cat $PROD_KEY_PATH.pub)' | sudo tee -a /home/deploy/.ssh/authorized_keys
sudo chown -R deploy:deploy /home/deploy/.ssh
sudo chmod 700 /home/deploy/.ssh
sudo chmod 600 /home/deploy/.ssh/authorized_keys

# Test from local machine:
ssh -i $PROD_KEY_PATH deploy@$PROD_HOST 'whoami'
EOF
            echo "✅ Commands saved for easy copy/paste"
            PROD_CHOSEN="true"
        else
            echo "⏭️  No production hostname provided. Skipping production setup."
            PROD_CHOSEN="false"
        fi
    else
        echo "⏭️  Skipping production server setup"
        PROD_CHOSEN="false"
    fi
else
    # User skipped all remote setup
    STAGING_CHOSEN="false"
    PROD_CHOSEN="false"
    echo "⏭️  Skipping remote server setup"
    echo "💡 You can set up remote servers later if needed"
fi

# Export the remote server flags for templates
export STAGING_CHOSEN PROD_CHOSEN
export STAGING_HOST PROD_HOST

# Update the blotter with remote server info
if [[ "$STAGING_CHOSEN" == "true" || "$PROD_CHOSEN" == "true" ]]; then
    echo ""
    echo "🔄 Updating ACCID Blotter with remote server configuration..."

    # Update the blotter file with remote server info
    sed -i.bak "s/STAGING_HOST=\"\"/STAGING_HOST=\"${STAGING_HOST:-}\"/" "$ACCID_BLOTTER"
    sed -i.bak "s/PROD_HOST=\"\"/PROD_HOST=\"${PROD_HOST:-}\"/" "$ACCID_BLOTTER"
    sed -i.bak "s/STAGING_CHOSEN=\"false\"/STAGING_CHOSEN=\"${STAGING_CHOSEN}\"/" "$ACCID_BLOTTER"
    sed -i.bak "s/PROD_CHOSEN=\"false\"/PROD_CHOSEN=\"${PROD_CHOSEN}\"/" "$ACCID_BLOTTER"



echo -e "${GREEN}✅ Remote server setup complete${NC}"

fi



# ============================================================================
# SECTION 15: CALL TEMPLATE BUILDER
# ============================================================================

echo -e "${YELLOW}🏗️ Step 15: Building Templates & Files${NC}"

# Check if template builder exists
TEMPLATE_BUILDER="$ACCID_DIR/template_builder.sh"
if [[ ! -f "$TEMPLATE_BUILDER" ]]; then
    echo -e "${RED}❌ Template builder not found: $TEMPLATE_BUILDER${NC}"
    exit 1
fi

# Make it executable
chmod +x "$TEMPLATE_BUILDER"

echo "🏗️ Calling template builder..."
echo "================================================"

# Call template builder
"$TEMPLATE_BUILDER"


