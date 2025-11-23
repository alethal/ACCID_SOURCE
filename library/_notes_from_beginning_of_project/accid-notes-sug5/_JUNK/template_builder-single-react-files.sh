#!/bin/bash

# ============================================================================
# 1. LOAD UTILITIES FIRST (provides colors and shared functions)
# ============================================================================

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ACCID_DIR="$SCRIPT_DIR"  # template_builder.sh is in root

load_accid_utilities() {
    local utility_paths=(
        "$ACCID_DIR/dashboard/utilities/accid_utilities.sh"
        "$SCRIPT_DIR/dashboard/utilities/accid_utilities.sh"
        "./dashboard/utilities/accid_utilities.sh"
    )

    for util_path in "${utility_paths[@]}"; do
        if [[ -f "$util_path" ]]; then
            echo "✅ Loading ACCID utilities from: $util_path"
            source "$util_path"
            return 0
        fi
    done

    echo "❌ ACCID utilities not found"
    echo "🔍 Looking in: ${utility_paths[*]}"
    exit 1
}

load_accid_utilities

# ============================================================================
# 2. LOAD ACCID BLOTTER CONFIGURATION
# ============================================================================

echo "🎨 A.C.C.I.D. Template Engine Starting..."
echo "========================================"

# Load ACCID Blotter configuration
BLOTTER_FILE="$ACCID_DIR/dashboard/private/.accid_blotter.sh"

if [[ ! -f "$BLOTTER_FILE" ]]; then
    echo -e "${RED}❌ ACCID Blotter not found: $BLOTTER_FILE${NC}"
    echo "🔧 Run setup_accid_script.sh first to create configuration!"
    exit 1
fi

echo "📖 Loading ACCID Blotter configuration..."
source "$BLOTTER_FILE"
echo -e "${GREEN}✅ Configuration loaded from blotter${NC}"

# ============================================================================
# 3. TEMPLATE PROCESSING FUNCTION
# ============================================================================

process_template() {
    local template_file="$1"
    local output_file="$2"
    local force_rebuild="$3"

    if [[ ! -f "$ACCID_DIR/templates/$template_file" ]]; then
        echo -e "${YELLOW}⚠️  Template not found: templates/$template_file${NC}"
        return 1
    fi

    # Check if file exists and we're not forcing rebuild
    if [[ -f "$output_file" ]] && [[ "$force_rebuild" != "force" ]]; then
        echo "⏭️  Skipping existing file: $output_file"
        return 0
    fi

    echo -e "${BLUE}🔨 Processing: $template_file → $output_file${NC}"

    # Ensure output directory exists
    mkdir -p "$(dirname "$output_file")"

    # Use envsubst for variable substitution
    envsubst < "$ACCID_DIR/templates/$template_file" > "$output_file"

    if [[ $? -eq 0 ]]; then
        echo -e "${GREEN}✅ Built: $output_file${NC}"
        return 0
    else
        echo -e "${RED}❌ Failed to build: $output_file${NC}"
        return 1
    fi
}

# ============================================================================
# 4. DIRECTORY STRUCTURE SETUP
# ============================================================================

echo "📁 Creating directory structure..."

# Create main directories
mkdir -p "$PROJECT_DIR"
mkdir -p "$ACCID_DIR/status"
mkdir -p "$PRIVATE_DIR"

# +++++ do tno need to crate documentation directory
# Create documentation directory
#if [[ ! -d "$ACCID_DIR/dashboard/documentation" ]]; then
#    mkdir -p "$ACCID_DIR/dashboard/documentation"
#    echo "✅ Created documentation directory"
#else
#    echo "⏭️  Preserving existing documentation directory"
#fi

# Create backup directory
if [[ ! -d "$ACCID_DIR/dashboard/backups" ]]; then
    mkdir -p "$ACCID_DIR/dashboard/backups"
    echo "✅ Created backups directory"
else
    echo "⏭️  Preserving existing backups directory"
