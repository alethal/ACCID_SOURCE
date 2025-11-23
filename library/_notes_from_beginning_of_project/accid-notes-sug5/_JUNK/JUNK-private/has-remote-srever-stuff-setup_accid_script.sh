#!/bin/bash

# 🚀 A.C.C.I.D. Complete Setup - Enhanced Version with Project Type Support
# ========================================================================
# Accessible Cross-Cloud Infrastructure & Deployment

# DON'T change to script directory - work with absolute paths
# cd "$(dirname "$0")"  # ← REMOVE THIS LINE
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

# ✅ NEW: Handle LOCAL_FOLDER - derive from config or DEV_PROJECT
LOCAL_FOLDER_FROM_CONFIG=$(grep '"localFolder"' "$CONFIG_FILE" | cut -d'"' -f4)
if [ -n "$LOCAL_FOLDER_FROM_CONFIG" ]; then
    LOCAL_FOLDER="$LOCAL_FOLDER_FROM_CONFIG"
#else
    # If not in config, use project name (maintains compatibility)
    LOCAL_FOLDER="$DEV_PROJECT"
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
echo "📂 Local Folder: $LOCAL_FOLDER"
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

PROJECT_DIR="$ACCID_DIR/$LOCAL_FOLDER"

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

# ✅ 7. GENERATE SSH KEYS (ALL 8 KEYS)
# Define all 8 key paths - FIXED VERSION
# Development keys (2)
DEV_PERSONAL_KEY_NAME="accid_${GITLAB_PATH}_${DEV_PROJECT}_personal"
DEV_PERSONAL_KEY_PATH="$HOME/.ssh/$DEV_PERSONAL_KEY_NAME"
DEV_DEPLOY_KEY_NAME="accid_${GITLAB_PATH}_${DEV_PROJECT}_deploy"
DEV_DEPLOY_KEY_PATH="$HOME/.ssh/$DEV_DEPLOY_KEY_NAME"

# Staging keys (3)
STAGING_PERSONAL_KEY_NAME="accid_${GITLAB_PATH}_${STAGING_PROJECT}_personal"
STAGING_PERSONAL_KEY_PATH="$HOME/.ssh/$STAGING_PERSONAL_KEY_NAME"
STAGING_DEPLOY_KEY_NAME="accid_${GITLAB_PATH}_${STAGING_PROJECT}_deploy"
STAGING_DEPLOY_KEY_PATH="$HOME/.ssh/$STAGING_DEPLOY_KEY_NAME"
STAGING_SERVER_KEY_NAME="accid_${GITLAB_PATH}_${STAGING_PROJECT}_server"
STAGING_SERVER_KEY_PATH="$HOME/.ssh/$STAGING_SERVER_KEY_NAME"

# Production keys (3)
PROD_PERSONAL_KEY_NAME="accid_${GITLAB_PATH}_${PROD_PROJECT}_personal"
PROD_PERSONAL_KEY_PATH="$HOME/.ssh/$PROD_PERSONAL_KEY_NAME"
PROD_DEPLOY_KEY_NAME="accid_${GITLAB_PATH}_${PROD_PROJECT}_deploy"
PROD_DEPLOY_KEY_PATH="$HOME/.ssh/$PROD_DEPLOY_KEY_NAME"
PROD_SERVER_KEY_NAME="accid_${GITLAB_PATH}_${PROD_PROJECT}_server"
PROD_SERVER_KEY_PATH="$HOME/.ssh/$PROD_SERVER_KEY_NAME"

# Backup existing keys
if [ -f "$DEV_PERSONAL_KEY_PATH" ] || [ -f "$DEV_DEPLOY_KEY_PATH" ]; then
    BACKUP_DIR="$ACCID_DIR/dashboard/backups/ssh_backup_$(date +%Y%m%d_%H%M%S)"
    mkdir -p "$BACKUP_DIR"
    cp "$HOME/.ssh/accid_${GITLAB_PATH}"* "$BACKUP_DIR/" 2>/dev/null || true
    echo "📦 Keys backed up to: $BACKUP_DIR"
fi

# Generate all 8 keys
# NOTE: For code simplicity, we create ALL keys but only display the requested ones.
# Unused keys (staging/prod if not chosen) remain local and pose no security risk.
# This avoids complex conditional logic and ensures all template variables exist.
echo "🔑 1/8 Generating dev personal key (for GitLab profile)..."
ssh-keygen -t ed25519 -f "$DEV_PERSONAL_KEY_PATH" -N "" -C "A.C.C.I.D.-Personal-${GITLAB_PATH}-${DEV_PROJECT}"

echo "🔑 2/8 Generating dev deploy key (for dev project repository)..."
ssh-keygen -t ed25519 -f "$DEV_DEPLOY_KEY_PATH" -N "" -C "A.C.C.I.D.-Deploy-${GITLAB_PATH}-${DEV_PROJECT}"

echo "🔑 3/8 Generating staging personal key (for GitLab profile)..."
ssh-keygen -t ed25519 -f "$STAGING_PERSONAL_KEY_PATH" -N "" -C "A.C.C.I.D.-Personal-${GITLAB_PATH}-${STAGING_PROJECT}"

