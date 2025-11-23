#!/bin/bash

# 🎨 A.C.C.I.D. Template Engine
# ============================
# Builds complete site from templates with variable substitution

#!/bin/bash
cd "$(dirname "$0")"  # set to directoy wher scirpt is located
set -e

echo "🚀 A.C.C.I.D. Template Engine Starting..."

# DEBUG: Path information
echo "DEBUG: Current directory: $(pwd)"
echo "DEBUG: Script location: $(dirname "$0")"
echo "DEBUG: Looking for templates in: $(pwd)/templates/"
ls -la ./templates/ || echo "❌ Templates directory not found!"
echo "DEBUG: ===================="

# Configuration
CONFIG_FILE="$HOME/.accid_config.json"
ACCID_DIR="$(pwd)"

# Check if config exists
if [ ! -f "$CONFIG_FILE" ]; then
    echo "❌ Config file not found: $CONFIG_FILE"
    echo "Run accid_taker.html first to create configuration!"
    exit 1
fi

# Parse configuration
echo "📖 Reading configuration..."
GITLAB_USER=$(grep '"GITLAB_USER"' "$CONFIG_FILE" | cut -d'"' -f4)
GITLAB_GROUP=$(grep '"gitlabGroup"' "$CONFIG_FILE" | cut -d'"' -f4)
GITLAB_HOST=$(grep '"gitlabHost"' "$CONFIG_FILE" | cut -d'"' -f4)
DEV_PROJECT=$(grep '"devProject"' "$CONFIG_FILE" | cut -d'"' -f4)
DEV_PROJECT="$DEV_PROJECT"  # Use project name as folder name
DEV_TUNNEL=$(grep '"devTunnel"' "$CONFIG_FILE" | cut -d'"' -f4)
STAGING_URL=$(grep '"stagingUrl"' "$CONFIG_FILE" | cut -d'"' -f4)
PROD_URL=$(grep '"prodUrl"' "$CONFIG_FILE" | cut -d'"' -f4)

# React/Node variables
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
else
    GITLAB_PATH="$GITLAB_USER"
fi

# System info
PROJECT_DIR="$ACCID_DIR/$DEV_PROJECT"
CURRENT_USER=$(whoami)
OS_TYPE=$(uname -s)
DATE=$(date '+%Y-%m-%d %H:%M:%S')

echo "✅ Configuration loaded:"
echo "   🎯 Project: $DEV_PROJECT"
echo "   🦊 GitLab: $GITLAB_HOST/$GITLAB_PATH"
echo "   📁 Local Folder: $DEV_PROJECT"

# Check if templates exist
if [ ! -d "./templates" ]; then
    echo "❌ Templates directory not found!"
    echo "Create ./templates/ directory with template files first."
    exit 1
fi

echo "📁 Creating directory structure..."

# Create main directories only if they don't exist
mkdir -p "$PROJECT_DIR"
mkdir -p "./status"
mkdir -p "./dashboard/private"

# Create documentation directory only if it doesn't exist
if [ ! -d "./dashboard/documentation" ]; then
    mkdir -p "./dashboard/documentation"
    echo "✅ Created documentation directory"
else
    echo "⏭️  Preserving existing documentation directory"
fi

# Create backup directory only if it doesn't exist
if [ ! -d "./dashboard/backups" ]; then
    mkdir -p "./dashboard/backups"
    echo "✅ Created backups directory"
else
    echo "⏭️  Preserving existing backups directory"
fi

echo "✅ Directory structure ready"

