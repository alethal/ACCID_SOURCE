# ============================================================================
# MASTER CONFIGURATION SYSTEM FOR ACCID
# Combines start_here config + generated values into one master file
# ============================================================================

# In setup_accid_script.sh - REPLACE the variables section (~line 750)

# ✅ CREATE MASTER CONFIGURATION FILE
echo "📋 Creating master configuration file..."

MASTER_CONFIG="$ACCID_DIR/.accid_master_config.sh"

# Read original user configuration
echo "📖 Reading user configuration from: $CONFIG_FILE"

# Parse ALL original config values
ORIGINAL_GITLAB_USER=$(grep '"GITLAB_USER"' "$CONFIG_FILE" | cut -d'"' -f4)
ORIGINAL_GITLAB_GROUP=$(grep '"gitlabGroup"' "$CONFIG_FILE" | cut -d'"' -f4)
ORIGINAL_GITLAB_HOST=$(grep '"gitlabHost"' "$CONFIG_FILE" | cut -d'"' -f4)
ORIGINAL_DEV_PROJECT=$(grep '"devProject"' "$CONFIG_FILE" | cut -d'"' -f4)
ORIGINAL_STAGING_PROJECT=$(grep '"stagingProject"' "$CONFIG_FILE" | cut -d'"' -f4)
ORIGINAL_PROD_PROJECT=$(grep '"prodProject"' "$CONFIG_FILE" | cut -d'"' -f4)
ORIGINAL_DEV_PROJECT=$(grep '"localFolder"' "$CONFIG_FILE" | cut -d'"' -f4)
ORIGINAL_DEV_TUNNEL=$(grep '"devTunnel"' "$CONFIG_FILE" | cut -d'"' -f4)
ORIGINAL_STAGING_URL=$(grep '"stagingUrl"' "$CONFIG_FILE" | cut -d'"' -f4)
ORIGINAL_PROD_URL=$(grep '"prodUrl"' "$CONFIG_FILE" | cut -d'"' -f4)
ORIGINAL_PROJECT_TYPE=$(grep '"projectType"' "$CONFIG_FILE" | cut -d'"' -f4)
ORIGINAL_NODE_VERSION=$(grep '"nodeVersion"' "$CONFIG_FILE" | cut -d'"' -f4)
ORIGINAL_PACKAGE_MANAGER=$(grep '"packageManager"' "$CONFIG_FILE" | cut -d'"' -f4)

# Create comprehensive master config
cat > "$MASTER_CONFIG" << 'MASTER_EOF'
#!/bin/bash
# ============================================================================
# ACCID MASTER CONFIGURATION
# Auto-generated from user config + setup process
# This file contains EVERYTHING needed for template substitution
# ============================================================================

# ============================================================================
# SECTION 1: ORIGINAL USER CONFIGURATION (from accid_taker.html)
# ============================================================================

# GitLab Configuration
GITLAB_USER="__ORIGINAL_GITLAB_USER__"
GITLAB_GROUP="__ORIGINAL_GITLAB_GROUP__"
GITLAB_HOST="__ORIGINAL_GITLAB_HOST__"

# Project Names
DEV_PROJECT="__ORIGINAL_DEV_PROJECT__"
STAGING_PROJECT="__ORIGINAL_STAGING_PROJECT__"
PROD_PROJECT="__ORIGINAL_PROD_PROJECT__"
DEV_PROJECT="__ORIGINAL_DEV_PROJECT__"

# URLs and Tunnels
DEV_TUNNEL="__ORIGINAL_DEV_TUNNEL__"
STAGING_URL="__ORIGINAL_STAGING_URL__"
PROD_URL="__ORIGINAL_PROD_URL__"

# Project Type and Build Settings
PROJECT_TYPE="__ORIGINAL_PROJECT_TYPE__"
NODE_VERSION="__ORIGINAL_NODE_VERSION__"
PACKAGE_MANAGER="__ORIGINAL_PACKAGE_MANAGER__"

# ============================================================================
# SECTION 2: COMPUTED VALUES (derived during setup)
# ============================================================================