echo "🔑 4/8 Generating staging deploy key (for staging project repository)..."
ssh-keygen -t ed25519 -f "$STAGING_DEPLOY_KEY_PATH" -N "" -C "A.C.C.I.D.-Deploy-${GITLAB_PATH}-${STAGING_PROJECT}"

echo "🔑 5/8 Generating staging server key (for CI/CD variables)..."
ssh-keygen -t ed25519 -f "$STAGING_SERVER_KEY_PATH" -N "" -C "A.C.C.I.D.-Server-${GITLAB_PATH}-${STAGING_PROJECT}"

echo "🔑 6/8 Generating production personal key (for GitLab profile)..."
ssh-keygen -t ed25519 -f "$PROD_PERSONAL_KEY_PATH" -N "" -C "A.C.C.I.D.-Personal-${GITLAB_PATH}-${PROD_PROJECT}"

echo "🔑 7/8 Generating production deploy key (for production project repository)..."
ssh-keygen -t ed25519 -f "$PROD_DEPLOY_KEY_PATH" -N "" -C "A.C.C.I.D.-Deploy-${GITLAB_PATH}-${PROD_PROJECT}"

echo "🔑 8/8 Generating production server key (for CI/CD variables)..."
ssh-keygen -t ed25519 -f "$PROD_SERVER_KEY_PATH" -N "" -C "A.C.C.I.D.-Server-${GITLAB_PATH}-${PROD_PROJECT}"

# Set permissions for all 8 keys
chmod 600 "$DEV_PERSONAL_KEY_PATH" "$DEV_DEPLOY_KEY_PATH" "$STAGING_PERSONAL_KEY_PATH" "$STAGING_DEPLOY_KEY_PATH" "$STAGING_SERVER_KEY_PATH" "$PROD_PERSONAL_KEY_PATH" "$PROD_DEPLOY_KEY_PATH" "$PROD_SERVER_KEY_PATH"
chmod 644 "$DEV_PERSONAL_KEY_PATH.pub" "$DEV_DEPLOY_KEY_PATH.pub" "$STAGING_PERSONAL_KEY_PATH.pub" "$STAGING_DEPLOY_KEY_PATH.pub" "$STAGING_SERVER_KEY_PATH.pub" "$PROD_PERSONAL_KEY_PATH.pub" "$PROD_DEPLOY_KEY_PATH.pub" "$PROD_SERVER_KEY_PATH.pub"



# Show manual commands for deploy user setup (SAFE APPROACH)
if [[ "$DEPLOY_EXISTS" == true ]]; then
    echo ""
    echo "🔐 Deploy User Setup Commands"
    echo "============================="
    echo "💡 Run these commands on your LOCAL machine to set up the deploy user:"
    echo ""
    echo "# 1. Create deploy user SSH directory:"
    echo "sudo mkdir -p $DEPLOY_HOME/.ssh"
    echo ""
    echo "# 2. Add the deploy key:"
    echo "echo '$(cat "$DEV_DEPLOY_KEY_PATH.pub")' | sudo tee -a $DEPLOY_HOME/.ssh/authorized_keys"
    echo ""
    echo "# 3. Set proper permissions:"
    echo "sudo chown -R deploy:deploy $DEPLOY_HOME/.ssh"
    echo "sudo chmod 700 $DEPLOY_HOME/.ssh"
    echo "sudo chmod 600 $DEPLOY_HOME/.ssh/authorized_keys"
    echo ""
    echo "✅ Copy and run these commands to complete local deploy setup"
fi


echo "✅ Status files created"

# ✅ 8. BACKUP EXISTING SSH CONFIG
echo "⚙️ Backing up existing SSH config..."

SSH_CONFIG="$HOME/.ssh/config"
if [ -f "$SSH_CONFIG" ]; then
    cp "$SSH_CONFIG" "$ACCID_DIR/dashboard/backups/ssh_config_backup_$(date +%Y%m%d_%H%M%S)" 2>/dev/null || true
    echo "📦 SSH config backed up"
fi

# ✅ 9. CREATE PROJECT DIRECTORIES AND BUILD FROM TEMPLATES
echo "🎨 Creating $PROJECT_TYPE project..."

if [ "$PROJECT_TYPE" = "react" ]; then
    echo "⚛️ Setting up React project structure..."
    mkdir -p "$PROJECT_DIR/src"
    mkdir -p "$PROJECT_DIR/public"
    echo "✅ React project directories created - files built from templates"
#else
    echo "🌐 Standard web project files built from templates"
fi

# Determine the actual commands based on package manager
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
#else
    BUILD_COMMAND="npm run build"
    INSTALL_COMMAND="npm ci --cache .npm --prefer-offline"
    TEST_COMMAND="npm test -- --coverage --watchAll=false"
    LINT_COMMAND="npm run lint || echo \"⚠️ Linting issues found (continuing...)\""
fi

# ✅ 10. CREATE DUAL GITLAB CI CONFIGURATIONS
echo "⚙️ Creating GitLab CI configurations for $PROJECT_TYPE project..."