# Enhanced build function with variable substitution
build_from_template() {
    local template_file="$1"
    local output_file="$2"
    local force_rebuild="$3"

    if [ ! -f "./templates/$template_file" ]; then
        echo "⚠️  Template not found: templates/$template_file"
        return 1
    fi

    # Check if file exists and we're not forcing rebuild
    if [ -f "$output_file" ] && [ "$force_rebuild" != "force" ]; then
        echo "⏭️  Skipping existing file: $output_file"
        return 0
    fi

    echo "🔨 Building: $output_file"

    # Ensure output directory exists
    mkdir -p "$(dirname "$output_file")"

    # Copy template
    cp "./templates/$template_file" "$output_file"

    # Substitute all variables using a more robust approach
    # Basic project variables
    sed -i.bak "s|${DEV_PROJECT}|$DEV_PROJECT|g" "$output_file"
    sed -i.bak "s|${STAGING_PROJECT}|$STAGING_PROJECT|g" "$output_file"
    sed -i.bak "s|${PROD_PROJECT}|$PROD_PROJECT|g" "$output_file"
    sed -i.bak "s|${DEV_PROJECT}|$DEV_PROJECT|g" "$output_file"

    # GitLab variables
    sed -i.bak "s|${GITLAB_HOST}|$GITLAB_HOST|g" "$output_file"
    sed -i.bak "s|${GITLAB_PATH}|$GITLAB_PATH|g" "$output_file"
    sed -i.bak "s|${GITLAB_USER}|$GITLAB_USER|g" "$output_file"

    # React/Node variables
    sed -i.bak "s|${NODE_VERSION}|$NODE_VERSION|g" "$output_file"
    sed -i.bak "s|${PACKAGE_MANAGER}|$PACKAGE_MANAGER|g" "$output_file"
    sed -i.bak "s|${PROJECT_TYPE}|$PROJECT_TYPE|g" "$output_file"
    sed -i.bak "s|${GITLAB_GROUP}|$GITLAB_GROUP|g" "$output_file"

    # Path variables
    sed -i.bak "s|${PROJECT_DIR}|$PROJECT_DIR|g" "$output_file"
    sed -i.bak "s|${ACCID_DIR}|$ACCID_DIR|g" "$output_file"

    # System variables
    sed -i.bak "s|${CURRENT_USER}|$CURRENT_USER|g" "$output_file"
    sed -i.bak "s|${OS_TYPE}|$OS_TYPE|g" "$output_file"
    sed -i.bak "s|${DATE}|$DATE|g" "$output_file"

    # SSH config variables (all 8 key paths)
    sed -i.bak "s|${PERSONAL_KEY_PATH}|$PERSONAL_KEY_PATH|g" "$output_file"
    sed -i.bak "s|${DEV_PERSONAL_KEY_PATH}|$DEV_PERSONAL_KEY_PATH|g" "$output_file"
    sed -i.bak "s|${DEV_DEPLOY_KEY_PATH}|$DEV_DEPLOY_KEY_PATH|g" "$output_file"
    sed -i.bak "s|${STAGING_PERSONAL_KEY_PATH}|$STAGING_PERSONAL_KEY_PATH|g" "$output_file"
    sed -i.bak "s|${STAGING_DEPLOY_KEY_PATH}|$STAGING_DEPLOY_KEY_PATH|g" "$output_file"
    sed -i.bak "s|${STAGING_SERVER_KEY_PATH}|$STAGING_SERVER_KEY_PATH|g" "$output_file"
    sed -i.bak "s|${PROD_PERSONAL_KEY_PATH}|$PROD_PERSONAL_KEY_PATH|g" "$output_file"
    sed -i.bak "s|${PROD_DEPLOY_KEY_PATH}|$PROD_DEPLOY_KEY_PATH|g" "$output_file"
    sed -i.bak "s|${PROD_SERVER_KEY_PATH}|$PROD_SERVER_KEY_PATH|g" "$output_file"
    sed -i.bak "s|${STAGING_HOST}|$STAGING_HOST|g" "$output_file"
    sed -i.bak "s|${PROD_HOST}|$PROD_HOST|g" "$output_file"

    # Environment choice flags
    sed -i.bak "s|${STAGING_CHOSEN}|$STAGING_CHOSEN|g" "$output_file"
    sed -i.bak "s|${PROD_CHOSEN}|$PROD_CHOSEN|g" "$output_file"

    # URL variables
    sed -i.bak "s|${DEV_TUNNEL}|$DEV_TUNNEL|g" "$output_file"
    sed -i.bak "s|${STAGING_URL}|$STAGING_URL|g" "$output_file"
    sed -i.bak "s|${PROD_URL}|$PROD_URL|g" "$output_file"

    # SSH Key content variables (read from status files)
    if [[ -f "$ACCID_DIR/status/personal_key.txt" ]]; then
        PERSONAL_KEY_CONTENT=$(cat "$ACCID_DIR/status/personal_key.txt")
        sed -i.bak "s|${PERSONAL_KEY_CONTENT}|$PERSONAL_KEY_CONTENT|g" "$output_file"
    fi
    if [[ -f "$ACCID_DIR/status/dev_personal_key.txt" ]]; then
        DEV_PERSONAL_KEY_CONTENT=$(cat "$ACCID_DIR/status/dev_personal_key.txt")
        sed -i.bak "s|${DEV_PERSONAL_KEY_CONTENT}|$DEV_PERSONAL_KEY_CONTENT|g" "$output_file"
    fi
    if [[ -f "$ACCID_DIR/status/dev_deploy_key.txt" ]]; then
        DEV_DEPLOY_KEY_CONTENT=$(cat "$ACCID_DIR/status/dev_deploy_key.txt")
        sed -i.bak "s|${DEV_DEPLOY_KEY_CONTENT}|$DEV_DEPLOY_KEY_CONTENT|g" "$output_file"
    fi
    if [[ -f "$ACCID_DIR/status/staging_personal_key.txt" ]]; then
        STAGING_PERSONAL_KEY_CONTENT=$(cat "$ACCID_DIR/status/staging_personal_key.txt")
        sed -i.bak "s|${STAGING_PERSONAL_KEY_CONTENT}|$STAGING_PERSONAL_KEY_CONTENT|g" "$output_file"
    fi
    if [[ -f "$ACCID_DIR/status/staging_deploy_key.txt" ]]; then
        STAGING_DEPLOY_KEY_CONTENT=$(cat "$ACCID_DIR/status/staging_deploy_key.txt")
        sed -i.bak "s|${STAGING_DEPLOY_KEY_CONTENT}|$STAGING_DEPLOY_KEY_CONTENT|g" "$output_file"
    fi
    if [[ -f "$ACCID_DIR/status/staging_server_key.txt" ]]; then
        STAGING_SERVER_KEY_CONTENT=$(cat "$ACCID_DIR/status/staging_server_key.txt")
        sed -i.bak "s|${STAGING_SERVER_KEY_CONTENT}|$STAGING_SERVER_KEY_CONTENT|g" "$output_file"
    fi
    if [[ -f "$ACCID_DIR/status/prod_personal_key.txt" ]]; then
        PROD_PERSONAL_KEY_CONTENT=$(cat "$ACCID_DIR/status/prod_personal_key.txt")
        sed -i.bak "s|${PROD_PERSONAL_KEY_CONTENT}|$PROD_PERSONAL_KEY_CONTENT|g" "$output_file"
    fi
    if [[ -f "$ACCID_DIR/status/prod_deploy_key.txt" ]]; then
        PROD_DEPLOY_KEY_CONTENT=$(cat "$ACCID_DIR/status/prod_deploy_key.txt")
        sed -i.bak "s|${PROD_DEPLOY_KEY_CONTENT}|$PROD_DEPLOY_KEY_CONTENT|g" "$output_file"
    fi
    if [[ -f "$ACCID_DIR/status/prod_server_key.txt" ]]; then
        PROD_SERVER_KEY_CONTENT=$(cat "$ACCID_DIR/status/prod_server_key.txt")
        sed -i.bak "s|${PROD_SERVER_KEY_CONTENT}|$PROD_SERVER_KEY_CONTENT|g" "$output_file"
    fi



    # Backwards compatibility with old placeholder format
    sed -i.bak "s|DEV_PROJECT_PLACEHOLDER|$DEV_PROJECT|g" "$output_file"
    sed -i.bak "s|DEV_PROJECT_PLACEHOLDER|$DEV_PROJECT|g" "$output_file"
    sed -i.bak "s|GITLAB_HOST_PLACEHOLDER|$GITLAB_HOST|g" "$output_file"
    sed -i.bak "s|GITLAB_PATH_PLACEHOLDER|$GITLAB_PATH|g" "$output_file"
    sed -i.bak "s|PROJECT_DIR_PLACEHOLDER|$PROJECT_DIR|g" "$output_file"
    sed -i.bak "s|ACCID_DIR_PLACEHOLDER|$ACCID_DIR|g" "$output_file"
    sed -i.bak "s|CURRENT_USER_PLACEHOLDER|$CURRENT_USER|g" "$output_file"
    sed -i.bak "s|OS_TYPE_PLACEHOLDER|$OS_TYPE|g" "$output_file"
    sed -i.bak "s|DATE_PLACEHOLDER|$DATE|g" "$output_file"
    sed -i.bak "s|DEV_TUNNEL_PLACEHOLDER|$DEV_TUNNEL|g" "$output_file"
    sed -i.bak "s|STAGING_URL_PLACEHOLDER|$STAGING_URL|g" "$output_file"
    sed -i.bak "s|PROD_URL_PLACEHOLDER|$PROD_URL|g" "$output_file"

    # Handle conditional blocks for staging
    if [[ "$STAGING_CHOSEN" == "true" ]]; then
        # Keep staging sections - remove conditional markers
        sed -i.bak 's|${#STAGING_CHOSEN}||g' "$output_file"
        sed -i.bak 's|${/STAGING_CHOSEN}||g' "$output_file"
    else
        # Remove entire staging sections
        sed -i.bak '/${#STAGING_CHOSEN}/,/${\/STAGING_CHOSEN}/d' "$output_file"
    fi

    # Handle conditional blocks for production
    if [[ "$PROD_CHOSEN" == "true" ]]; then
        # Keep production sections - remove conditional markers
        sed -i.bak 's|${#PROD_CHOSEN}||g' "$output_file"
        sed -i.bak 's|${/PROD_CHOSEN}||g' "$output_file"
    else
        # Remove entire production sections
        sed -i.bak '/${#PROD_CHOSEN}/,/${\/PROD_CHOSEN}/d' "$output_file"
    fi

    # Remove backup file
    rm -f "$output_file.bak"

    echo "✅ Built: $output_file"
}