# Computed GitLab paths
GITLAB_PATH="__COMPUTED_GITLAB_PATH__"  # group or user

# System information
OS_TYPE="__COMPUTED_OS_TYPE__"
CURRENT_USER="__COMPUTED_CURRENT_USER__"
HOSTNAME="__COMPUTED_HOSTNAME__"
DATE="__COMPUTED_DATE__"

# Directory paths
ACCID_DIR="__COMPUTED_ACCID_DIR__"
PROJECT_DIR="__COMPUTED_PROJECT_DIR__"
SCRIPT_DIR="__COMPUTED_SCRIPT_DIR__"

# ============================================================================
# SECTION 3: SSH KEY CONFIGURATION (all 8 keys)
# ============================================================================

# SSH Key Names (for clear identification)
DEV_PERSONAL_KEY_NAME="__DEV_PERSONAL_KEY_NAME__"
DEV_DEPLOY_KEY_NAME="__DEV_DEPLOY_KEY_NAME__"
STAGING_PERSONAL_KEY_NAME="__STAGING_PERSONAL_KEY_NAME__"
STAGING_DEPLOY_KEY_NAME="__STAGING_DEPLOY_KEY_NAME__"
STAGING_SERVER_KEY_NAME="__STAGING_SERVER_KEY_NAME__"
PROD_PERSONAL_KEY_NAME="__PROD_PERSONAL_KEY_NAME__"
PROD_DEPLOY_KEY_NAME="__PROD_DEPLOY_KEY_NAME__"
PROD_SERVER_KEY_NAME="__PROD_SERVER_KEY_NAME__"

# SSH Key Paths (full paths to key files)
DEV_PERSONAL_KEY_PATH="__DEV_PERSONAL_KEY_PATH__"
DEV_DEPLOY_KEY_PATH="__DEV_DEPLOY_KEY_PATH__"
STAGING_PERSONAL_KEY_PATH="__STAGING_PERSONAL_KEY_PATH__"
STAGING_DEPLOY_KEY_PATH="__STAGING_DEPLOY_KEY_PATH__"
STAGING_SERVER_KEY_PATH="__STAGING_SERVER_KEY_PATH__"
PROD_PERSONAL_KEY_PATH="__PROD_PERSONAL_KEY_PATH__"
PROD_DEPLOY_KEY_PATH="__PROD_DEPLOY_KEY_PATH__"
PROD_SERVER_KEY_PATH="__PROD_SERVER_KEY_PATH__"

# ============================================================================
# SECTION 4: REMOTE SERVER CONFIGURATION (if configured)
# ============================================================================

# Server hostnames (empty if not configured)
STAGING_HOST="__STAGING_HOST__"
PROD_HOST="__PROD_HOST__"

# Server users (if configured)
STAGING_USER="__STAGING_USER__"
PROD_USER="__PROD_USER__"

# Environment deployment flags
STAGING_CHOSEN="__STAGING_CHOSEN__"
PROD_CHOSEN="__PROD_CHOSEN__"

# Deploy home directories
DEPLOY_HOME="__DEPLOY_HOME__"
DEPLOY_EXISTS="__DEPLOY_EXISTS__"

# ============================================================================
# SECTION 5: BUILD CONFIGURATION (derived from project type)
# ============================================================================

# Package manager commands (computed based on user choice)
BUILD_COMMAND="__BUILD_COMMAND__"
INSTALL_COMMAND="__INSTALL_COMMAND__"
TEST_COMMAND="__TEST_COMMAND__"
LINT_COMMAND="__LINT_COMMAND__"

# Docker configuration
DOCKER_IMAGE="__DOCKER_IMAGE__"
DOCKER_TAG="__DOCKER_TAG__"

# ============================================================================
# SECTION 6: SSH KEY CONTENT (read from generated key files)
# ============================================================================

# NOTE: These are populated by read_ssh_key_content() function
# They contain the actual public key content for templates

