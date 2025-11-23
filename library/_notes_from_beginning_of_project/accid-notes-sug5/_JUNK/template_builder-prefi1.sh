#!/bin/bash
# ============================================================================
# ACCID TEMPLATE BUILDER - The Heavy Lifter
# Creates master config + builds all templates
# Called by setup_accid_script.sh after foundation is ready
# ============================================================================

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}🏗️ ACCID Template Builder${NC}"
echo "=========================="

# ============================================================================
# SECTION 1: VALIDATE ENVIRONMENT
# ============================================================================

echo -e "${YELLOW}🔍 Validating environment...${NC}"

# Check required variables from setup script
required_vars=(
    "ACCID_DIR" "CONFIG_FILE" "SSH_DIR" "PROJECT_DIR" "PRIVATE_DIR"
    "GITLAB_USER" "DEV_PROJECT" "DEV_PROJECT" "PROJECT_TYPE"
    "DEPLOY_USER" "DEPLOY_HOME" "OS_TYPE" "HOSTNAME" "DATE"
)

for var in "${required_vars[@]}"; do
    if [[ -z "${!var}" ]]; then
        echo -e "${RED}❌ Missing required variable: $var${NC}"
        exit 1
    fi
done

echo -e "${GREEN}✅ Environment validated${NC}"


# ============================================================================
# SECTION 2: CREATE MASTER CONFIGURATION (DIRECT SUBSTITUTION - NO PLACEHOLDERS)

#--------->> WHAT ABVOUT THIS does tji need to be here or shoudl ti be in setup?
#---------->> it is concering becuaes setup and tempaler_builder seme to be doing ti in didife ways - which works better?
# ============================================================================

#echo -e "${YELLOW}📋 Creating master configuration...${NC}"

#MASTER_CONFIG="$PRIVATE_DIR/.accid_master_config.sh" - SHOULD BE accid_blotter.sh

# Read all config values FIRST - this is when it was diaspaly in borswer so this is not need any more
#ORIGINAL_GITLAB_USER=$(grep '"GITLAB_USER"' "$CONFIG_FILE" | cut -d'"' -f4)
#ORIGINAL_GITLAB_GROUP=$(grep '"gitlabGroup"' "$CONFIG_FILE" | cut -d'"' -f4)
#ORIGINAL_GITLAB_HOST=$(grep '"gitlabHost"' "$CONFIG_FILE" | cut -d'"' -f4)
#ORIGINAL_DEV_PROJECT=$(grep '"devProject"' "$CONFIG_FILE" | cut -d'"' -f4)
#ORIGINAL_STAGING_PROJECT=$(grep '"stagingProject"' "$CONFIG_FILE" | cut -d'"' -f4)
#ORIGINAL_PROD_PROJECT=$(grep '"prodProject"' "$CONFIG_FILE" | cut -d'"' -f4)
#ORIGINAL_DEV_PROJECT=$(grep '"localFolder"' "$CONFIG_FILE" | cut -d'"' -f4)
#ORIGINAL_DEV_TUNNEL=$(grep '"devTunnel"' "$CONFIG_FILE" | cut -d'"' -f4)
#ORIGINAL_STAGING_URL=$(grep '"stagingUrl"' "$CONFIG_FILE" | cut -d'"' -f4)
#ORIGINAL_PROD_URL=$(grep '"prodUrl"' "$CONFIG_FILE" | cut -d'"' -f4)
#ORIGINAL_PROJECT_TYPE=$(grep '"projectType"' "$CONFIG_FILE" | cut -d'"' -f4)
#ORIGINAL_NODE_VERSION=$(grep '"nodeVersion"' "$CONFIG_FILE" | cut -d'"' -f4)
#ORIGINAL_PACKAGE_MANAGER=$(grep '"packageManager"' "$CONFIG_FILE" | cut -d'"' -f4)

# Set build commands based on project type
#if [[ "$ORIGINAL_PROJECT_TYPE" == "react" ]]; then
#   BUILD_CMD="npm run build"
 #   INSTALL_CMD="npm install"
 #   TEST_CMD="npm test"
 #   LINT_CMD="npm run lint"
#else
 #   BUILD_CMD="make build"
 #   INSTALL_CMD="make install"
 #   TEST_CMD="make test"
 #   LINT_CMD="make lint"
