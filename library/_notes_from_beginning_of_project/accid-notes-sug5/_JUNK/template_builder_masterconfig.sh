#!/bin/bash
cd "$(dirname "$0")"
set -e

echo "🚀 A.C.C.I.D. Template Engine Starting..."

# ✅ LOAD MASTER CONFIGURATION (single source of truth)
MASTER_CONFIG="$PWD/.accid_master_config.sh"

if [ -f "$MASTER_CONFIG" ]; then
    echo "📋 Loading master configuration from: $MASTER_CONFIG"
    source "$MASTER_CONFIG"

    # Load SSH key content
    read_ssh_key_content

    # Show summary
    show_config_summary

    echo "✅ Master configuration loaded successfully"
else
    echo "❌ Master configuration not found: $MASTER_CONFIG"
    echo "Run setup_accid_script.sh first to create master configuration!"
    exit 1
fi

# ============================================================================
# COMPLETE build_from_template FUNCTION
# ============================================================================

# Enhanced build function with master config variables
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

    # =========================================================================
    # MASTER CONFIG SUBSTITUTION - ALL VARIABLES FROM ONE SOURCE
    # =========================================================================

    # SECTION 1: Original User Configuration
    sed -i.bak "s|${GITLAB_USER}|$GITLAB_USER|g" "$output_file"
    sed -i.bak "s|${GITLAB_GROUP}|$GITLAB_GROUP|g" "$output_file"
    sed -i.bak "s|${GITLAB_HOST}|$GITLAB_HOST|g" "$output_file"
    sed -i.bak "s|${DEV_PROJECT}|$DEV_PROJECT|g" "$output_file"
    sed -i.bak "s|${STAGING_PROJECT}|$STAGING_PROJECT|g" "$output_file"
    sed -i.bak "s|${PROD_PROJECT}|$PROD_PROJECT|g" "$output_file"
    sed -i.bak "s|${DEV_PROJECT}|$DEV_PROJECT|g" "$output_file"
    sed -i.bak "s|${DEV_TUNNEL}|$DEV_TUNNEL|g" "$output_file"
    sed -i.bak "s|${STAGING_URL}|$STAGING_URL|g" "$output_file"
    sed -i.bak "s|${PROD_URL}|$PROD_URL|g" "$output_file"
    sed -i.bak "s|${PROJECT_TYPE}|$PROJECT_TYPE|g" "$output_file"
    sed -i.bak "s|${NODE_VERSION}|$NODE_VERSION|g" "$output_file"
    sed -i.bak "s|${PACKAGE_MANAGER}|$PACKAGE_MANAGER|g" "$output_file"

    # SECTION 2: Computed Values
    sed -i.bak "s|${GITLAB_PATH}|$GITLAB_PATH|g" "$output_file"
    sed -i.bak "s|${OS_TYPE}|$OS_TYPE|g" "$output_file"
    sed -i.bak "s|${CURRENT_USER}|$CURRENT_USER|g" "$output_file"
    sed -i.bak "s|${DATE}|$DATE|g" "$output_file"
    sed -i.bak "s|${ACCID_DIR}|$ACCID_DIR|g" "$output_file"
    sed -i.bak "s|${PROJECT_DIR}|$PROJECT_DIR|g" "$output_file"

    # SECTION 3: SSH Key Paths
    sed -i.bak "s|${DEV_PERSONAL_KEY_PATH}|$DEV_PERSONAL_KEY_PATH|g" "$output_file"
    sed -i.bak "s|${DEV_DEPLOY_KEY_PATH}|$DEV_DEPLOY_KEY_PATH|g" "$output_file"
    sed -i.bak "s|${STAGING_PERSONAL_KEY_PATH}|$STAGING_PERSONAL_KEY_PATH|g" "$output_file"
    sed -i.bak "s|${STAGING_DEPLOY_KEY_PATH}|$STAGING_DEPLOY_KEY_PATH|g" "$output_file"
    sed -i.bak "s|${STAGING_SERVER_KEY_PATH}|$STAGING_SERVER_KEY_PATH|g" "$output_file"
    sed -i.bak "s|${PROD_PERSONAL_KEY_PATH}|$PROD_PERSONAL_KEY_PATH|g" "$output_file"
    sed -i.bak "s|${PROD_DEPLOY_KEY_PATH}|$PROD_DEPLOY_KEY_PATH|g" "$output_file"
    sed -i.bak "s|${PROD_SERVER_KEY_PATH}|$PROD_SERVER_KEY_PATH|g" "$output_file"

    # SECTION 4: Server Configuration
    sed -i.bak "s|${STAGING_HOST}|$STAGING_HOST|g" "$output_file"
    sed -i.bak "s|${PROD_HOST}|$PROD_HOST|g" "$output_file"
    sed -i.bak "s|${STAGING_USER}|$STAGING_USER|g" "$output_file"
    sed -i.bak "s|${PROD_USER}|$PROD_USER|g" "$output_file"
    sed -i.bak "s|${STAGING_CHOSEN}|$STAGING_CHOSEN|g" "$output_file"
    sed -i.bak "s|${PROD_CHOSEN}|$PROD_CHOSEN|g" "$output_file"

    # SECTION 5: Build Commands (pre-computed)
    sed -i.bak "s|${BUILD_COMMAND}|$BUILD_COMMAND|g" "$output_file"
    sed -i.bak "s|${INSTALL_COMMAND}|$INSTALL_COMMAND|g" "$output_file"
    sed -i.bak "s|${TEST_COMMAND}|$TEST_COMMAND|g" "$output_file"
    sed -i.bak "s|${LINT_COMMAND}|$LINT_COMMAND|g" "$output_file"
    sed -i.bak "s|${DOCKER_IMAGE}|$DOCKER_IMAGE|g" "$output_file"
    sed -i.bak "s|${DOCKER_TAG}|$DOCKER_TAG|g" "$output_file"

    # SECTION 6: SSH Key Content (the critical part!)
    # Escape special characters for sed
    if [[ -n "$DEV_PERSONAL_KEY_CONTENT" ]]; then
        ESCAPED_DEV_PERSONAL=$(echo "$DEV_PERSONAL_KEY_CONTENT" | sed 's/[[\.*^$()+?{|]/\\&/g')
        sed -i.bak "s|${DEV_PERSONAL_KEY_CONTENT}|$ESCAPED_DEV_PERSONAL|g" "$output_file"
        sed -i.bak "s|${PERSONAL_KEY_CONTENT}|$ESCAPED_DEV_PERSONAL|g" "$output_file"  # Legacy
    fi

    if [[ -n "$DEV_DEPLOY_KEY_CONTENT" ]]; then
        ESCAPED_DEV_DEPLOY=$(echo "$DEV_DEPLOY_KEY_CONTENT" | sed 's/[[\.*^$()+?{|]/\\&/g')
        sed -i.bak "s|${DEV_DEPLOY_KEY_CONTENT}|$ESCAPED_DEV_DEPLOY|g" "$output_file"
        sed -i.bak "s|${DEPLOY_KEY_CONTENT}|$ESCAPED_DEV_DEPLOY|g" "$output_file"  # Legacy
    fi

    if [[ -n "$STAGING_PERSONAL_KEY_CONTENT" ]]; then
        ESCAPED_STAGING_PERSONAL=$(echo "$STAGING_PERSONAL_KEY_CONTENT" | sed 's/[[\.*^$()+?{|]/\\&/g')
        sed -i.bak "s|${STAGING_PERSONAL_KEY_CONTENT}|$ESCAPED_STAGING_PERSONAL|g" "$output_file"
    fi

    if [[ -n "$STAGING_DEPLOY_KEY_CONTENT" ]]; then
        ESCAPED_STAGING_DEPLOY=$(echo "$STAGING_DEPLOY_KEY_CONTENT" | sed 's/[[\.*^$()+?{|]/\\&/g')
        sed -i.bak "s|${STAGING_DEPLOY_KEY_CONTENT}|$ESCAPED_STAGING_DEPLOY|g" "$output_file"
    fi

    if [[ -n "$STAGING_SERVER_KEY_CONTENT" ]]; then
        ESCAPED_STAGING_SERVER=$(echo "$STAGING_SERVER_KEY_CONTENT" | sed 's/[[\.*^$()+?{|]/\\&/g')
        sed -i.bak "s|${STAGING_SERVER_KEY_CONTENT}|$ESCAPED_STAGING_SERVER|g" "$output_file"
    fi

    if [[ -n "$PROD_PERSONAL_KEY_CONTENT" ]]; then
        ESCAPED_PROD_PERSONAL=$(echo "$PROD_PERSONAL_KEY_CONTENT" | sed 's/[[\.*^$()+?{|]/\\&/g')
        sed -i.bak "s|${PROD_PERSONAL_KEY_CONTENT}|$ESCAPED_PROD_PERSONAL|g" "$output_file"
    fi

    if [[ -n "$PROD_DEPLOY_KEY_CONTENT" ]]; then
        ESCAPED_PROD_DEPLOY=$(echo "$PROD_DEPLOY_KEY_CONTENT" | sed 's/[[\.*^$()+?{|]/\\&/g')
        sed -i.bak "s|${PROD_DEPLOY_KEY_CONTENT}|$ESCAPED_PROD_DEPLOY|g" "$output_file"
    fi

    if [[ -n "$PROD_SERVER_KEY_CONTENT" ]]; then
        ESCAPED_PROD_SERVER=$(echo "$PROD_SERVER_KEY_CONTENT" | sed 's/[[\.*^$()+?{|]/\\&/g')
        sed -i.bak "s|${PROD_SERVER_KEY_CONTENT}|$ESCAPED_PROD_SERVER|g" "$output_file"
    fi

    # Clean up backup files
    rm -f "$output_file.bak"

    echo "✅ Built: $output_file"
    return 0
}