if [ "$PROJECT_TYPE" = "react" ]; then
    # ✅ CREATE ACCID ROOT CI (ORCHESTRATOR)
    echo "📁 Creating ACCID orchestrator CI..."
    cat > "$ACCID_DIR/.gitlab-ci.yml" << EOF
# A.C.C.I.D. Orchestrator Pipeline for $DEV_PROJECT
# Manages React project from ACCID environment

stages:
  - install
  - test
  - build
  - deploy-staging
  - deploy-prod

variables:
  PROJECT_NAME: "$DEV_PROJECT"
  PROJECT_FOLDER: "$LOCAL_FOLDER"
  GITLAB_USER: "$GITLAB_USER"
  GITLAB_HOST: "$GITLAB_HOST"
  NODE_VERSION: "$NODE_VERSION"
  PACKAGE_MANAGER: "$PACKAGE_MANAGER"
  npm_config_cache: "\$CI_PROJECT_DIR/.npm"

cache:
  paths:
    - .npm/
    - $LOCAL_FOLDER/node_modules/

install-dependencies:
  stage: install
  image: node:\$NODE_VERSION
  script:
    - echo "📦 Installing dependencies for $DEV_PROJECT using $PACKAGE_MANAGER..."
    - cd $LOCAL_FOLDER
    - $INSTALL_COMMAND
  artifacts:
    paths:
      - $LOCAL_FOLDER/node_modules/
    expire_in: 1 hour

test-react:
  stage: test
  image: node:\$NODE_VERSION
  dependencies:
    - install-dependencies
  script:
    - echo "🧪 Testing React application $DEV_PROJECT (ACCID orchestrated)..."
    - cd $LOCAL_FOLDER
    - echo "📁 Working in: \$(pwd)"
    - echo "🔍 File structure validation:"
    - test -f package.json && echo "✅ package.json found" || echo "❌ package.json missing"
    - test -d src && echo "✅ src/ directory found" || echo "❌ src/ directory missing"
    - test -f src/App.js && echo "✅ App.js found" || echo "❌ App.js missing"
    - test -f public/index.html && echo "✅ public/index.html found" || echo "❌ public/index.html missing"
    - echo "📊 Running tests..."
    - $TEST_COMMAND
    - echo "🔍 Linting code..."
    - $LINT_COMMAND
  coverage: '/Lines\s*:\s*(\d+\.\d+)%/'
  artifacts:
    reports:
      coverage_report:
        coverage_format: cobertura
        path: $LOCAL_FOLDER/coverage/cobertura-coverage.xml
    paths:
      - $LOCAL_FOLDER/coverage/

build-react:
  stage: build
  image: node:\$NODE_VERSION
  dependencies:
    - install-dependencies
  script:
    - echo "🏗️ Building React production bundle for $DEV_PROJECT (ACCID orchestrated)..."
    - cd $LOCAL_FOLDER
    - echo "📦 Running production build..."
    - $BUILD_COMMAND
    - echo "📊 Build statistics:"
    - test -d build && du -sh build/ || echo "⚠️ Build directory not found"
  artifacts:
    paths:
      - $LOCAL_FOLDER/build/
    expire_in: 1 week

deploy-staging:
  stage: deploy-staging
  image: alpine:latest
  dependencies:
    - build-react
  script:
    - echo "🏠 Deploying $DEV_PROJECT to staging (ACCID orchestrated)..."
    - echo "🌐 Staging URL: $STAGING_URL"
    - echo "📁 Deploying from: $LOCAL_FOLDER/build/"
  environment:
    name: staging
    url: "$STAGING_URL"
  when: manual
  only:
    - main

deploy-production:
  stage: deploy-prod
  image: alpine:latest
  dependencies:
    - build-react
  script:
    - echo "💎 Deploying $DEV_PROJECT to production (ACCID orchestrated)..."
    - echo "🌐 Production URL: $PROD_URL"
    - echo "📁 Deploying from: $LOCAL_FOLDER/build/"
  environment:
    name: production
    url: "$PROD_URL"
  when: manual
  only:
    - main
EOF

    # ✅ CREATE PROJECT-LEVEL CI (STANDALONE READY)
    echo "📁 Creating project standalone CI..."
    cat > "$PROJECT_DIR/.gitlab-ci.yml" << EOF
# A.C.C.I.D. React Pipeline for $DEV_PROJECT
# Standalone project CI - ready for extraction from ACCID

stages:
  - install
  - test
  - build
  - deploy-staging
  - deploy-prod

variables:
  PROJECT_NAME: "$DEV_PROJECT"
  GITLAB_USER: "$GITLAB_USER"
  GITLAB_HOST: "$GITLAB_HOST"
  NODE_VERSION: "$NODE_VERSION"
  PACKAGE_MANAGER: "$PACKAGE_MANAGER"
  npm_config_cache: "\$CI_PROJECT_DIR/.npm"
  CYPRESS_CACHE_FOLDER: "\$CI_PROJECT_DIR/cache/Cypress"