#fi

# Create the master config with ACTUAL VALUES (no sed needed!)
#cat > "$MASTER_CONFIG" << EOF
#!/bin/bash
# ============================================================================
# ACCID MASTER CONFIGURATION
# Auto-generated from user config + setup process
# Contains ACTUAL VALUES - ready to use immediately
# ============================================================================

# ============================================================================
# SECTION 1: ORIGINAL USER CONFIGURATION (from accid_taker.html)
# ============================================================================

# GitLab Configuration
#GITLAB_USER="${ORIGINAL_GITLAB_USER}"
#GITLAB_GROUP="${ORIGINAL_GITLAB_GROUP}"
#GITLAB_HOST="${ORIGINAL_GITLAB_HOST}"

# Project Names
#DEV_PROJECT="${ORIGINAL_DEV_PROJECT}"
#STAGING_PROJECT="${ORIGINAL_STAGING_PROJECT}"
#PROD_PROJECT="${ORIGINAL_PROD_PROJECT}"
#DEV_PROJECT="${ORIGINAL_DEV_PROJECT}"

# URLs and Tunnels
#DEV_TUNNEL="${ORIGINAL_DEV_TUNNEL}"
#STAGING_URL="${ORIGINAL_STAGING_URL}"
#PROD_URL="${ORIGINAL_PROD_URL}"

# Project Type and Build Settings
#PROJECT_TYPE="${ORIGINAL_PROJECT_TYPE}"
#NODE_VERSION="${ORIGINAL_NODE_VERSION}"
#PACKAGE_MANAGER="${ORIGINAL_PACKAGE_MANAGER}"

# ============================================================================
# SECTION 2: COMPUTED VALUES (derived during setup)
# ============================================================================

# Computed GitLab paths
#GITLAB_PATH="${GITLAB_PATH}"

# System information
#OS_TYPE="${OS_TYPE}"
#CURRENT_USER="${CURRENT_USER}"
#HOSTNAME="${HOSTNAME}"
#DATE="${DATE}"

# Directory paths
#ACCID_DIR="${ACCID_DIR}"
#PROJECT_DIR="${PROJECT_DIR}"
#SCRIPT_DIR="${ACCID_DIR}"

# ============================================================================
# SECTION 3: SSH KEY CONFIGURATION (all 8 keys) - NOT NEEDED IN TEMPLATE_BUILDER
# ============================================================================

# SSH Key Names (for clear identification)
#DEV_PERSONAL_KEY_NAME="${ORIGINAL_DEV_PROJECT}_personal"
#DEV_DEPLOY_KEY_NAME="${ORIGINAL_DEV_PROJECT}_deploy"
#STAGING_PERSONAL_KEY_NAME="${ORIGINAL_STAGING_PROJECT}_personal"
#STAGING_DEPLOY_KEY_NAME="${ORIGINAL_STAGING_PROJECT}_deploy"
#STAGING_SERVER_KEY_NAME="${ORIGINAL_STAGING_PROJECT}_server"
#PROD_PERSONAL_KEY_NAME="${ORIGINAL_PROD_PROJECT}_personal"
#PROD_DEPLOY_KEY_NAME="${ORIGINAL_PROD_PROJECT}_deploy"
#PROD_SERVER_KEY_NAME="${ORIGINAL_PROD_PROJECT}_server"

# SSH Key Paths (full paths to key files)
#DEV_PERSONAL_KEY_PATH="${SSH_DIR}/${ORIGINAL_DEV_PROJECT}_personal"
#DEV_DEPLOY_KEY_PATH="${SSH_DIR}/${ORIGINAL_DEV_PROJECT}_deploy"
#STAGING_PERSONAL_KEY_PATH="${SSH_DIR}/${ORIGINAL_STAGING_PROJECT}_personal"
#STAGING_DEPLOY_KEY_PATH="${SSH_DIR}/${ORIGINAL_STAGING_PROJECT}_deploy"
#STAGING_SERVER_KEY_PATH="${SSH_DIR}/${ORIGINAL_STAGING_PROJECT}_server"
#PROD_PERSONAL_KEY_PATH="${SSH_DIR}/${ORIGINAL_PROD_PROJECT}_personal"
#PROD_DEPLOY_KEY_PATH="${SSH_DIR}/${ORIGINAL_PROD_PROJECT}_deploy"
#PROD_SERVER_KEY_PATH="${SSH_DIR}/${ORIGINAL_PROD_PROJECT}_server"