fi

echo -e "${GREEN}✅ Directory structure ready${NC}"

# ============================================================================
# 5. TEMPLATE PROCESSING - ALL FILES FROM OLD SCRIPT
# ============================================================================

echo "🏗️  Building site from templates..."

# 1. CORE SITE FILES
echo "📄 Building core site files..."
process_template "index.html.template" "$ACCID_DIR/index.html" "force"
process_template "index.css.template" "$ACCID_DIR/style.css" "force"
process_template "index_htaccess.template" "$ACCID_DIR/.htaccess" "force"


# 2. PROJECT FILES (conditional based on project type)
echo "🎯 Building project files..."

if [[ "$PROJECT_TYPE" == "react" ]]; then
    echo "⚛️  Building React project files..."
    process_template "react_project/package.json.template" "$PROJECT_DIR/package.json" "force"
    process_template "react_project/gitignore.template" "$PROJECT_DIR/.gitignore" "force"
    process_template "react_project/src_index.js.template" "$PROJECT_DIR/src/index.js" "force"
    process_template "react_project/src_index.css.template" "$PROJECT_DIR/src/index.css" "force"
    process_template "react_project/src_App.js.template" "$PROJECT_DIR/src/App.js" "force"
    process_template "react_project/src_App.css.template" "$PROJECT_DIR/src/App.css" "force"  # FIX: .css not .js
    process_template "react_project/src_App.test.js.template" "$PROJECT_DIR/src/App.test.js" "force"
    process_template "react_project/public_index.html.template" "$PROJECT_DIR/public/index.html" "force"
    process_template "react_project/project_htaccess.template" "$PROJECT_DIR/.htaccess" "force"
else
    echo "🌐 Building HTML project files..."
    process_template "project/project.html.template" "$PROJECT_DIR/index.html" "force"
    process_template "project/styles.css.template" "$PROJECT_DIR/styles.css" "force"
    process_template "project/project.js.template" "$PROJECT_DIR/project.js" "force"
    process_template "project/project_htaccess.template" "$PROJECT_DIR/.htaccess" "force"
fi


# 4. CI/CD FILES (conditional based on project type)
echo "🔧 Building CI files..."
if [[ "$PROJECT_TYPE" == "react" ]]; then
    echo "📋 Building React CI files..."
    process_template "ci/accid-orchestrator-react.yml.template" "$ACCID_DIR/.gitlab-ci.yml" "force"
    process_template "ci/standalone-project-react.yml.template" "$PROJECT_DIR/.gitlab-ci.yml" "force"
else
    echo "📋 Building web CI files..."
    process_template "ci/accid-orchestrator-web.yml.template" "$ACCID_DIR/.gitlab-ci.yml" "force"
    process_template "ci/standalone-project-web.yml.template" "$PROJECT_DIR/.gitlab-ci.yml" "force"
fi

# 5. STATUS FILES
echo "📊 Building status files..."
process_template "status/setup_status.json.template" "$ACCID_DIR/status/setup_status.json"
process_template "status/environment_info.json.template" "$ACCID_DIR/status/environment_info.json"
process_template "status/personal_key.txt.template" "$ACCID_DIR/status/personal_key.txt"
process_template "status/dev_personal_key.txt.template" "$ACCID_DIR/status/dev_personal_key.txt"
process_template "status/dev_deploy_key.txt.template" "$ACCID_DIR/status/dev_deploy_key.txt"
process_template "status/staging_personal_key.txt.template" "$ACCID_DIR/status/staging_personal_key.txt"
process_template "status/staging_deploy_key.txt.template" "$ACCID_DIR/status/staging_deploy_key.txt"
process_template "status/staging_server_key.txt.template" "$ACCID_DIR/status/staging_server_key.txt"
process_template "status/prod_personal_key.txt.template" "$ACCID_DIR/status/prod_personal_key.txt"
process_template "status/prod_deploy_key.txt.template" "$ACCID_DIR/status/prod_deploy_key.txt"
process_template "status/prod_server_key.txt.template" "$ACCID_DIR/status/prod_server_key.txt"
process_template "status/status_index.html.template" "$ACCID_DIR/status/index.html"

