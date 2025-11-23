# ============================================================================
# STEP 1: MASTER CONFIG FIX - Replace export section in setup_accid_script.sh
# Replace the section around line 750 where you currently do exports
# ============================================================================

# ✅ 7. CREATE MASTER CONFIGURATION FILE (SINGLE SOURCE OF TRUTH)
echo "📋 Creating master configuration file..."

MASTER_CONFIG="$ACCID_DIR/.accid_master_config.sh"

echo "📖 Reading user configuration from: $CONFIG_FILE"

# Create comprehensive master config with ALL variables
cat > "$MASTER_CONFIG" << 'MASTER_EOF'
#!/bin/bash
# ============================================================================
# ACCID MASTER CONFIGURATION - Auto-generated
# Single source of truth for ALL template variables
# ============================================================================

# Basic project variables
DEV_PROJECT="__DEV_PROJECT__"
STAGING_PROJECT="__STAGING_PROJECT__"
PROD_PROJECT="__PROD_PROJECT__"
DEV_PROJECT="__DEV_PROJECT__"

# GitLab configuration
GITLAB_USER="__GITLAB_USER__"
GITLAB_GROUP="__GITLAB_GROUP__"
GITLAB_HOST="__GITLAB_HOST__"
GITLAB_PATH="__GITLAB_PATH__"

# Project settings
PROJECT_TYPE="__PROJECT_TYPE__"
NODE_VERSION="__NODE_VERSION__"
PACKAGE_MANAGER="__PACKAGE_MANAGER__"

# URLs
DEV_TUNNEL="__DEV_TUNNEL__"
STAGING_URL="__STAGING_URL__"
PROD_URL="__PROD_URL__"

# System information
OS_TYPE="__OS_TYPE__"
CURRENT_USER="__CURRENT_USER__"
DATE="__DATE__"

# Directory paths
ACCID_DIR="__ACCID_DIR__"
PROJECT_DIR="__PROJECT_DIR__"

# SSH key paths (all 8 keys)
DEV_PERSONAL_KEY_PATH="__DEV_PERSONAL_KEY_PATH__"
DEV_DEPLOY_KEY_PATH="__DEV_DEPLOY_KEY_PATH__"
STAGING_PERSONAL_KEY_PATH="__STAGING_PERSONAL_KEY_PATH__"
STAGING_DEPLOY_KEY_PATH="__STAGING_DEPLOY_KEY_PATH__"
STAGING_SERVER_KEY_PATH="__STAGING_SERVER_KEY_PATH__"
PROD_PERSONAL_KEY_PATH="__PROD_PERSONAL_KEY_PATH__"
PROD_DEPLOY_KEY_PATH="__PROD_DEPLOY_KEY_PATH__"
PROD_SERVER_KEY_PATH="__PROD_SERVER_KEY_PATH__"

# Server configuration
STAGING_HOST="__STAGING_HOST__"
PROD_HOST="__PROD_HOST__"
STAGING_CHOSEN="__STAGING_CHOSEN__"
PROD_CHOSEN="__PROD_CHOSEN__"

# Build commands (pre-computed)
BUILD_COMMAND="__BUILD_COMMAND__"
INSTALL_COMMAND="__INSTALL_COMMAND__"
TEST_COMMAND="__TEST_COMMAND__"
LINT_COMMAND="__LINT_COMMAND__"

# SSH Key content variables (loaded by function)
DEV_PERSONAL_KEY_CONTENT=""
DEV_DEPLOY_KEY_CONTENT=""
STAGING_PERSONAL_KEY_CONTENT=""
STAGING_DEPLOY_KEY_CONTENT=""
STAGING_SERVER_KEY_CONTENT=""
PROD_PERSONAL_KEY_CONTENT=""
PROD_DEPLOY_KEY_CONTENT=""
PROD_SERVER_KEY_CONTENT=""

# Legacy compatibility
PERSONAL_KEY_CONTENT=""
DEPLOY_KEY_CONTENT=""