# ============================================================================
# SECTION 4: REMOTE SERVER CONFIGURATION (if configured)
# ============================================================================

# Server hostnames (empty if not configured)
#STAGING_HOST=""
#PROD_HOST=""

# Server users (if configured)
#STAGING_USER=""
#PROD_USER=""

# Environment deployment flags
#STAGING_CHOSEN="false"
#PROD_CHOSEN="false"

# Deploy home directories
#DEPLOY_HOME="${DEPLOY_HOME}"
#DEPLOY_EXISTS="true"

# ============================================================================
# SECTION 5: BUILD CONFIGURATION (derived from project type)
# ============================================================================

# Package manager commands (computed based on user choice)
BUILD_COMMAND="${BUILD_CMD}"
INSTALL_COMMAND="${INSTALL_CMD}"
TEST_COMMAND="${TEST_CMD}"
LINT_COMMAND="${LINT_CMD}"

# Docker configuration
DOCKER_IMAGE="node:18-alpine"
DOCKER_TAG="latest"

# ============================================================================
# SECTION 6: SSH KEY CONTENT (read from generated key files)
# ============================================================================

# NOTE: These are populated by read_ssh_key_content() function
# They contain the actual public key content for templates

#DEV_PERSONAL_KEY_CONTENT=""
#DEV_DEPLOY_KEY_CONTENT=""
#STAGING_PERSONAL_KEY_CONTENT=""
#STAGING_DEPLOY_KEY_CONTENT=""
#STAGING_SERVER_KEY_CONTENT=""
#PROD_PERSONAL_KEY_CONTENT=""
#PROD_DEPLOY_KEY_CONTENT=""
#PROD_SERVER_KEY_CONTENT=""

# Legacy compatibility
#PERSONAL_KEY_CONTENT=""  # Points to DEV_PERSONAL_KEY_CONTENT
#DEPLOY_KEY_CONTENT=""    # Points to DEV_DEPLOY_KEY_CONTENT

# ============================================================================
# SECTION 7: ACCID DASHBOARD CONFIGURATION
# ============================================================================
ACCID_DASHBOARD_PORT="3001"
ACCID_DASHBOARD_HOST="localhost"
ACCID_DASHBOARD_URL="http://localhost:3001"

# ============================================================================
# SECTION 8: HELPER FUNCTIONS
# ============================================================================

# Function to safely read SSH key content
#read_ssh_key_content() {
   #echo "🔑 Reading SSH key content into variables..."

    # Read dev keys
    #if [[ -f "\$DEV_PERSONAL_KEY_PATH.pub" ]]; then
        #DEV_PERSONAL_KEY_CONTENT=\$(cat "\$DEV_PERSONAL_KEY_PATH.pub")
        #PERSONAL_KEY_CONTENT="\$DEV_PERSONAL_KEY_CONTENT"  # Legacy
    #fi

    #if [[ -f "\$DEV_DEPLOY_KEY_PATH.pub" ]]; then
        #DEV_DEPLOY_KEY_CONTENT=\$(cat "\$DEV_DEPLOY_KEY_PATH.pub")
        #DEPLOY_KEY_CONTENT="\$DEV_DEPLOY_KEY_CONTENT"  # Legacy
    #fi

    # Read staging keys (if they exist)
    #if [[ -f "\$STAGING_PERSONAL_KEY_PATH.pub" ]]; then
        #STAGING_PERSONAL_KEY_CONTENT=\$(cat "\$STAGING_PERSONAL_KEY_PATH.pub")
    #fi

    #if [[ -f "\$STAGING_DEPLOY_KEY_PATH.pub" ]]; then
        #STAGING_DEPLOY_KEY_CONTENT=\$(cat "\$STAGING_DEPLOY_KEY_PATH.pub")
    #fi

    #if [[ -f "\$STAGING_SERVER_KEY_PATH.pub" ]]; then
        #STAGING_SERVER_KEY_CONTENT=\$(cat "\$STAGING_SERVER_KEY_PATH.pub")
    #fi

    # Read production keys (if they exist)
    #if [[ -f "\$PROD_PERSONAL_KEY_PATH.pub" ]]; then
        #PROD_PERSONAL_KEY_CONTENT=\$(cat "\$PROD_PERSONAL_KEY_PATH.pub")
    #fi

    #if [[ -f "\$PROD_DEPLOY_KEY_PATH.pub" ]]; then
        #PROD_DEPLOY_KEY_CONTENT=\$(cat "\$PROD_DEPLOY_KEY_PATH.pub")
    #fi

    #if [[ -f "\$PROD_SERVER_KEY_PATH.pub" ]]; then
        #PROD_SERVER_KEY_CONTENT=\$(cat "\$PROD_SERVER_KEY_PATH.pub")
    #fi

    #echo "✅ SSH key content loaded into variables"