DEV_PERSONAL_KEY_CONTENT=""
DEV_DEPLOY_KEY_CONTENT=""
STAGING_PERSONAL_KEY_CONTENT=""
STAGING_DEPLOY_KEY_CONTENT=""
STAGING_SERVER_KEY_CONTENT=""
PROD_PERSONAL_KEY_CONTENT=""
PROD_DEPLOY_KEY_CONTENT=""
PROD_SERVER_KEY_CONTENT=""

# Legacy compatibility
PERSONAL_KEY_CONTENT=""  # Points to DEV_PERSONAL_KEY_CONTENT
DEPLOY_KEY_CONTENT=""    # Points to DEV_DEPLOY_KEY_CONTENT

# ============================================================================
# SECTION 7: HELPER FUNCTIONS
# ============================================================================

# Function to safely read SSH key content
read_ssh_key_content() {
    echo "🔑 Reading SSH key content into variables..."

    # Read dev keys
    if [[ -f "$DEV_PERSONAL_KEY_PATH.pub" ]]; then
        DEV_PERSONAL_KEY_CONTENT=$(cat "$DEV_PERSONAL_KEY_PATH.pub")
        PERSONAL_KEY_CONTENT="$DEV_PERSONAL_KEY_CONTENT"  # Legacy
    fi

    if [[ -f "$DEV_DEPLOY_KEY_PATH.pub" ]]; then
        DEV_DEPLOY_KEY_CONTENT=$(cat "$DEV_DEPLOY_KEY_PATH.pub")
        DEPLOY_KEY_CONTENT="$DEV_DEPLOY_KEY_CONTENT"  # Legacy
    fi

    # Read staging keys (if they exist)
    if [[ -f "$STAGING_PERSONAL_KEY_PATH.pub" ]]; then
        STAGING_PERSONAL_KEY_CONTENT=$(cat "$STAGING_PERSONAL_KEY_PATH.pub")
    fi

    if [[ -f "$STAGING_DEPLOY_KEY_PATH.pub" ]]; then
        STAGING_DEPLOY_KEY_CONTENT=$(cat "$STAGING_DEPLOY_KEY_PATH.pub")
    fi

    if [[ -f "$STAGING_SERVER_KEY_PATH.pub" ]]; then
        STAGING_SERVER_KEY_CONTENT=$(cat "$STAGING_SERVER_KEY_PATH.pub")
    fi

    # Read production keys (if they exist)
    if [[ -f "$PROD_PERSONAL_KEY_PATH.pub" ]]; then
        PROD_PERSONAL_KEY_CONTENT=$(cat "$PROD_PERSONAL_KEY_PATH.pub")
    fi

    if [[ -f "$PROD_DEPLOY_KEY_PATH.pub" ]]; then
        PROD_DEPLOY_KEY_CONTENT=$(cat "$PROD_DEPLOY_KEY_PATH.pub")
    fi

    if [[ -f "$PROD_SERVER_KEY_PATH.pub" ]]; then
        PROD_SERVER_KEY_CONTENT=$(cat "$PROD_SERVER_KEY_PATH.pub")
    fi

    echo "✅ SSH key content loaded into variables"
}

# Function to display configuration summary
show_config_summary() {
    echo ""
    echo "📋 ACCID Configuration Summary"
    echo "=============================="
    echo "🎯 Project: $DEV_PROJECT ($PROJECT_TYPE)"
    echo "👤 GitLab User: $GITLAB_USER"
    echo "🌐 GitLab Host: $GITLAB_HOST"
    echo "📁 Local Folder: $DEV_PROJECT"
    if [[ "$PROJECT_TYPE" == "react" ]]; then
        echo "📦 Package Manager: $PACKAGE_MANAGER"
        echo "🟢 Node Version: $NODE_VERSION"
    fi
    echo "🏠 Staging: $([ "$STAGING_CHOSEN" == "true" ] && echo "Enabled ($STAGING_URL)" || echo "Disabled")"
    echo "🏭 Production: $([ "$PROD_CHOSEN" == "true" ] && echo "Enabled ($PROD_URL)" || echo "Disabled")"
    echo "🔑 SSH Keys: 8 keys generated"
    echo ""
}