# 6. SSH CONFIG FILES
echo "🔑 Building SSH config files..."
process_template "ssh_config_gitlab.template" "$PRIVATE_DIR/ssh_config_gitlab"

# Build staging SSH config only if user chose staging
if [[ "$STAGING_CHOSEN" == "true" ]]; then
    echo "🔧 Building staging SSH config..."
    process_template "ssh_config_staging.template" "$PRIVATE_DIR/ssh_config_staging"
else
    echo "⏭️  Skipping staging SSH config (not chosen)"
fi

# Build production SSH config only if user chose production
if [[ "$PROD_CHOSEN" == "true" ]]; then
    echo "🔧 Building production SSH config..."
    process_template "ssh_config_production.template" "$PRIVATE_DIR/ssh_config_production"
else
    echo "⏭️  Skipping production SSH config (not chosen)"
fi

# 7. DOCUMENTATION
echo "📚 Building documentation..."
process_template "dashboard/documentation/readme.html.template" "$ACCID_DIR/README.html" "force"
process_template "dashboard/documentation/readme.md.template" "$ACCID_DIR/README.md" "force"

# 8. OPTIONAL FILES (let errors show what's missing)
echo "🎨 Building optional files..."
process_template "fractal-test.html.template" "$ACCID_DIR/fractal-deployment/index.html"

# ============================================================================
# 6. SSH CONFIG INTEGRATION
# ============================================================================

echo "🔧 Appending SSH configs to ~/.ssh/config..."

SSH_CONFIG="$HOME/.ssh/config"

# Create backup of existing SSH config
if [[ -f "$SSH_CONFIG" ]]; then
    cp "$SSH_CONFIG" "$SSH_CONFIG.accid_backup_$(date +%Y%m%d_%H%M%S)"
fi

# Append GitLab config
if [[ -f "$PRIVATE_DIR/ssh_config_gitlab" ]]; then
    echo "" >> "$SSH_CONFIG"
    cat "$PRIVATE_DIR/ssh_config_gitlab" >> "$SSH_CONFIG"
fi

# Append staging config if it exists
if [[ -f "$PRIVATE_DIR/ssh_config_staging" ]]; then
    echo "" >> "$SSH_CONFIG"
    cat "$PRIVATE_DIR/ssh_config_staging" >> "$SSH_CONFIG"
fi

# Append production config if it exists
if [[ -f "$PRIVATE_DIR/ssh_config_production" ]]; then
    echo "" >> "$SSH_CONFIG"
    cat "$PRIVATE_DIR/ssh_config_production" >> "$SSH_CONFIG"
fi

chmod 600 "$SSH_CONFIG"
echo -e "${GREEN}✅ SSH config updated with template-generated entries${NC}"

# ============================================================================
# 7. COMPLETION SUMMARY
# ============================================================================

echo ""
echo -e "${GREEN}🎉 Template engine build complete!${NC}"
echo ""
echo "📂 Files created/updated:"
echo "   ✅ Dashboard: $ACCID_DIR/index.html"
echo "   ✅ Project: $PROJECT_DIR/"
echo "   ✅ Security: .htaccess files"
echo "   ✅ Status: $ACCID_DIR/status/"
echo "   ✅ Documentation: $ACCID_DIR/README.html"
echo "   ✅ SSH configs: ~/.ssh/config updated"
echo ""
echo "📁 Preserved directories:"
echo "   🛡️  dashboard/documentation/ (existing content kept)"
echo "   🛡️  dashboard/backups/ (existing content kept)"
echo "   🛡️  dashboard/private/ (existing content kept)"
echo ""

# Launch dashboard using shared utility function
launch_accid_dashboard "rebuild"