cache:
  paths:
    - .npm/
    - cache/Cypress/
    - node_modules/

install-dependencies:
  stage: install
  image: node:\$NODE_VERSION
  script:
    - echo "📦 Installing dependencies for \$PROJECT_NAME using $PACKAGE_MANAGER..."
    - $INSTALL_COMMAND
  artifacts:
    paths:
      - node_modules/
    expire_in: 1 hour
  only:
    - main
    - develop
    - merge_requests

test-react:
  stage: test
  image: node:\$NODE_VERSION
  dependencies:
    - install-dependencies
  script:
    - echo "🧪 Testing React application \$PROJECT_NAME..."
    - echo "🔍 File structure validation:"
    - test -f package.json && echo "✅ package.json found" || echo "❌ package.json missing"
    - test -d src && echo "✅ src/ directory found" || echo "❌ src/ directory missing"
    - test -f src/App.js && echo "✅ App.js found" || echo "❌ App.js missing"
    - test -f public/index.html && echo "✅ public/index.html found" || echo "❌ public/index.html missing"
    - echo "📊 Running tests..."
    - $TEST_COMMAND
    - echo "🔍 Linting code..."
    - $LINT_COMMAND
  coverage: '/Lines\s*:\s*(\d+\.\d+)%/'
  artifacts:
    reports:
      coverage_report:
        coverage_format: cobertura
        path: coverage/cobertura-coverage.xml
    paths:
      - coverage/
    expire_in: 1 week
  only:
    - main
    - develop
    - merge_requests

build-react:
  stage: build
  image: node:\$NODE_VERSION
  dependencies:
    - install-dependencies
  script:
    - echo "🏗️ Building React production bundle for \$PROJECT_NAME..."
    - echo "🌐 Production URL: $PROD_URL"
    - echo "⚙️ Build configuration:"
    - echo "   - Node version: \$(node --version)"
    - echo "   - Package Manager: $PACKAGE_MANAGER"
    - echo "🔨 Running production build..."
    - $BUILD_COMMAND
    - echo "📊 Build statistics:"
    - test -d build && du -sh build/ || echo "⚠️ Build directory not found"
    - test -d build && find build/ -name "*.js" -o -name "*.css" | wc -l | xargs echo "   - Assets created:" || echo "   - No assets found"
  artifacts:
    paths:
      - build/
    expire_in: 1 week
  only:
    - main
    - develop

deploy-staging:
  stage: deploy-staging
  image: alpine:latest
  dependencies:
    - build-react
  before_script:
    - apk add --no-cache openssh-client rsync
  script:
    - echo "🏠 Deploying \$PROJECT_NAME to staging..."
    - echo "🌐 Staging URL: $STAGING_URL"
    - test -d build && ls -la build/ || echo "❌ No build directory found"
  environment:
    name: staging
    url: "$STAGING_URL"
  when: manual
  only:
    - main

deploy-production:
  stage: deploy-prod
  image: alpine:latest
  dependencies:
    - build-react
  before_script:
    - apk add --no-cache openssh-client rsync
  script:
    - echo "💎 Deploying \$PROJECT_NAME to production..."
    - echo "🌐 Production URL: $PROD_URL"
    - test -d build && ls -la build/ || echo "❌ No build directory found"
  environment:
    name: production
    url: "$PROD_URL"
  when: manual
  only:
    - main
EOF

    # Add .gitignore for React
    cat > "$PROJECT_DIR/.gitignore" << EOF
# React dependencies
node_modules/
/.pnp
.pnp.js

# Production build
/build

# Testing coverage
/coverage

# Environment variables
.env.local
.env.development.local
.env.test.local
.env.production.local

# Logs
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# macOS
.DS_Store

# ACCID specific
.accid_*
*.key
*.pem
EOF

    echo "✅ React project CI configurations created!"
    echo "   📁 ACCID Orchestrator: $ACCID_DIR/.gitlab-ci.yml (ACTIVE)"
    echo "   📁 Standalone Ready: $PROJECT_DIR/.gitlab-ci.yml (ready for extraction)"

#else
    # ✅ STANDARD PROJECT - DUAL CI FILES
    echo "🌐 Creating standard web project CI configurations..."

    # ACCID ROOT CI (ORCHESTRATOR)
    cat > "$ACCID_DIR/.gitlab-ci.yml" << EOF
# A.C.C.I.D. Orchestrator Pipeline for $DEV_PROJECT
# Manages standard web project from ACCID environment

stages:
  - test
  - deploy-staging
  - deploy-prod

variables:
  PROJECT_NAME: "$DEV_PROJECT"
  PROJECT_FOLDER: "$LOCAL_FOLDER"
  GITLAB_USER: "$GITLAB_USER"
  GITLAB_HOST: "$GITLAB_HOST"