# Build site files
echo "🏗️  Building site from templates..."

# Core files (always rebuild these)
echo "📄 Building core site files..."
build_from_template "/index.html.template" "./index.html" "force"
build_from_template "/index.css.template" "./style.css" "force"



# Security files (always rebuild for updates)
echo "🔒 Building security files..."
build_from_template "index_htaccess.template" "./.htaccess" "force"
build_from_template "project/project.htaccess.template" "$PROJECT_DIR/.htaccess" "force"

# Project files
echo "🎯 Building project files..."
build_from_template "project/project.html.template" "$PROJECT_DIR/index.html" "force"
build_from_template "project/styles.css.template" "$PROJECT_DIR/styles.css" "force"
build_from_template "project/app.js.template" "$PROJECT_DIR/app.js" "force"



# ✅  CI FILES
echo "🔧 Building CI files..."
# You'll need to detect PROJECT_TYPE first - add this to config parsing section:
PROJECT_TYPE=$(grep '"projectType"' "$CONFIG_FILE" | cut -d'"' -f4)

if [ "$PROJECT_TYPE" = "react" ]; then
    echo "📋 Building React CI files..."
    build_from_template "ci/accid-orchestrator-react.yml.template" "./.gitlab-ci.yml" "force"
    build_from_template "ci/standalone-project-react.yml.template" "$PROJECT_DIR/.gitlab-ci.yml" "force"
