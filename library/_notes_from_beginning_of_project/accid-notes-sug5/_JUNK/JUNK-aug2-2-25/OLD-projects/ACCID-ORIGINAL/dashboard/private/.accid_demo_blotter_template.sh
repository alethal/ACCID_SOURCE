#!/bin/bash
# ============================================================================
# ACCID DEMO BLOTTER TEMPLATE - DEMO INFO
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
export DEV_PROJECT="${DEV_PROJECT:-demo-project}"
export STAGING_PROJECT="${STAGING_PROJECT:-${DEV_PROJECT}demo-stage}"
export PROD_PROJECT="${PROD_PROJECT:-${DEV_PROJECT}-demo-prod}"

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
export SSH_DIR="${SSH_DIR:-$ACCID_DIR/demo_ssh_keys}"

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