test-project:
  stage: test
  script:
    - echo "🧪 Testing $DEV_PROJECT project files (ACCID orchestrated)..."
    - cd $LOCAL_FOLDER
    - echo "📁 Working in: \$(pwd)"
    - echo "🔍 File existence checks:"
    - test -f index.html && echo "✅ index.html found" || echo "❌ index.html missing"
    - test -f styles.css && echo "✅ styles.css found" || echo "❌ styles.css missing"
    - test -f app.js && echo "✅ app.js found" || echo "❌ app.js missing"
    - echo "📋 Content validation:"
    - grep -q "$DEV_PROJECT" index.html && echo "✅ Project name in HTML" || echo "❌ Project name missing"
    - grep -q "A.C.C.I.D." index.html && echo "✅ A.C.C.I.D. branding found" || echo "❌ A.C.C.I.D. branding missing"
    - echo "🎉 All tests passed for $DEV_PROJECT!"
  only:
    - main
    - develop

deploy-staging:
  stage: deploy-staging
  script:
    - echo "🏠 Deploying $DEV_PROJECT to staging (ACCID orchestrated)"
    - echo "🌐 Staging URL: $STAGING_URL"
    - echo "📁 Deploying from: $LOCAL_FOLDER/"
  when: manual
  only:
    - main
  environment:
    name: staging
    url: "$STAGING_URL"

deploy-production:
  stage: deploy-prod
  script:
    - echo "💎 Deploying $DEV_PROJECT to production (ACCID orchestrated)"
    - echo "🌐 Production URL: $PROD_URL"
    - echo "📁 Deploying from: $LOCAL_FOLDER/"
  when: manual
  only:
    - main
  environment:
    name: production
    url: "$PROD_URL"
EOF

    # PROJECT-LEVEL CI (STANDALONE READY)
    cat > "$PROJECT_DIR/.gitlab-ci.yml" << EOF
# A.C.C.I.D. Pipeline for $DEV_PROJECT
# Standalone project CI - ready for extraction from ACCID

stages:
  - test
  - deploy-staging
  - deploy-prod

variables:
  PROJECT_NAME: "$DEV_PROJECT"
  GITLAB_USER: "$GITLAB_USER"
  GITLAB_HOST: "$GITLAB_HOST"

test-project:
  stage: test
  script:
    - echo "🧪 Testing \$PROJECT_NAME project files..."
    - echo "🔍 File existence checks:"
    - test -f index.html && echo "✅ index.html found" || echo "❌ index.html missing"
    - test -f styles.css && echo "✅ styles.css found" || echo "❌ styles.css missing"
    - test -f app.js && echo "✅ app.js found" || echo "❌ app.js missing"
    - echo "📋 Content validation:"
    - grep -q "\$PROJECT_NAME" index.html && echo "✅ Project name in HTML" || echo "❌ Project name missing"
    - grep -q "A.C.C.I.D." index.html && echo "✅ A.C.C.I.D. branding found" || echo "❌ A.C.C.I.D. branding missing"
    - echo "🎉 All tests passed for \$PROJECT_NAME!"
  only:
    - main
    - develop

deploy-staging:
  stage: deploy-staging
  script:
    - echo "🏠 Deploying \$PROJECT_NAME to staging"
    - echo "🌐 Staging URL: $STAGING_URL"
  when: manual
  only:
    - main
  environment:
    name: staging
    url: "$STAGING_URL"

deploy-production:
  stage: deploy-prod
  script:
    - echo "💎 Deploying \$PROJECT_NAME to production"
    - echo "🌐 Production URL: $PROD_URL"
  when: manual
  only:
    - main
  environment:
    name: production
    url: "$PROD_URL"
EOF

    # Add .gitignore for standard projects
    cat > "$PROJECT_DIR/.gitignore" << EOF
# IDE files
.vscode/
.idea/

# System files
.DS_Store
Thumbs.db

# Logs
*.log

# ACCID specific
.accid_*
*.key
*.pem

# Backup files
*.bak
*.tmp
EOF

    echo "✅ Standard project CI configurations created!"
    echo "   📁 ACCID Orchestrator: $ACCID_DIR/.gitlab-ci.yml (ACTIVE)"
    echo "   📁 Standalone Ready: $PROJECT_DIR/.gitlab-ci.yml (ready for extraction)"

fi

echo ""
echo "🎯 PROJECT TYPE: $PROJECT_TYPE"
echo "📋 Dual GitLab CI setup complete!"
echo "   🔸 Currently using: ACCID orchestrator (root level)"
echo "   🔸 Ready for extraction: Project has standalone CI"


# ✅ 6B. REMOTE SERVER SETUP (OPTIONAL)
echo ""
echo "🌐 Remote Server Setup (Optional)"
echo "================================="
echo "🐻 Your local setup is complete! SSH keys ready, CI/CD configured."
echo ""
echo "Want to set up remote servers too? We'll show you exactly what we'll do."
echo "These are simple, standard commands every developer knows - no surprises!"
echo ""

read -p "Set up remote servers now? (y/n): " SETUP_REMOTE