#}

# Function to display configuration summary
#show_config_summary() {
#    echo ""
#    echo "📋 ACCID Configuration Summary"
#    echo "=============================="
#    echo "🎯 Project: \$DEV_PROJECT (\$PROJECT_TYPE)"
#    echo "👤 GitLab User: \$GITLAB_USER"
#    echo "🌐 GitLab Host: \$GITLAB_HOST"
#    echo "📁 Local Folder: \$DEV_PROJECT"
 #   if [[ "\$PROJECT_TYPE" == "react" ]]; then
 #       echo "📦 Package Manager: \$PACKAGE_MANAGER"
 #       echo "🟢 Node Version: \$NODE_VERSION"
#    fi
 #   echo "🏠 Staging: \$([ "\$STAGING_CHOSEN" == "true" ] && echo "Enabled (\$STAGING_URL)" || echo "Disabled")"
#    echo "🏭 Production: \$([ "\$PROD_CHOSEN" == "true" ] && echo "Enabled (\$PROD_URL)" || echo "Disabled")"
 #   echo "🔑 SSH Keys: 8 keys generated"
 #   echo ""
#}
#EOF

#cho -e "${GREEN}✅ Master config created with actual values${NC}"

# No SECTION 3 needed - values are already in the file!

# ============================================================================
# SECTION 4: LOAD MASTER CONFIG & BUILD TEMPLATES
# ============================================================================

echo -e "${YELLOW}📂 Loading master config and building templates...${NC}"

# Source the master config
source "$MASTER_CONFIG"

# Call the helper function to read SSH key content
read_ssh_key_content

echo -e "${GREEN}✅ Master config loaded and SSH keys read${NC}"

# ============================================================================
# SECTION 5: BUILD ALL TEMPLATE FILES
# ============================================================================

echo -e "${YELLOW}🏗️ Building template files...${NC}"

# Simple template processing function
process_template() {
    local template_file="$1"
    local output_file="$2"

    if [[ ! -f "$ACCID_DIR/templates/$template_file" ]]; then
        echo "  ⚠️  Template not found: $template_file"
        return 1
    fi

    echo "  📄 Building: $output_file"
    mkdir -p "$(dirname "$output_file")"

    # Use envsubst - variables are already exported by ACCID Blotter!
    envsubst < "$ACCID_DIR/templates/$template_file" > "$output_file"
}

# 1. MAIN DASHBOARD
echo "🌐 Building main dashboard..."
process_template "index.html.template" "$ACCID_DIR/index.html"
process_template "index.css.template" "$ACCID_DIR/style.css"
process_template "index_htaccess.template" "$ACCID_DIR/.htaccess"

# 2. STATUS DASHBOARD
echo "📊 Building status dashboard..."
process_template "status/status_index.html.template" "$ACCID_DIR/status/index.html"
process_template "status/setup_status.json.template" "$ACCID_DIR/status/setup_status.json"
process_template "status/environment_info.json.template" "$ACCID_DIR/status/environment_info.json"

# 3. PROJECT FILES
if [[ "$PROJECT_TYPE" == "react" ]]; then
    echo "⚛️ Building React project..."
    process_template "react/package.json.template" "$PROJECT_DIR/package.json"
    mkdir -p "$PROJECT_DIR/src" "$PROJECT_DIR/public"
    process_template "react/src_App.js.template" "$PROJECT_DIR/src/App.js"
    process_template "react/public_index.html.template" "$PROJECT_DIR/public/index.html"
    process_template "react/gitignore.template" "$PROJECT_DIR/.gitignore"