# ============================================================================
# SECTION 8: INITIALIZATION
# ============================================================================

# Call helper function to load SSH key content when this file is sourced
if [[ "${BASH_SOURCE[0]}" != "${0}" ]]; then
    # File is being sourced, load key content
    read_ssh_key_content
fi

MASTER_EOF

echo "✅ Master configuration template created"

# ============================================================================
# SUBSTITUTE ALL VALUES INTO MASTER CONFIG
# ============================================================================

echo "🔧 Populating master configuration with actual values..."

# Determine computed values
if [ -n "$GITLAB_GROUP" ]; then
    COMPUTED_GITLAB_PATH="$GITLAB_GROUP"
else
    COMPUTED_GITLAB_PATH="$GITLAB_USER"
fi

COMPUTED_OS_TYPE=$(uname -s)
COMPUTED_CURRENT_USER=$(whoami)
COMPUTED_HOSTNAME=$(hostname)
COMPUTED_DATE=$(date '+%Y-%m-%d %H:%M:%S')
COMPUTED_ACCID_DIR="$ACCID_DIR"
COMPUTED_PROJECT_DIR="$PROJECT_DIR"
COMPUTED_SCRIPT_DIR="$SCRIPT_DIR"

# Determine build commands based on package manager
if [ "$PACKAGE_MANAGER" = "yarn" ]; then
    COMPUTED_BUILD_COMMAND="yarn build"
    COMPUTED_INSTALL_COMMAND="yarn install --frozen-lockfile"
    COMPUTED_TEST_COMMAND="yarn test --coverage --watchAll=false"
    COMPUTED_LINT_COMMAND="yarn lint || echo \"⚠️ Linting issues found (continuing...)\""
elif [ "$PACKAGE_MANAGER" = "pnpm" ]; then
    COMPUTED_BUILD_COMMAND="pnpm build"
    COMPUTED_INSTALL_COMMAND="npm install -g pnpm && pnpm install --frozen-lockfile"
    COMPUTED_TEST_COMMAND="pnpm test --coverage --watchAll=false"
    COMPUTED_LINT_COMMAND="pnpm lint || echo \"⚠️ Linting issues found (continuing...)\""
else
    COMPUTED_BUILD_COMMAND="npm run build"
    COMPUTED_INSTALL_COMMAND="npm ci --cache .npm --prefer-offline"
    COMPUTED_TEST_COMMAND="npm test -- --coverage --watchAll=false"
    COMPUTED_LINT_COMMAND="npm run lint || echo \"⚠️ Linting issues found (continuing...)\""
fi

# Set defaults for optional values
ORIGINAL_GITLAB_HOST=${ORIGINAL_GITLAB_HOST:-"gitlab.com"}
ORIGINAL_PROJECT_TYPE=${ORIGINAL_PROJECT_TYPE:-"standard"}
ORIGINAL_NODE_VERSION=${ORIGINAL_NODE_VERSION:-"18"}
ORIGINAL_PACKAGE_MANAGER=${ORIGINAL_PACKAGE_MANAGER:-"npm"}
ORIGINAL_DEV_PROJECT=${ORIGINAL_DEV_PROJECT:-"$DEV_PROJECT"}