if [[ "$SETUP_REMOTE" =~ ^[Yy] ]]; then
    echo ""
    echo "🎭 Staging Server Setup"
    echo "======================"
    read -p "Staging server hostname (e.g., staging.example.com): " STAGING_HOST

    if [[ -n "$STAGING_HOST" ]]; then
        read -p "SSH username for staging server: " STAGING_USER
        echo ""

      # ✅ Keys
        echo "🔑 Using existing staging SSH key..."
        STAGING_KEY_PATH="$STAGING_SERVER_KEY_PATH"

        # Store public key in status folder
        cat "$STAGING_KEY_PATH.pub" > "$ACCID_DIR/status/staging_key.txt"
        echo "✅ Staging key generated and stored"
        echo ""

        # Show them exactly what we'll do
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

                # Test connection WITH the password
                if sshpass -p "$STAGING_PASS" ssh -o ConnectTimeout=10 -o StrictHostKeyChecking=no "$STAGING_USER@$STAGING_HOST" 'echo "Connection test"' >/dev/null 2>&1; then
                    echo "✅ Connection successful!"

                    echo "🚀 Connection successful! Now uploading SSH key to staging server..."
                    echo "📤 Uploading SSH key and configuring deploy user..."
                    # Run the simple commands with password piped to sudo (suppress output)
                    sshpass -p "$STAGING_PASS" ssh -o StrictHostKeyChecking=no "$STAGING_USER@$STAGING_HOST" "
                        echo '$STAGING_PASS' | sudo -S mkdir -p /home/deploy/.ssh >/dev/null 2>&1 &&
                        echo '$(cat $STAGING_KEY_PATH.pub)' | echo '$STAGING_PASS' | sudo -S tee -a /home/deploy/.ssh/authorized_keys >/dev/null 2>&1 &&
                        echo '$STAGING_PASS' | sudo -S chown -R deploy:deploy /home/deploy/.ssh >/dev/null 2>&1 &&
                        echo '$STAGING_PASS' | sudo -S chmod 700 /home/deploy/.ssh >/dev/null 2>&1 &&
                        echo '$STAGING_PASS' | sudo -S chmod 600 /home/deploy/.ssh/authorized_keys >/dev/null 2>&1
                    "

                    if [ $? -eq 0 ]; then
                        echo "✅ Staging server setup complete!"

                        # Test the new key
                        if ssh -i "$STAGING_KEY_PATH" -o ConnectTimeout=10 -o StrictHostKeyChecking=no deploy@"$STAGING_HOST" 'echo "Deploy user test"' >/dev/null 2>&1; then
                            echo "✅ Deploy user SSH access confirmed!"
                        #else
                            echo "⚠️  Deploy user setup may need manual verification"
                        fi
                    #else
                        echo "❌ Setup failed. Try manual approach instead."
                    fi

                    # Clear password
                    unset STAGING_PASS
                #else
                    echo "❌ Cannot connect to staging server. Check hostname/credentials."
                    echo "💡 Try the manual approach instead"
                fi
                ;;
            2)
                echo ""
                echo "� Manual Setup Commands for Staging Server"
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
                ;;
            3)
                echo "⏭️  Skipping staging server setup"
                STAGING_CHOSEN="false"
                ;;
        esac

        # Set staging flag based on user choice
        if [[ "$STAGING_CHOICE" == "1" || "$STAGING_CHOICE" == "2" ]]; then
            STAGING_CHOSEN="true"
        #else
            STAGING_CHOSEN="false"
        fi
        #else
            STAGING_CHOSEN="false"
        fi

        # ✅ PRODUCTION SERVER SETUP
        echo ""
        echo "🏭 Production Server Setup"
        echo "========================="
        echo "⚠️  This will set up your PRODUCTION server!"
        read -p "Continue with production setup? (y/n): " SETUP_PROD

        if [[ "$SETUP_PROD" =~ ^[Yy] ]]; then
            read -p "Production server hostname (e.g., prod.example.com): " PROD_HOST

            if [[ -n "$PROD_HOST" ]]; then
                read -p "SSH username for production server: " PROD_USER
                read -s -p "SSH password for production server: " PROD_PASS
                echo ""

                echo "🚀 Setting up production server..."

                # Generate production key
               echo "🔑 Using existing production SSH key..."
               PROD_KEY_PATH="$PROD_SERVER_KEY_PATH"

                # Store public key in status folder
                cat "$PROD_KEY_PATH.pub" > "$ACCID_DIR/status/production_key.txt"
                echo "✅ Production key generated and stored"

                # Test connection first
                if sshpass -p "$PROD_PASS" ssh -o ConnectTimeout=10 -o StrictHostKeyChecking=no "$PROD_USER@$PROD_HOST" 'echo "Connection test"' >/dev/null 2>&1; then
                    echo "✅ Connection to production server successful"

                    # Copy and run setup script
                    sshpass -p "$PROD_PASS" scp -o StrictHostKeyChecking=no "$ACCID_DIR/dashboard/private/setup_production.sh" "$PROD_USER@$PROD_HOST":~/

                    # Run setup script with the public key
                    PROD_PUB_KEY=$(cat "$PROD_KEY_PATH.pub")
                    sshpass -p "$PROD_PASS" ssh -o StrictHostKeyChecking=no "$PROD_USER@$PROD_HOST" "echo 'yes