# Function to load SSH key content safely
load_ssh_key_content() {
    echo "🔑 Loading SSH key content..."

    if [[ -f "$DEV_PERSONAL_KEY_PATH.pub" ]]; then
        DEV_PERSONAL_KEY_CONTENT=$(cat "$DEV_PERSONAL_KEY_PATH.pub")
        PERSONAL_KEY_CONTENT="$DEV_PERSONAL_KEY_CONTENT"  # Legacy support
        echo "✅ Dev personal key loaded"
    fi

    if [[ -f "$DEV_DEPLOY_KEY_PATH.pub" ]]; then
        DEV_DEPLOY_KEY_CONTENT=$(cat "$DEV_DEPLOY_KEY_PATH.pub")
        DEPLOY_KEY_CONTENT="$DEV_DEPLOY_KEY_CONTENT"  # Legacy support
        echo "✅ Dev deploy key loaded"
    fi

    if [[ -f "$STAGING_PERSONAL_KEY_PATH.pub" ]]; then
        STAGING_PERSONAL_KEY_CONTENT=$(cat "$STAGING_PERSONAL_KEY_PATH.pub")
        echo "✅ Staging personal key loaded"
    fi

    if [[ -f "$STAGING_DEPLOY_KEY_PATH.pub" ]]; then
        STAGING_DEPLOY_KEY_CONTENT=$(cat "$STAGING_DEPLOY_KEY_PATH.pub")
        echo "✅ Staging deploy key loaded"
    fi

    if [[ -f "$STAGING_SERVER_KEY_PATH.pub" ]]; then
        STAGING_SERVER_KEY_CONTENT=$(cat "$STAGING_SERVER_KEY_PATH.pub")
        echo "✅ Staging server key loaded"
    fi

    if [[ -f "$PROD_PERSONAL_KEY_PATH.pub" ]]; then
        PROD_PERSONAL_KEY_CONTENT=$(cat "$PROD_PERSONAL_KEY_PATH.pub")
        echo "✅ Prod personal key loaded"
    fi

    if [[ -f "$PROD_DEPLOY_KEY_PATH.pub" ]]; then
        PROD_DEPLOY_KEY_CONTENT=$(cat "$PROD_DEPLOY_KEY_PATH.pub")
        echo "✅ Prod deploy key loaded"
    fi

    if [[ -f "$PROD_SERVER_KEY_PATH.pub" ]]; then
        PROD_SERVER_KEY_CONTENT=$(cat "$PROD_SERVER_KEY_PATH.pub")
        echo "✅ Prod server key loaded"
    fi
}

# Auto-load keys when this file is sourced
if [[ "${BASH_SOURCE[0]}" != "${0}" ]]; then
    load_ssh_key_content
fi

MASTER_EOF

echo "✅ Master configuration template created"

# ============================================================================
# SUBSTITUTE ALL VALUES INTO MASTER CONFIG
# ============================================================================

echo "🔧 Populating master configuration with actual values..."

# Compute derived values
if [ -n "$GITLAB_GROUP" ]; then
    COMPUTED_GITLAB_PATH="$GITLAB_GROUP"
else
    COMPUTED_GITLAB_PATH="$GITLAB_USER"
fi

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
GITLAB_HOST=${GITLAB_HOST:-"gitlab.com"}
PROJECT_TYPE=${PROJECT_TYPE:-"standard"}
NODE_VERSION=${NODE_VERSION:-"18"}
PACKAGE_MANAGER=${PACKAGE_MANAGER:-"npm"}
DEV_PROJECT=${DEV_PROJECT:-"$DEV_PROJECT"}