else
    echo "🌐 Building standard project..."
    process_template "project/project.html.template" "$PROJECT_DIR/index.html"
    process_template "project/styles.css.template" "$PROJECT_DIR/styles.css"
fi

# 4. CI/CD
echo "🔄 Building CI/CD..."
process_template "ci/gitlab-ci.yml.template" "$PROJECT_DIR/.gitlab-ci.yml"
process_template "ci/accid-orchestrator-react.yml.template" "$ACCID_DIR/.gitlab-ci.yml"
process_template "ci/standalone-project-react.yml.template" "$PROJECT_DIR/.gitlab-ci.yml"

# 5. SSH CONFIGURATIONS
echo "🔐 Building SSH configurations..."
process_template "ssh_config_gitlab.template" "$PROJECT_DIR/ssh_config_gitlab"
process_template "ssh_config_staging.template" "$PROJECT_DIR/ssh_config_staging"
process_template "ssh_config_production.template" "$PROJECT_DIR/ssh_config_production"

# 6. DOCUMENTATION
echo "📖 Building documentation..."
process_template "README.md.template" "$PROJECT_DIR/README.md"

echo -e "${GREEN}✅ All templates built${NC}"

# ============================================================================
# SECTION 6: VERIFICATION & COMPLETION
# ============================================================================

echo -e "${YELLOW}🔍 Verifying generated files...${NC}"

# Check master config exists and is populated
if [[ -f "$MASTER_CONFIG" ]]; then
    echo "  ✅ Master config created: $MASTER_CONFIG"

    # Quick validation - check if placeholders still exist
    if grep -q "__.*__" "$MASTER_CONFIG"; then
        echo -e "${YELLOW}  ⚠️  Some placeholders may not be substituted${NC}"
    else
        echo "  ✅ All placeholders substituted"
    fi
else
    echo -e "${RED}  ❌ Master config missing${NC}"
    exit 1
fi

# Check SSH keys are accessible
ssh_key_count=0
for key_file in "$SSH_DIR"/*.pub; do
    if [[ -f "$key_file" ]]; then
        ((ssh_key_count++))
    fi
done
echo "  ✅ SSH keys found: $ssh_key_count"

# Check project directory
if [[ -d "$PROJECT_DIR" ]]; then
    echo "  ✅ Project directory ready: $PROJECT_DIR"
else
    echo -e "${RED}  ❌ Project directory missing${NC}"
    exit 1
fi

echo -e "${GREEN}✅ All verifications passed${NC}"

# ============================================================================
# SECTION 7: SUCCESS SUMMARY
# ============================================================================

echo ""
echo -e "${GREEN}🎉 Template Builder Complete!${NC}"
echo "==============================="
echo ""
echo -e "${BLUE}📋 Generated Files:${NC}"
echo "  🔧 Master config: $MASTER_CONFIG"
echo "  📁 Project dir: $PROJECT_DIR"
echo "  🔑 SSH keys: $SSH_DIR"
echo ""
echo -e "${BLUE}🔑 SSH Key Summary:${NC}"
echo "  📋 DEV personal: ${DEV_PROJECT}_personal"
echo "  🚀 DEV deploy: ${DEV_PROJECT}_deploy"
echo "  📋 STAGING personal: ${STAGING_PROJECT}_personal"
echo "  🚀 STAGING deploy: ${STAGING_PROJECT}_deploy"
echo "  🖥️  STAGING server: ${STAGING_PROJECT}_server"
echo "  📋 PROD personal: ${PROD_PROJECT}_personal"
echo "  🚀 PROD deploy: ${PROD_PROJECT}_deploy"
echo "  🖥️  PROD server: ${PROD_PROJECT}_server"
echo ""
echo -e "${YELLOW}💡 Next Steps:${NC}"
echo "  1. Source the master config: source $MASTER_CONFIG"
echo "  2. Add SSH keys to GitLab repositories"
echo "  3. Use template variables for any additional file generation"
echo ""
echo -e "${GREEN}✨ Template foundation ready!${NC}"