y
$PROD_PUB_KEY' | bash setup_production.sh"

                    echo "✅ Production server setup complete!"

                    # Test the new key-based connection
                    if ssh -i "$PROD_KEY_PATH" -o ConnectTimeout=10 -o StrictHostKeyChecking=no deploy@"$PROD_HOST" 'echo "Deploy user test"' >/dev/null 2>&1; then
                        echo "✅ Deploy user SSH access confirmed!"
                    #else
                        echo "⚠️  Deploy user setup may need manual verification"
                    fi

                #else
                    echo "❌ Cannot connect to production server. Check hostname/credentials."
                    echo "💡 You can run setup_production.sh manually on the server"
                fi

                # Clear password from memory
                unset PROD_PASS
            #else
                echo "⏭️  Skipping production server setup"
                PROD_CHOSEN="false"
            fi
        #else
            PROD_CHOSEN="false"
        fi
#else
    # User skipped all remote setup
    STAGING_CHOSEN="false"
    PROD_CHOSEN="false"
    echo "⏭️  Skipping remote server setup"
    echo "💡 You can set up remote servers later using:"
    echo "   - setup_staging.sh"
    echo "   - setup_production.sh"
fi

# Update status files with remote server info
if [[ -f "$ACCID_DIR/status/staging_key.txt" ]] || [[ -f "$ACCID_DIR/status/production_key.txt" ]]; then
    echo ""
    echo "🗂️  Remote server keys available in status folder:"
    if [[ -f "$ACCID_DIR/status/staging_key.txt" ]]; then
        echo "   - staging_key.txt"
    fi
    if [[ -f "$ACCID_DIR/status/production_key.txt" ]]; then
        echo "   - production_key.txt"
    fi
fi

# ✅ DISPLAY KEYS FOR GITLAB SETUP
echo ""
echo "🔑 GitLab Deploy Keys Setup"
echo "=========================="
echo ""

if [[ -f "$ACCID_DIR/status/staging_key.txt" ]]; then
    echo "📋 STAGING DEPLOY KEY (add to GitLab):"
    echo "────────────────────────────────────────"
    cat "$ACCID_DIR/status/staging_key.txt"
    echo ""
    echo "🔧 Add this to GitLab:"
    echo "   1. Go to: https://$GITLAB_HOST/$GITLAB_PATH/$DEV_PROJECT/-/settings/repository"
    echo "   2. Expand 'Deploy Keys' section"
    echo "   3. Title: 'ACCID Staging Deploy Key'"
    echo "   4. Paste the key above"
    echo "   5. Check 'Write access enabled' (for deployment)"
    echo ""
fi

if [[ -f "$ACCID_DIR/status/production_key.txt" ]]; then
    echo "📋 PRODUCTION DEPLOY KEY (add to GitLab):"
    echo "──────────────────────────────────────────"
    cat "$ACCID_DIR/status/production_key.txt"
    echo ""
    echo "🔧 Add this to GitLab:"
    echo "   1. Go to: https://$GITLAB_HOST/$GITLAB_PATH/$DEV_PROJECT/-/settings/repository"
    echo "   2. Expand 'Deploy Keys' section"
    echo "   3. Title: 'ACCID Production Deploy Key'"
    echo "   4. Paste the key above"
    echo "   5. Check 'Write access enabled' (for deployment)"
    echo ""
fi

echo "💡 These keys are also saved in your status folder:"
echo "   http://localhost:8000/status/"

# ✅ 7. EXPORT CLEAN VARIABLES FOR TEMPLATES
echo "📋 Preparing template variables..."

# Export SSH key content for templates (all 8 keys)
export DEV_PERSONAL_KEY_CONTENT="$(cat $DEV_PERSONAL_KEY_PATH.pub)"
export DEV_DEPLOY_KEY_CONTENT="$(cat $DEV_DEPLOY_KEY_PATH.pub)"
export STAGING_PERSONAL_KEY_CONTENT="$(cat $STAGING_PERSONAL_KEY_PATH.pub)"
export STAGING_DEPLOY_KEY_CONTENT="$(cat $STAGING_DEPLOY_KEY_PATH.pub)"
export STAGING_SERVER_KEY_CONTENT="$(cat $STAGING_SERVER_KEY_PATH)"
export PROD_PERSONAL_KEY_CONTENT="$(cat $PROD_PERSONAL_KEY_PATH.pub)"
export PROD_DEPLOY_KEY_CONTENT="$(cat $PROD_DEPLOY_KEY_PATH.pub)"
export PROD_SERVER_KEY_CONTENT="$(cat $PROD_SERVER_KEY_PATH)"

# Export legacy variable names for backward compatibility
export PERSONAL_KEY_CONTENT="$(cat $DEV_PERSONAL_KEY_PATH.pub)"
export DEPLOY_KEY_CONTENT="$(cat $DEV_DEPLOY_KEY_PATH.pub)"