# ============================================================================
# MAIN EXECUTION LOGIC
# ============================================================================

echo ""
echo "🔨 Building all files from templates..."

# Build core GitLab CI configuration
build_from_template "gitlab-ci.yml" ".gitlab-ci.yml" "$1"

# Build SSH configuration
build_from_template "ssh_config" ".ssh/config" "$1"

# Build development scripts
build_from_template "dev_deploy.sh" "dev_deploy.sh" "$1"
build_from_template "staging_deploy.sh" "staging_deploy.sh" "$1"
build_from_template "prod_deploy.sh" "prod_deploy.sh" "$1"

# Build project-specific files
if [ "$PROJECT_TYPE" = "react" ]; then
    build_from_template "package.json" "package.json" "$1"
    build_from_template "Dockerfile" "Dockerfile" "$1"
    build_from_template "nginx.conf" "nginx.conf" "$1"
fi

# Build README files
build_from_template "README.md" "README.md" "$1"
build_from_template "DEPLOYMENT.md" "DEPLOYMENT.md" "$1"

# Build helper scripts
build_from_template "quick_commit.sh" "quick_commit.sh" "$1"
build_from_template "emergency_rollback.sh" "emergency_rollback.sh" "$1"

# Make scripts executable
chmod +x dev_deploy.sh 2>/dev/null || true
chmod +x staging_deploy.sh 2>/dev/null || true
chmod +x prod_deploy.sh 2>/dev/null || true
chmod +x quick_commit.sh 2>/dev/null || true
chmod +x emergency_rollback.sh 2>/dev/null || true

echo ""
echo "🎉 Template building complete!"
echo ""
echo "📋 Files built:"
echo "   ✅ .gitlab-ci.yml (CI/CD pipeline)"
echo "   ✅ .ssh/config (SSH configuration)"
echo "   ✅ *_deploy.sh scripts (deployment automation)"
if [ "$PROJECT_TYPE" = "react" ]; then
echo "   ✅ package.json, Dockerfile, nginx.conf (React setup)"
fi
echo "   ✅ README.md, DEPLOYMENT.md (documentation)"
echo "   ✅ Helper scripts (quick_commit, emergency_rollback)"
echo ""
echo "🚀 Ready for GitLab deployment!"
echo ""
echo "💡 Next steps:"
echo "   1. Review generated files"
echo "   2. Commit and push to GitLab"
echo "   3. Watch the magic happen! ✨"
echo ""