else
    echo "📋 Building web CI files..."
    build_from_template "ci/accid-orchestrator-web.yml.template" "./.gitlab-ci.yml" "force"
    build_from_template "ci/standalone-project-web.yml.template" "$PROJECT_DIR/.gitlab-ci.yml" "force"
fi

# Status files - just build them!
echo "📊 Building status files..."
build_from_template "status/setup_status.json.template" "status/setup_status.json"
build_from_template "status/environment_info.json.template" "status/environment_info.json"
build_from_template "status/personal_key.txt.template" "status/personal_key.txt"
build_from_template "status/dev_personal_key.txt.template" "status/dev_personal_key.txt"
build_from_template "status/dev_deploy_key.txt.template" "status/dev_deploy_key.txt"
build_from_template "status/staging_personal_key.txt.template" "status/staging_personal_key.txt"
build_from_template "status/staging_deploy_key.txt.template" "status/staging_deploy_key.txt"
build_from_template "status/staging_server_key.txt.template" "status/staging_server_key.txt"
build_from_template "status/prod_personal_key.txt.template" "status/prod_personal_key.txt"
build_from_template "status/prod_deploy_key.txt.template" "status/prod_deploy_key.txt"
build_from_template "status/prod_server_key.txt.template" "status/prod_server_key.txt"
build_from_template "status/status_index.html.template" "status/index.html"