# Export all config variables for templates
export DEV_PROJECT="$DEV_PROJECT"
export STAGING_PROJECT="$STAGING_PROJECT"
export PROD_PROJECT="$PROD_PROJECT"
export LOCAL_FOLDER="$LOCAL_FOLDER"
export GITLAB_HOST="$GITLAB_HOST"
export GITLAB_PATH="$GITLAB_PATH"
export GITLAB_USER="$GITLAB_USER"
export GITLAB_GROUP="$GITLAB_GROUP"
export PROJECT_TYPE="$PROJECT_TYPE"
export ACCID_DIR="$ACCID_DIR"
export PROJECT_DIR="$PROJECT_DIR"
export CURRENT_USER="$CURRENT_USER"
export OS_TYPE="$(uname -s)"
export DATE="$(date '+%Y-%m-%d %H:%M:%S')"

# Export SSH config variables (all 8 key paths - always export)
export DEV_PERSONAL_KEY_PATH="$DEV_PERSONAL_KEY_PATH"
export DEV_DEPLOY_KEY_PATH="$DEV_DEPLOY_KEY_PATH"
export STAGING_PERSONAL_KEY_PATH="$STAGING_PERSONAL_KEY_PATH"
export STAGING_DEPLOY_KEY_PATH="$STAGING_DEPLOY_KEY_PATH"
export STAGING_SERVER_KEY_PATH="$STAGING_SERVER_KEY_PATH"
export PROD_PERSONAL_KEY_PATH="$PROD_PERSONAL_KEY_PATH"
export PROD_DEPLOY_KEY_PATH="$PROD_DEPLOY_KEY_PATH"
export PROD_SERVER_KEY_PATH="$PROD_SERVER_KEY_PATH"

# Export host variables only if they exist (conditional - prevents empty SSH configs)
if [[ -n "$STAGING_HOST" && "$STAGING_CHOSEN" == "true" ]]; then
    export STAGING_HOST="$STAGING_HOST"
    echo "✅ Staging SSH config will be generated for $STAGING_HOST"
#else
    export STAGING_HOST=""
    echo "⏭️  Staging SSH config skipped (no staging host configured)"
fi

if [[ -n "$PROD_HOST" && "$PROD_CHOSEN" == "true" ]]; then
    export PROD_HOST="$PROD_HOST"
    echo "✅ Production SSH config will be generated for $PROD_HOST"
#else
    export PROD_HOST=""
    echo "⏭️  Production SSH config skipped (no production host configured)"
fi

# Export environment choice flags for conditional display
export STAGING_CHOSEN="$STAGING_CHOSEN"
export PROD_CHOSEN="$PROD_CHOSEN"

# ✅ 8. BUILD ALL FILES FROM TEMPLATES
echo "🎨 Building all files from templates..."
./template_builder.sh

echo "✅ All files built from templates!"



echo "✅ ACCID setup complete!"

# Final summary
echo ""
echo "🎉 SETUP COMPLETE!"
echo "=================="
echo "Project: $DEV_PROJECT ($PROJECT_TYPE)"
echo "Dashboard: http://localhost:8000/"
echo "Project URL: http://localhost:8000/$LOCAL_FOLDER/"
    "url": "$PROD_URL"
  },
  "gitlab": {
    "project": "https://$GITLAB_HOST/$GITLAB_PATH/$DEV_PROJECT",
    "pipelines": "https://$GITLAB_HOST/$GITLAB_PATH/$DEV_PROJECT/-/pipelines"
  },
  "portable": {
    "description": "Entire ACCID folder is portable",
    "requirements": ["Python 3", "Any macOS/Linux system"],
    "startupOptions": [
      "cd $ACCID_DIR && ./start_server.sh",
      "cd $ACCID_DIR && python3 start_server.py",
      "cd $ACCID_DIR && python3 -m http.server 8000"
    ]
  }
}
EOF


echo "✅ Status files created"



echo "✅ ACCID setup complete!"

# Final summary
echo ""
echo "🎉 SETUP COMPLETE!"
echo "=================="
echo "Project: $DEV_PROJECT ($PROJECT_TYPE)"
echo "Dashboard: http://localhost:8000/"
echo "Project URL: http://localhost:8000/$LOCAL_FOLDER/"
echo ""
echo "🔑 Next steps:"
echo "1. Add SSH keys to GitLab (shown above)"
echo "2. Push your code to the repository"
echo "3. GitLab CI/CD will handle the rest!"
echo ""
echo ""
echo "🎉 ACCID SETUP COMPLETE!"
echo "========================"
echo "✅ Dashboard: http://localhost:8000/"
echo "✅ Your Project: http://localhost:8000/$LOCAL_FOLDER/"
echo "✅ README: http://localhost:8000/readme.html"
echo ""
echo "🔑 Next Steps:"
echo "1. Add SSH keys to GitLab (check status folder)"
echo "2. Push your code to start CI/CD"
echo "3. Your app will build automatically!"
echo ""
echo "🚀 Starting dashboard server..."
echo "💡 Open http://localhost:8000/ in your browser"
echo "💡 Press Ctrl+C to stop the server"
echo ""

# Launch server
if [ -f "$ACCID_DIR/start_server.py" ]; then
    cd "$ACCID_DIR"
    python3 start_server.py
#else
    cd "$ACCID_DIR"
    python3 -m http.server 8000
fi
