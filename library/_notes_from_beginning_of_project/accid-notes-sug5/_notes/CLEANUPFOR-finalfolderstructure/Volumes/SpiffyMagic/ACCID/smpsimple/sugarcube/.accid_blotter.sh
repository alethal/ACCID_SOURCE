
#!/bin/bash
# ============================================================================
# ACCID BLOTTER - Complete Static Configuration
# Single source of truth - human readable, backup-able, reusable
# Generated: 2025-08-05 07:03:17
# ============================================================================



# ============================================================================
# SECTION 1: ORIGINAL USER CONFIGURATION
# ============================================================================

# GitLab Configuration
export GITLAB_USER="spiffy"
export GITLAB_GROUP=""
export GITLAB_HOST="gitlab.com"
export GITLAB_PATH="spiffy"

# Project Names
export DEV_PROJECT="smpsimple"
export STAGING_PROJECT=""
export PROD_PROJECT=""

# URLs and Tunnels
export STAGING_URL=""
export PROD_URL=""

# Localhost.run configuration
export LHRUN_CUSTOM_DOMAIN=""
export LHRUN_SUB_DOMAIN=""

# Project Type and Build Settings
export PROJECT_TYPE="standard"
export NODE_VERSION="18"
export PACKAGE_MANAGER="npm"

# ============================================================================
# SECTION 2: COMPUTED VALUES
# ============================================================================

# System information
export OS_TYPE="Darwin"
export CURRENT_USER="spiffy"
export HOSTNAME="shawneee-mini"
export DATE="2025-08-05 07:03:17"

# Directory paths
export ACCID_DIR="/Volumes/SpiffyMagic/ACCID"
export PROJECT_DIR="/Volumes/SpiffyMagic/ACCID/smpsimple"
export SSH_DIR="/Volumes/SpiffyMagic/ACCID//smpsimple/sugarcubes/ssh-keys/"
export PRIVATE_DIR="/Volumes/SpiffyMagic/ACCID/dashboard/private"
export CONFIG_FILE="/Volumes/SpiffyMagic/ACCID/dashboard/private/accid_config.json"

# Deploy configuration
export DEPLOY_USER="spiffy"
export DEPLOY_HOME="/Users/spiffy"

# ============================================================================
# SECTION 3: SSH KEY CONFIGURATION (all 8 keys)
# ============================================================================

# SSH Key Paths (full paths to key files)
export DEV_PERSONAL_KEY_PATH="/Volumes/SpiffyMagic/ACCID//smpsimple/sugarcubes/ssh-keys//smpsimple_personal"
export DEV_DEPLOY_KEY_PATH="/Volumes/SpiffyMagic/ACCID//smpsimple/sugarcubes/ssh-keys//smpsimple_deploy"
export STAGING_PERSONAL_KEY_PATH="/Volumes/SpiffyMagic/ACCID//smpsimple/sugarcubes/ssh-keys//_personal"
export STAGING_DEPLOY_KEY_PATH="/Volumes/SpiffyMagic/ACCID//smpsimple/sugarcubes/ssh-keys//_deploy"
export STAGING_SERVER_KEY_PATH="/Volumes/SpiffyMagic/ACCID//smpsimple/sugarcubes/ssh-keys//_server"
export PROD_PERSONAL_KEY_PATH="/Volumes/SpiffyMagic/ACCID//smpsimple/sugarcubes/ssh-keys//_personal"
export PROD_DEPLOY_KEY_PATH="/Volumes/SpiffyMagic/ACCID//smpsimple/sugarcubes/ssh-keys//_deploy"
export PROD_SERVER_KEY_PATH="/Volumes/SpiffyMagic/ACCID//smpsimple/sugarcubes/ssh-keys//_server"

# ============================================================================
# SECTION 4: REMOTE SERVER CONFIGURATION (if configured)
# ============================================================================

# Server hostnames (empty if not configured)
export STAGING_HOST="192.168.1.44"
export PROD_HOST="192.45.22.65"

# Server users (if configured)
export STAGING_USER=""
export PROD_USER=""

# Environment deployment flags
export STAGING_CHOSEN="false"
export PROD_CHOSEN="true"

# Deploy home directories
export DEPLOY_HOME="/Users/spiffy"
export DEPLOY_EXISTS="true"

# ============================================================================
# SECTION 5: BUILD CONFIGURATION (derived from project type)
# ============================================================================

# Package manager commands (computed based on user choice)
export BUILD_COMMAND="npm run build"
export INSTALL_COMMAND="npm ci --cache .npm --prefer-offline"
export TEST_COMMAND="npm test -- --coverage --watchAll=false"
export LINT_COMMAND="npm run lint || echo '⚠️ Linting issues found (continuing...)'"

# Docker configuration
export DOCKER_IMAGE="node:18-alpine"
export DOCKER_TAG="latest"

# ============================================================================
# SECTION 6: ACCID DASHBOARD CONFIGURATION
# ============================================================================
export ACCID_DASHBOARD_PORT="8000"
export ACCID_DASHBOARD_HOST="localhost"
export ACCID_DASHBOARD_URL="http://localhost:8000"
export PROJECT_LANDING_PAGE="smpsimple/"

# ============================================================================
# SECTION 7: HELPER FUNCTIONS
# ============================================================================

# Function to display configuration summary
show_config_summary() {
    echo ""
    echo "📋 ACCID Configuration Summary"
    echo "=============================="
    echo "🎯 Project: $DEV_PROJECT ($PROJECT_TYPE)"
    echo "👤 GitLab User: $GITLAB_USER"
    echo "🌐 GitLab Host: $GITLAB_HOST"
    if [[ "$PROJECT_TYPE" == "react" ]]; then
        echo "📦 Package Manager: $PACKAGE_MANAGER"
        echo "🟢 Node Version: $NODE_VERSION"
    fi
    echo "🏠 Staging: $([ "$STAGING_CHOSEN" == "true" ] && echo "Enabled ($STAGING_URL)" || echo "Disabled")"
    echo "🏭 Production: $([ "$PROD_CHOSEN" == "true" ] && echo "Enabled ($PROD_URL)" || echo "Disabled")"
    echo "🔑 SSH Keys: 8 keys generated"
    echo ""
}

echo "✅ ACCID Blotter loaded - all variables exported"
