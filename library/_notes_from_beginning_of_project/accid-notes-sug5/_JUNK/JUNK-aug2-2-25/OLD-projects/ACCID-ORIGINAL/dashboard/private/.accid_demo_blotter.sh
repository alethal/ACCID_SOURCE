#!/bin/bash
# ============================================================================
# ACCID USER BLOTTER - User's actual configuration
# User controls these values - blanks are allowed
# ============================================================================

# ============================================================================
# USER'S ACTUAL CONFIGURATION
# ============================================================================

# GitLab Configuration (from user input)
export GITLAB_USER="demo-user-gitlab"
export GITLAB_GROUP=""
export GITLAB_HOST="other"
export GITLAB_PATH="demo-user-gitlab"

# Project Names (from user input)
export DEV_PROJECT="dev-demo"
export STAGING_PROJECT=""
export PROD_PROJECT=""

# URLs and Tunnels (from user input)
export DEV_TUNNEL=""
export STAGING_URL=""
export PROD_URL=""

# Project Type (from user input)
export PROJECT_TYPE="react"
export NODE_VERSION="18"
export PACKAGE_MANAGER="npm"

# ============================================================================
# SERVER CONFIGURATION (User can leave blank!)
# ============================================================================

# Server hostnames (USER CONTROLS - can be blank)
export STAGING_HOST=""
export PROD_HOST=""

# Server users (USER CONTROLS - can be blank)
export STAGING_USER=""
export PROD_USER=""

# Environment flags (USER CONTROLS)
export STAGING_CHOSEN="false"
export PROD_CHOSEN="false"

# ============================================================================
# COMPUTED VALUES (always calculated)
# ============================================================================

# System information
export OS_TYPE="Darwin"
export CURRENT_USER="spiffy"
export HOSTNAME="shawneee-mini"
export DATE="2025-07-29 18:14:00"

# Directory paths
export ACCID_DIR="/Volumes/SpiffyMagic/ACCID"
export PROJECT_DIR="/Volumes/SpiffyMagic/ACCID/dev-demo"
export SSH_DIR="/Volumes/SpiffyMagic/ACCID/dev-demo/ssh_keys"
export PRIVATE_DIR="/Volumes/SpiffyMagic/ACCID/dashboard/private"

# SSH Key Paths (computed)
export DEV_PERSONAL_KEY_PATH="/Volumes/SpiffyMagic/ACCID/dev-demo/ssh_keys/dev-demo_personal"
export DEV_DEPLOY_KEY_PATH="/Volumes/SpiffyMagic/ACCID/dev-demo/ssh_keys/dev-demo_deploy"
export STAGING_PERSONAL_KEY_PATH="/Volumes/SpiffyMagic/ACCID/dev-demo/ssh_keys/_personal"
export STAGING_DEPLOY_KEY_PATH="/Volumes/SpiffyMagic/ACCID/dev-demo/ssh_keys/_deploy"
export STAGING_SERVER_KEY_PATH="/Volumes/SpiffyMagic/ACCID/dev-demo/ssh_keys/_server"
export PROD_PERSONAL_KEY_PATH="/Volumes/SpiffyMagic/ACCID/dev-demo/ssh_keys/_personal"
export PROD_DEPLOY_KEY_PATH="/Volumes/SpiffyMagic/ACCID/dev-demo/ssh_keys/_deploy"
export PROD_SERVER_KEY_PATH="/Volumes/SpiffyMagic/ACCID/dev-demo/ssh_keys/_server"

echo "✅ User blotter loaded - user's actual configuration"