# Substitute all values - SECTION 1: Original Config
sed -i.bak "s|__ORIGINAL_GITLAB_USER__|$ORIGINAL_GITLAB_USER|g" "$MASTER_CONFIG"
sed -i.bak "s|__ORIGINAL_GITLAB_GROUP__|$ORIGINAL_GITLAB_GROUP|g" "$MASTER_CONFIG"
sed -i.bak "s|__ORIGINAL_GITLAB_HOST__|$ORIGINAL_GITLAB_HOST|g" "$MASTER_CONFIG"
sed -i.bak "s|__ORIGINAL_DEV_PROJECT__|$ORIGINAL_DEV_PROJECT|g" "$MASTER_CONFIG"
sed -i.bak "s|__ORIGINAL_STAGING_PROJECT__|$ORIGINAL_STAGING_PROJECT|g" "$MASTER_CONFIG"
sed -i.bak "s|__ORIGINAL_PROD_PROJECT__|$ORIGINAL_PROD_PROJECT|g" "$MASTER_CONFIG"
sed -i.bak "s|__ORIGINAL_DEV_PROJECT__|$ORIGINAL_DEV_PROJECT|g" "$MASTER_CONFIG"
sed -i.bak "s|__ORIGINAL_DEV_TUNNEL__|$ORIGINAL_DEV_TUNNEL|g" "$MASTER_CONFIG"
sed -i.bak "s|__ORIGINAL_STAGING_URL__|$ORIGINAL_STAGING_URL|g" "$MASTER_CONFIG"
sed -i.bak "s|__ORIGINAL_PROD_URL__|$ORIGINAL_PROD_URL|g" "$MASTER_CONFIG"
sed -i.bak "s|__ORIGINAL_PROJECT_TYPE__|$ORIGINAL_PROJECT_TYPE|g" "$MASTER_CONFIG"
sed -i.bak "s|__ORIGINAL_NODE_VERSION__|$ORIGINAL_NODE_VERSION|g" "$MASTER_CONFIG"
sed -i.bak "s|__ORIGINAL_PACKAGE_MANAGER__|$ORIGINAL_PACKAGE_MANAGER|g" "$MASTER_CONFIG"

# SECTION 2: Computed Values
sed -i.bak "s|__COMPUTED_GITLAB_PATH__|$COMPUTED_GITLAB_PATH|g" "$MASTER_CONFIG"
sed -i.bak "s|__COMPUTED_OS_TYPE__|$COMPUTED_OS_TYPE|g" "$MASTER_CONFIG"
sed -i.bak "s|__COMPUTED_CURRENT_USER__|$COMPUTED_CURRENT_USER|g" "$MASTER_CONFIG"
sed -i.bak "s|__COMPUTED_HOSTNAME__|$COMPUTED_HOSTNAME|g" "$MASTER_CONFIG"
sed -i.bak "s|__COMPUTED_DATE__|$COMPUTED_DATE|g" "$MASTER_CONFIG"
sed -i.bak "s|__COMPUTED_ACCID_DIR__|$COMPUTED_ACCID_DIR|g" "$MASTER_CONFIG"
sed -i.bak "s|__COMPUTED_PROJECT_DIR__|$COMPUTED_PROJECT_DIR|g" "$MASTER_CONFIG"
sed -i.bak "s|__COMPUTED_SCRIPT_DIR__|$COMPUTED_SCRIPT_DIR|g" "$MASTER_CONFIG"

# SECTION 3: SSH Key Configuration
sed -i.bak "s|__DEV_PERSONAL_KEY_NAME__|$DEV_PERSONAL_KEY_NAME|g" "$MASTER_CONFIG"
sed -i.bak "s|__DEV_DEPLOY_KEY_NAME__|$DEV_DEPLOY_KEY_NAME|g" "$MASTER_CONFIG"
sed -i.bak "s|__STAGING_PERSONAL_KEY_NAME__|$STAGING_PERSONAL_KEY_NAME|g" "$MASTER_CONFIG"
sed -i.bak "s|__STAGING_DEPLOY_KEY_NAME__|$STAGING_DEPLOY_KEY_NAME|g" "$MASTER_CONFIG"
sed -i.bak "s|__STAGING_SERVER_KEY_NAME__|$STAGING_SERVER_KEY_NAME|g" "$MASTER_CONFIG"
sed -i.bak "s|__PROD_PERSONAL_KEY_NAME__|$PROD_PERSONAL_KEY_NAME|g" "$MASTER_CONFIG"
sed -i.bak "s|__PROD_DEPLOY_KEY_NAME__|$PROD_DEPLOY_KEY_NAME|g" "$MASTER_CONFIG"
sed -i.bak "s|__PROD_SERVER_KEY_NAME__|$PROD_SERVER_KEY_NAME|g" "$MASTER_CONFIG"