# ✅ BUILD SSH CONFIG FILES
echo "🔑 Building SSH config files..."

# Always build GitLab SSH config
build_from_template "ssh_config_gitlab.template" "dashboard/private/ssh_config_gitlab"

# Build staging SSH config only if user chose staging
if [[ "$STAGING_CHOSEN" == "true" ]]; then
    echo "🔧 Building staging SSH config..."
    build_from_template "ssh_config_staging.template" "dashboard/private/ssh_config_staging"
else
    echo "⏭️  Skipping staging SSH config (not chosen)"
fi

# Build production SSH config only if user chose production
if [[ "$PROD_CHOSEN" == "true" ]]; then
    echo "🔧 Building production SSH config..."
    build_from_template "ssh_config_production.template" "dashboard/private/ssh_config_production"
else
    echo "⏭️  Skipping production SSH config (not chosen)"
fi

# ✅ APPEND SSH CONFIGS TO USER'S SSH CONFIG
echo "🔧 Appending SSH configs to ~/.ssh/config..."

SSH_CONFIG="$HOME/.ssh/config"

# Append GitLab config
if [[ -f "dashboard/private/ssh_config_gitlab" ]]; then
    echo "" >> "$SSH_CONFIG"
    cat "dashboard/private/ssh_config_gitlab" >> "$SSH_CONFIG"
fi

# Append staging config if it exists
if [[ -f "dashboard/private/ssh_config_staging" ]]; then
    echo "" >> "$SSH_CONFIG"
    cat "dashboard/private/ssh_config_staging" >> "$SSH_CONFIG"
fi

# Append production config if it exists
if [[ -f "dashboard/private/ssh_config_production" ]]; then
    echo "" >> "$SSH_CONFIG"
    cat "dashboard/private/ssh_config_production" >> "$SSH_CONFIG"
fi

chmod 600 "$SSH_CONFIG"
echo "✅ SSH config updated with template-generated entries"

# Documentation - just build them!
echo "📚 Building documentation..."
build_from_template "dashboard/documentation/readme.html.template" "./README.html"
build_from_template "dashboard/documentation/readme.md.template" "./PORTABLE_README.md"







# Optional files (only if templates exist)
echo "🎨 Building optional files..."
if [ -f "./templates/fractal-test.html.template" ]; then
    mkdir -p "./fractal-deployment"
    build_from_template "fractal-test.html.template" "./fractal-deployment/index.html"
fi

#if [ -f "./templates/gitlab-ci.yml.template" ]; then
#    build_from_template "gitlab-ci.yml.template" "./.gitlab-ci.yml"
#fi

echo ""
echo "🎉 Template engine build complete!"
echo ""
echo "📂 Files created/updated:"
echo "   ✅ Dashboard: ./index.html"
echo "   ✅ Project: $PROJECT_DIR/"
echo "   ✅ Security: .htaccess files"
echo "   ✅ Status: ./status/"
echo "   ✅ Documentation: README files"
echo ""
echo "📁 Preserved directories:"
echo "   🛡️  dashboard/documentation/ (existing content kept)"
echo "   🛡️  dashboard/backups/ (existing content kept)"
echo "   🛡️  dashboard/private/ (existing content kept)"
echo ""
echo "🚀 Ready to start server:"
echo "   python3 start_server.py"
echo ""
echo "🔧 To force rebuild everything:"
echo "   rm ./index.html && ./template_builder.sh"
echo ""
# launch Dashboard
echo "✅ Dashboard created! Auto-launching server..."
echo "🚀 Using enhanced server from dashboard/private folder..."

if [ -f "$ACCID_DIR/dashboard/private/start_server.py" ]; then
    cd "$ACCID_DIR"
    python3 dashboard/private/start_server.py
else
    echo "❌ Enhanced server not found in private folder"
fi
