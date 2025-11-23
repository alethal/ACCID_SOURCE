# ============================================================================
# DUAL BLOTTER SYSTEM
# 1. .accid_blotter_template.sh - Safe defaults for templates
# 2. .accid_blotter.sh - User's actual config (can have blanks)
# ============================================================================

echo "📋 Creating dual blotter system..."

# ============================================================================
# 1. CREATE TEMPLATE BLOTTER (Safe defaults for everything)
# ============================================================================

TEMPLATE_BLOTTER="$PRIVATE_DIR/.accid_blotter_template.sh"

cat > "$TEMPLATE_BLOTTER" << 'EOF'
#!/bin/bash
# ============================================================================
# ACCID BLOTTER TEMPLATE - Safe defaults for all templates
# This file provides fallback values when user config is blank
# ============================================================================

# ============================================================================
# CORE CONFIGURATION (Safe defaults)
# ============================================================================

# GitLab Configuration
export GITLAB_USER="${GITLAB_USER:-demo-user}"
export GITLAB_GROUP="${GITLAB_GROUP:-}"
export GITLAB_HOST="${GITLAB_HOST:-gitlab.com}"
export GITLAB_PATH="${GITLAB_PATH:-$GITLAB_USER}"

# Project Names
export DEV_PROJECT="${DEV_PROJECT:-my-awesome-project}"
export STAGING_PROJECT="${STAGING_PROJECT:-${DEV_PROJECT}-stage}"
export PROD_PROJECT="${PROD_PROJECT:-${DEV_PROJECT}-prod}"

# URLs and Tunnels
export DEV_TUNNEL="${DEV_TUNNEL:-${DEV_PROJECT}-dev}"
export STAGING_URL="${STAGING_URL:-https://staging.${DEV_PROJECT}.com}"
export PROD_URL="${PROD_URL:-https://${DEV_PROJECT}.com}"

# Project Type and Build Settings
export PROJECT_TYPE="${PROJECT_TYPE:-standard}"
export NODE_VERSION="${NODE_VERSION:-18}"
export PACKAGE_MANAGER="${PACKAGE_MANAGER:-npm}"

# ============================================================================
# SAFE SERVER DEFAULTS (Always valid for templates)
# ============================================================================

# Server hostnames (safe defaults - won't break SSH config)
export STAGING_HOST="${STAGING_HOST:-staging.example.com}"
export PROD_HOST="${PROD_HOST:-production.example.com}"

# Server users (standard defaults)
export STAGING_USER="${STAGING_USER:-deploy}"
export PROD_USER="${PROD_USER:-deploy}"

# Environment deployment flags (safe defaults)
export STAGING_CHOSEN="${STAGING_CHOSEN:-false}"
export PROD_CHOSEN="${PROD_CHOSEN:-false}"

# ============================================================================
# SSH KEY PATHS (Always computed safely)
# ============================================================================

# Directory paths
export ACCID_DIR="${ACCID_DIR:-$(pwd)}"
export SSH_DIR="${SSH_DIR:-$ACCID_DIR/ssh_keys}"

# SSH Key Paths (computed from safe values)
export DEV_PERSONAL_KEY_PATH="$SSH_DIR/${DEV_PROJECT}_personal"
export DEV_DEPLOY_KEY_PATH="$SSH_DIR/${DEV_PROJECT}_deploy"
export STAGING_PERSONAL_KEY_PATH="$SSH_DIR/${STAGING_PROJECT}_personal"
export STAGING_DEPLOY_KEY_PATH="$SSH_DIR/${STAGING_PROJECT}_deploy"
export STAGING_SERVER_KEY_PATH="$SSH_DIR/${STAGING_PROJECT}_server"
export PROD_PERSONAL_KEY_PATH="$SSH_DIR/${PROD_PROJECT}_personal"
export PROD_DEPLOY_KEY_PATH="$SSH_DIR/${PROD_PROJECT}_deploy"
export PROD_SERVER_KEY_PATH="$SSH_DIR/${PROD_PROJECT}_server"

# ============================================================================
# BUILD CONFIGURATION (Computed safely)
# ============================================================================

# Package manager commands (computed based on safe defaults)
if [ "${PACKAGE_MANAGER:-npm}" = "yarn" ]; then
    export BUILD_COMMAND="yarn build"
    export INSTALL_COMMAND="yarn install --frozen-lockfile"
    export TEST_COMMAND="yarn test --coverage --watchAll=false"
    export LINT_COMMAND="yarn lint || echo '⚠️ Linting issues found'"
elif [ "${PACKAGE_MANAGER:-npm}" = "pnpm" ]; then
    export BUILD_COMMAND="pnpm build"
    export INSTALL_COMMAND="npm install -g pnpm && pnpm install --frozen-lockfile"
    export TEST_COMMAND="pnpm test --coverage --watchAll=false"
    export LINT_COMMAND="pnpm lint || echo '⚠️ Linting issues found'"