sed -i.bak "s|__DEV_PERSONAL_KEY_PATH__|$DEV_PERSONAL_KEY_PATH|g" "$MASTER_CONFIG"
sed -i.bak "s|__DEV_DEPLOY_KEY_PATH__|$DEV_DEPLOY_KEY_PATH|g" "$MASTER_CONFIG"
sed -i.bak "s|__STAGING_PERSONAL_KEY_PATH__|$STAGING_PERSONAL_KEY_PATH|g" "$MASTER_CONFIG"
sed -i.bak "s|__STAGING_DEPLOY_KEY_PATH__|$STAGING_DEPLOY_KEY_PATH|g" "$MASTER_CONFIG"
sed -i.bak "s|__STAGING_SERVER_KEY_PATH__|$STAGING_SERVER_KEY_PATH|g" "$MASTER_CONFIG"
sed -i.bak "s|__PROD_PERSONAL_KEY_PATH__|$PROD_PERSONAL_KEY_PATH|g" "$MASTER_CONFIG"
sed -i.bak "s|__PROD_DEPLOY_KEY_PATH__|$PROD_DEPLOY_KEY_PATH|g" "$MASTER_CONFIG"
sed -i.bak "s|__PROD_SERVER_KEY_PATH__|$PROD_SERVER_KEY_PATH|g" "$MASTER_CONFIG"

# SECTION 4: Remote Server Configuration
sed -i.bak "s|__STAGING_HOST__|$STAGING_HOST|g" "$MASTER_CONFIG"
sed -i.bak "s|__PROD_HOST__|$PROD_HOST|g" "$MASTER_CONFIG"
sed -i.bak "s|__STAGING_USER__|$STAGING_USER|g" "$MASTER_CONFIG"
sed -i.bak "s|__PROD_USER__|$PROD_USER|g" "$MASTER_CONFIG"
sed -i.bak "s|__STAGING_CHOSEN__|$STAGING_CHOSEN|g" "$MASTER_CONFIG"
sed -i.bak "s|__PROD_CHOSEN__|$PROD_CHOSEN|g" "$MASTER_CONFIG"
sed -i.bak "s|__DEPLOY_HOME__|$DEPLOY_HOME|g" "$MASTER_CONFIG"
sed -i.bak "s|__DEPLOY_EXISTS__|$DEPLOY_EXISTS|g" "$MASTER_CONFIG"

# SECTION 5: Build Configuration
sed -i.bak "s|__BUILD_COMMAND__|$COMPUTED_BUILD_COMMAND|g" "$MASTER_CONFIG"
sed -i.bak "s|__INSTALL_COMMAND__|$COMPUTED_INSTALL_COMMAND|g" "$MASTER_CONFIG"
sed -i.bak "s|__TEST_COMMAND__|$COMPUTED_TEST_COMMAND|g" "$MASTER_CONFIG"
sed -i.bak "s|__LINT_COMMAND__|$COMPUTED_LINT_COMMAND|g" "$MASTER_CONFIG"
sed -i.bak "s|__DOCKER_IMAGE__|node:$NODE_VERSION|g" "$MASTER_CONFIG"
sed -i.bak "s|__DOCKER_TAG__|$NODE_VERSION|g" "$MASTER_CONFIG"

# Clean up backup file
rm -f "$MASTER_CONFIG.bak"

echo "✅ Master configuration file created: $MASTER_CONFIG"

# ============================================================================
# UPDATE TEMPLATE_BUILDER.SH TO USE MASTER CONFIG
# ============================================================================

# Now template_builder.sh just needs to source this file at the top:
echo "🔧 Template builder will now use master configuration"
echo ""
echo "📋 Master config contains:"
echo "   - All original user settings from accid_taker.html"
echo "   - All computed values from setup process"
echo "   - All SSH key paths and content"
echo "   - All build commands pre-computed"
echo "   - Environment flags and server settings"
echo ""
echo "🎯 Benefits:"
echo "   ✅ GitLab gets clean, pre-processed files"
echo "   ✅ No template processing needed in CI/CD"
echo "   ✅ All variables guaranteed available"
echo "   ✅ Single source of truth for all configuration"
echo ""