# Substitute all values into master config
sed -i.bak "s|__DEV_PROJECT__|$DEV_PROJECT|g" "$MASTER_CONFIG"
sed -i.bak "s|__STAGING_PROJECT__|$STAGING_PROJECT|g" "$MASTER_CONFIG"
sed -i.bak "s|__PROD_PROJECT__|$PROD_PROJECT|g" "$MASTER_CONFIG"
sed -i.bak "s|__DEV_PROJECT__|$DEV_PROJECT|g" "$MASTER_CONFIG"
sed -i.bak "s|__GITLAB_USER__|$GITLAB_USER|g" "$MASTER_CONFIG"
sed -i.bak "s|__GITLAB_GROUP__|$GITLAB_GROUP|g" "$MASTER_CONFIG"
sed -i.bak "s|__GITLAB_HOST__|$GITLAB_HOST|g" "$MASTER_CONFIG"
sed -i.bak "s|__GITLAB_PATH__|$COMPUTED_GITLAB_PATH|g" "$MASTER_CONFIG"
sed -i.bak "s|__PROJECT_TYPE__|$PROJECT_TYPE|g" "$MASTER_CONFIG"
sed -i.bak "s|__NODE_VERSION__|$NODE_VERSION|g" "$MASTER_CONFIG"
sed -i.bak "s|__PACKAGE_MANAGER__|$PACKAGE_MANAGER|g" "$MASTER_CONFIG"
sed -i.bak "s|__DEV_TUNNEL__|$DEV_TUNNEL|g" "$MASTER_CONFIG"
sed -i.bak "s|__STAGING_URL__|$STAGING_URL|g" "$MASTER_CONFIG"
sed -i.bak "s|__PROD_URL__|$PROD_URL|g" "$MASTER_CONFIG"
sed -i.bak "s|__OS_TYPE__|$(uname -s)|g" "$MASTER_CONFIG"
sed -i.bak "s|__CURRENT_USER__|$(whoami)|g" "$MASTER_CONFIG"
sed -i.bak "s|__DATE__|$(date '+%Y-%m-%d %H:%M:%S')|g" "$MASTER_CONFIG"
sed -i.bak "s|__ACCID_DIR__|$ACCID_DIR|g" "$MASTER_CONFIG"
sed -i.bak "s|__PROJECT_DIR__|$PROJECT_DIR|g" "$MASTER_CONFIG"

# SSH key paths
sed -i.bak "s|__DEV_PERSONAL_KEY_PATH__|$DEV_PERSONAL_KEY_PATH|g" "$MASTER_CONFIG"
sed -i.bak "s|__DEV_DEPLOY_KEY_PATH__|$DEV_DEPLOY_KEY_PATH|g" "$MASTER_CONFIG"
sed -i.bak "s|__STAGING_PERSONAL_KEY_PATH__|$STAGING_PERSONAL_KEY_PATH|g" "$MASTER_CONFIG"
sed -i.bak "s|__STAGING_DEPLOY_KEY_PATH__|$STAGING_DEPLOY_KEY_PATH|g" "$MASTER_CONFIG"
sed -i.bak "s|__STAGING_SERVER_KEY_PATH__|$STAGING_SERVER_KEY_PATH|g" "$MASTER_CONFIG"
sed -i.bak "s|__PROD_PERSONAL_KEY_PATH__|$PROD_PERSONAL_KEY_PATH|g" "$MASTER_CONFIG"
sed -i.bak "s|__PROD_DEPLOY_KEY_PATH__|$PROD_DEPLOY_KEY_PATH|g" "$MASTER_CONFIG"
sed -i.bak "s|__PROD_SERVER_KEY_PATH__|$PROD_SERVER_KEY_PATH|g" "$MASTER_CONFIG"

# Server configuration
sed -i.bak "s|__STAGING_HOST__|$STAGING_HOST|g" "$MASTER_CONFIG"
sed -i.bak "s|__PROD_HOST__|$PROD_HOST|g" "$MASTER_CONFIG"
sed -i.bak "s|__STAGING_CHOSEN__|$STAGING_CHOSEN|g" "$MASTER_CONFIG"
sed -i.bak "s|__PROD_CHOSEN__|$PROD_CHOSEN|g" "$MASTER_CONFIG"

# Build commands
sed -i.bak "s|__BUILD_COMMAND__|$COMPUTED_BUILD_COMMAND|g" "$MASTER_CONFIG"
sed -i.bak "s|__INSTALL_COMMAND__|$COMPUTED_INSTALL_COMMAND|g" "$MASTER_CONFIG"
sed -i.bak "s|__TEST_COMMAND__|$COMPUTED_TEST_COMMAND|g" "$MASTER_CONFIG"
sed -i.bak "s|__LINT_COMMAND__|$COMPUTED_LINT_COMMAND|g" "$MASTER_CONFIG"

# Clean up backup file
rm -f "$MASTER_CONFIG.bak"

echo "✅ Master configuration file created: $MASTER_CONFIG"

# ✅ 8. BUILD ALL FILES FROM TEMPLATES (now with guaranteed variables)
echo "🎨 Building all files from templates with master config..."
cd "$ACCID_DIR"
./template_builder.sh

echo "✅ Template building complete!"