else
    export BUILD_COMMAND="npm run build"
    export INSTALL_COMMAND="npm ci --cache .npm --prefer-offline"
    export TEST_COMMAND="npm test -- --coverage --watchAll=false"
    export LINT_COMMAND="npm run lint || echo '⚠️ Linting issues found'"
fi

echo "✅ Template blotter loaded - all variables have safe defaults"
EOF

chmod +x "$TEMPLATE_BLOTTER"

# ============================================================================
# 2. CREATE USER BLOTTER (User's actual config - can have blanks)
# ============================================================================

USER_BLOTTER="$PRIVATE_DIR/.accid_blotter.sh"

cat > "$USER_BLOTTER" << EOF
#!/bin/bash
# ============================================================================
# ACCID USER BLOTTER - User's actual configuration
# User controls these values - blanks are allowed
# ============================================================================

# ============================================================================
# USER'S ACTUAL CONFIGURATION
# ============================================================================

# GitLab Configuration (from user input)
export GITLAB_USER="$GITLAB_USER"
export GITLAB_GROUP="$GITLAB_GROUP"
export GITLAB_HOST="$GITLAB_HOST"
export GITLAB_PATH="$GITLAB_PATH"

# Project Names (from user input)
export DEV_PROJECT="$DEV_PROJECT"
export STAGING_PROJECT="$STAGING_PROJECT"
export PROD_PROJECT="$PROD_PROJECT"

# URLs and Tunnels (from user input)
export DEV_TUNNEL="$DEV_TUNNEL"
export STAGING_URL="$STAGING_URL"
export PROD_URL="$PROD_URL"

# Project Type (from user input)
export PROJECT_TYPE="$PROJECT_TYPE"
export NODE_VERSION="$NODE_VERSION"
export PACKAGE_MANAGER="$PACKAGE_MANAGER"

# ============================================================================
# SERVER CONFIGURATION (User can leave blank!)
# ============================================================================

# Server hostnames (USER CONTROLS - can be blank)
export STAGING_HOST="$STAGING_HOST"
export PROD_HOST="$PROD_HOST"

# Server users (USER CONTROLS - can be blank)
export STAGING_USER="$STAGING_USER"
export PROD_USER="$PROD_USER"

# Environment flags (USER CONTROLS)
export STAGING_CHOSEN="$STAGING_CHOSEN"
export PROD_CHOSEN="$PROD_CHOSEN"

# ============================================================================
# COMPUTED VALUES (always calculated)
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

# SSH Key Paths (computed)
export DEV_PERSONAL_KEY_PATH="$DEV_PERSONAL_KEY_PATH"
export DEV_DEPLOY_KEY_PATH="$DEV_DEPLOY_KEY_PATH"
export STAGING_PERSONAL_KEY_PATH="$STAGING_PERSONAL_KEY_PATH"
export STAGING_DEPLOY_KEY_PATH="$STAGING_DEPLOY_KEY_PATH"
export STAGING_SERVER_KEY_PATH="$STAGING_SERVER_KEY_PATH"
export PROD_PERSONAL_KEY_PATH="$PROD_PERSONAL_KEY_PATH"
export PROD_DEPLOY_KEY_PATH="$PROD_DEPLOY_KEY_PATH"
export PROD_SERVER_KEY_PATH="$PROD_SERVER_KEY_PATH"

echo "✅ User blotter loaded - user's actual configuration"
EOF

chmod +x "$USER_BLOTTER"

# ============================================================================
# 3. CREATE SMART LOADER FUNCTION
# ============================================================================

cat > "$PRIVATE_DIR/load_blotter_with_fallbacks.sh" << 'EOF'
#!/bin/bash
# Smart blotter loader - user config with template fallbacks

load_accid_config() {
    # First, load template defaultsz2
    if [[ -f "$(dirname "$0")/.accid_blotter_template.sh" ]]; then
        source "$(dirname "$0")/.accid_blotter_template.sh"
    fi

    # Then, load user config (overrides defaults where provided)
    if [[ -f "$(dirname "$0")/.accid_blotter.sh" ]]; then
        source "$(dirname "$0")/.accid_blotter.sh"
    fi

    echo "✅ ACCID config loaded with safe fallbacks"
}

# Load the configuration
load_accid_config
EOF

chmod +x "$PRIVATE_DIR/load_blotter_with_fallbacks.sh"

echo "✅ Dual blotter system created!"
echo "📁 Template blotter: $TEMPLATE_BLOTTER (safe defaults)"
echo "📁 User blotter: $USER_BLOTTER (user's actual config)"
echo "🔧 Smart loader: load_blotter_with_fallbacks.sh"