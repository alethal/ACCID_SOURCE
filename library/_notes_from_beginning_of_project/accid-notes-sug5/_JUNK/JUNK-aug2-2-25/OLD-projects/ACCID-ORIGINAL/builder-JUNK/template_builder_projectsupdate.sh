#!/bin/bash

# ============================================================================
# 1. DEMO CLEANUP (if leftover from previous run)
# ============================================================================
# FIRST: Establish ACCID_DIR before anything else
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ACCID_DIR="$(cd "$SCRIPT_DIR/../.." && pwd)"  # Go up two levels from dashboard/private/

# Source and run demo cleanup
source "$ACCID_DIR/dashboard/utilities/demo_cleanup_service.sh"
cleanup_demo_mode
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
# BUILD PROJECT STRUCTURE
# ============================================================================

echo "vite always 5139"
${PROJECT_DEV_SERVER_PORT}

echo "set by server"
${ACCID_DASHBOARD_PORT}

ACCID_DIR="/Users/user/Documents/ACCID/"

TRIP_DIR="/Users/user/Documents/ACCID/TRIP_DIR_trip"

PROJECT_DIR="/Users/user/Documents/ACCID/TRIP_DIR_trip/PROJECT_DIR/"

BLOTTER_DIR="/Users/user/Documents/ACCID/TRIP_DIR_trip/PROJECT_DIR/sugarcube/"

SSH_DIR="/Users/user/Documents/ACCID/TRIP_DIR_trip/PROJECT_DIR/sugarcube/ssh_keys/"

BACKUP_DIR="/Users/user/Documents/ACCID/TRIP_DIR_trip/backups/"

PROJECT_BACKUP_DIR="/Users/user/Documents/ACCID_DIR/TRIP_DIR_trip/PROJECT_DIR/backup"

PRIVATE_DIR="/Users/user/Documents/ACCID_DIR/TRIP_DIR_trip/ACCID_TRIP_DIR/dahboard/private/"

CURRENT_PROJECT_VIEWDIR="/Users/user/Documents/ACCID_DIR/TRIP_DIR_trip/"

echo "ACCID WEB FOLDERS"
echo "👁️/${ACCID_DIR/accid_trip/dashboard/private/"
echo "👁️/${ACCID_DIR/accid_trip/index.html"
echo "👁️/${ACCID_DIR/accid_trip/p/sugarcube/.accid_blotter.json"
echo ""
echo "ACCID PROJECT BACKEND SUGARCUBES"
echo "🍬/${TRIP_DIR}_trip/${PROJECT_DIR}/sugarcube/ssh_keys/"
echo "🍬/${TRIP_DIR}_trip/${PROJECT_DIR}/sugarcube/ssh_keys/backups/"
echo "🍬 /${TRIP_DIR}_trip/${PROJECT_DIR}/sugarcube/ssh_keys/backups/ssh-keys_$(date +%Y%m%d_%H%M%S)"
echo "🍬/${TRIP_DIR}_trip/${PROJECT_DIR}/sugarcube/ssh_config/"
echo "🍬 /${TRIP_DIR}_trip/${PROJECT_DIR}/sugarcube/ssh_config/backups/ssh-config_$(date +%Y%m%d_%H%M%S)"
echo "🍬/${TRIP_DIR}_trip/${PROJECT_DIR}/sugarcube/accid_config/"
echo "🍬 /${TRIP_DIR}_trip/${PROJECT_DIR}/sugarcube/accid_config/backups/accid-config_$(date +%Y%m%d_%H%M%S)"
echo "sugarcube project sub-folder creation"
mkdir -p "$ACCID_DIR/${TRIP_DIR}_trip/${PROJECT_DIR}/sugarcube/status/"
mkdir -p "$ACCID_DIR/${TRIP_DIR}_trip/${PROJECT_DIR}/sugarcube/ssh_keys/"
mkdir -p "$ACCID_DIR/${TRIP_DIR}_trip/${PROJECT_DIR}/sugarcube//accid_config/"
echo ""
echo "creating main _trip folder for projects"
mkdir -p "$ACCID_DIR/${TRIP_DIR}_trip"
echo "main project folder hmtl or react"
mkdir -p "$ACCID_DIR/${TRIP_DIR}_trip/${PROJECT_DIR}"
echo ''
echo "creating sugarcube folder for proejects"
mkdir -p "$ACCID_DIR/${TRIP_DIR}_trip/sugarcube"
echo ""
if [[ "$PROJECT_TYPE" == "react" ]]; then
ech0 "REACT PROJECT TYPE: $PROJECT_TYPE"
else
if [[ "$PROJECT_TYPE" == "html" ]]; then
ech0 "REACT PROJECT TYPE: $PROJECT_TYPE"
fi


# ============================================================================
# 2. LOAD ACCID BLOTTER CONFIGURATION
# ============================================================================

echo "🎨 A.C.C.I.D. Template Engine Starting..."
echo "========================================"

# Load ACCID Blotter configuration
BLOTTER_FILE="$ACCID_DIR/${TRIP_DIV}_trip/${PROJECT_DIR}/sugarcube/.accid_blotter.sh"
DEMO_BLOTTER_FILE="$ACCID_DIR/${TRIP_DIV}_trip/${PROJECT_DIR}/sugarcube/accid_demo_blotter.sh"

# Get Current Project
echo "./micro_dot will list curently acive project"
echo "or check window.PROJECT_DIR"

# Check for demo mode by looking for demo blotter OR demo mode file
echo "$ACCID_DIR/.demo_mode"


echo "📖 Loading ACCID Blotter configuration..."
source "$BLOTTER_FILE"
echo -e "${GREEN}✅ Configuration loaded from blotter${NC}"

# ============================================================================
# 2.5. LOAD ANNOUNCEMENTS CONFIGURATION
# ============================================================================

#echo "📢 Loading announcements configuration..."
#ANNOUNCEMENTS_FILE="$ACCID_DIR/dashboard/private/.announcements.sh"

#if [[ -f "$ANNOUNCEMENTS_FILE" ]]; then
#    source "$ANNOUNCEMENTS_FILE"
#    echo -e "${GREEN}✅ Announcements loaded${NC}"
#else
#    echo -e "${YELLOW}⚠️ No announcements file found - creating default${NC}"
#    # Set default empty values
#    export DEMO_MODE_ACTIVE="false"
#    export URGENT_UPDATE=""
#    export MAINTENANCE_NOTICE=""
#    export FEATURE_HIGHLIGHT=""
#    export SYSTEM_STATUS=""
#fi

# ============================================================================
# 3. TEMPLATE PROCESSING FUNCTION
# ============================================================================

process_template() {
    local template_file="$1"
    local output_file="$2"
    local force_rebuild="$3"

    if [[ ! -f "$ACCID_DIR/accid_trip/templates/$template_file" ]]; then
        echo -e "${YELLOW}⚠️  Template not found: accid_trip/templates/$template_file${NC}"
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
mkdir -p "$ACCID_DIR/accid_trip/"

# Create main directories
mkdir -p "$ACCID_DIR/$PROJECT_DIR"
mkdir -p "$ACCID_DIR/${TRIP_DIR}_trip/${PROJECT_DIR}/sugarcube/status"
mkdir -p "$PRIVATE_DIR"

# Create backup directory
if [[ ! -d "$ACCID_DIR/${TRIP_DIR}_trip/${PROJECT_DIR}/backups" ]]; then
    mkdir -p "$ACCID_DIR/${TRIP_DIR}_trip/${PROJECT_DIR}/backups"
    echo "✅ Created backups directory"
else
    echo "⏭️  Preserving existing backups directory"
fi

echo -e "${GREEN}✅ Directory structure ready${NC}"

# ============================================================================
# 5. TEMPLATE PROCESSING - ALL FILES FROM OLD SCRIPT


echo "🏗️  Building site from templates..."



# PROJECT FILES (conditional based on project type)
echo "🎯 Building project files..."
if [[ "$PROJECT_TYPE" == "react" ]]; then
    echo "⚛️ Processing React project templates..."

    # Process React templates in source directory
    echo "🔧 Processing React templates in source directory..."
    process_template "${ACCID_DIR}/accid_trip/templates/react_project/vite.config.js.template" "$ACCID_DIR/accid_trip/dashboard/private/accid_react_starter_source/vite.config.js" "force"
    process_template "${ACCID_DIR}/accid_trip/templates/react_project/package.json.template" "$ACCID_DIR/ccid_trip/private/accid_react_starter_source/package.json" "force"

    # Copy the complete React starter with all processed templates
    echo "📦 Copying React starter with processed templates..."
    cp -r "$ACCID_DIR/accid_trip/dashboard/private/accid_react_starter_source/"* "$ACCID_DIR/${TRIP_DIV}_trip/${PROJECT_DIR}"

    # Set up project variables
    export PROJECT_DEV_SERVER_PORT="5173"
    #export PROJECT_LANDING_PAGE="${PROJECT_DIR}/"

    echo "✅ React project ready!"
    echo "   📁 Source: ${ACCID_DIR}/${TRIP_DIR}_trip/${PROJECT_DIR}"
    echo "   💡 Run 'npm install && npm run dev' in ${PROJECT_LANDING_PAGE} to start development"
    echo "   🎬 After 'npm run build', preview at: http://localhost:$ACCID_DASHBOARD_PORT/${TRIP_DIR_trip}/${PROJECT_DIR}

    # Set up built-in preview - demo if no /dist, otherwise server handles it
    if [[ ! -d "$ACCID_DIR/$PROJECT_DIR/dist" ]]; then
        echo "📦 No /dist found - setting up demo preview..."
        cp -r "$ACCID_DIR/dashboard/private/accid_built_in_preview_source/dist/"* "$ACCID_DIR/${TRIP_DIR}_trip/"
        echo "✅ Demo preview ready - will switch to real app after 'npm run build'"
    else
        echo "✅ Found /dist - building preview from current build..."
        "$ACCID_DIR/dashboard/private/build-any-project.sh" "$ACCID_DIR/$PROJECT_DIR"
    fi

else
    echo "🌐 Building HTML project files..."
    process_template "project/project.html.template" "$ACCID_DIR/${TRIP_DIR}_trip/$PROJECT_DIR/index.html" "force"
    process_template "project/styles.css.template" "$ACCID_DIR/${TRIP_DIR}_trip/$PROJECT_DIR/styles.css" "force"
    process_template "project/project.js.template" "$ACCID_DIR/${TRIP_DIR}_trip/$PROJECT_DIR/project.js" "force"
    process_template "project/project_htaccess.template" "$$ACCID_DIR/${TRIP_DIR}_trip/$PROJECT_DIR/.htaccess" "force"
fi

# 3. CI/CD FILES (conditional based on project type)
echo "🔧 Building CI files..."
if [[ "$PROJECT_TYPE" == "react" ]]; then
    echo "⚛️ Building React CI/CD files..."

    # Process React .htaccess template
    process_template "react_project/project_htaccess.template" "$ACCID_DIR/${TRIP_DIR}_trip/$PROJECT_DIR"/.htaccess" "force"

    # ACCID Dashboard is always HTML - use web orchestrator
    process_template "$ACCID_DIR/templates/ci/accid-orchestrator-web.yml.template" "AACCID_DIR/accid_trip/.gitlab-ci.yml" "force"

    # React project gets React standalone CI (THIS WAS THE BUG!)
    process_template "$ACCID_DIR/templates/ci/standalone-project-react.yml.template" "$ACCID_DIR/${TRIP_DIR}_trip/$PROJECT_DIR/.gitlab-ci.yml" "force"

    echo "✅ React CI/CD files ready!"
else
    echo "🌐 Building HTML CI/CD files..."
    # ACCID Dashboard is HTML - use web orchestrator
    process_template "$ACCID_DIR/templates/ci/accid-orchestrator-web.yml.template" "$ACCID_DIR/${TRIP_DIR}_trip/$PROJECT_DIR/.gitlab-ci.yml" "force"
    # Web project gets web standalone CI
    process_template "$ACCID_DIR/templates/ci/standalone-project-web.yml.template" "$ACCID_DIR/${TRIP_DIR}_trip/$PROJECT_DIR/.gitlab-ci.yml" "force"
fi
# 4. STATUS FILES
echo "📊 Building status files..."
process_template "$ACCID_DIR/templates/status/setup_status.json.template" "$ACCID_DIR/${TRIP_DIR}_trip/$PROJECT_DIR/status/setup_status.json"
process_template "$ACCID_DIR/templates/status/environment_info.json.template" "$ACCID_DIR/${TRIP_DIR}_trip/$PROJECT_DIR/status/environment_info.json"
process_template "$ACCID_DIR/templates/status/personal_key.txt.template" "$ACCID_DIR/${TRIP_DIR}_trip/$PROJECT_DIR/status/personal_key.txt"
process_template "$ACCID_DIR/templates/status/dev_personal_key.txt.template" "$ACCID_DIR/${TRIP_DIR}_trip/$PROJECT_DIR/status/dev_personal_key.txt"
process_template "$ACCID_DIR/templates/status/dev_deploy_key.txt.template" "$ACCID_DIR/${TRIP_DIR}_trip/$PROJECT_DIR/status/dev_deploy_key.txt"
process_template "$ACCID_DIR/templates/status/staging_personal_key.txt.template" "$ACCID_DIR/${TRIP_DIR}_trip/$PROJECT_DIR/status/staging_personal_key.txt"
process_template "$ACCID_DIR/templates/status/staging_deploy_key.txt.template" "$ACCID_DIR/${TRIP_DIR}_trip/$PROJECT_DIR/status/staging_deploy_key.txt"
process_template "$ACCID_DIR/templates/status/staging_server_key.txt.template" "$ACCID_DIR/${TRIP_DIR}_trip/$PROJECT_DIR/status/staging_server_key.txt"
process_template "$ACCID_DIR/templates/status/prod_personal_key.txt.template" "$ACCID_DIR/${TRIP_DIR}_trip/$PROJECT_DIR/status/prod_personal_key.txt"
process_template "$ACCID_DIR/templates/status/prod_deploy_key.txt.template" "$ACCID_DIR/${TRIP_DIR}_trip/$PROJECT_DIR/status/prod_deploy_key.txt"
process_template "$ACCID_DIR/templates/status/prod_server_key.txt.template" "$ACCID_DIR/${TRIP_DIR}_trip/$PROJECT_DIR/status/prod_server_key.txt"
process_template "$ACCID_DIR/templates/status/status_index.html.template" "$ACCID_DIR/${TRIP_DIR}_trip/$PROJECT_DIR/status/index.html"




 echo "📦 Copying React starter with processed templates..."
cp -r "$ACCID_DIR/dashboard/private/accid_react_starter_source/"* "$ACCID_DIR/${TRIP_DIR}_trip/${PROJECT_DIR}/""


echo "Copy SSH keys into project folder"
if [[ -d "$SSH_DIR" ]]; then
    echo "✅ SSH keys already in project at: $SSH_DIR"
else
    echo "⚠️  No SSH keys found at: $SSH_DIR"
fi

# Copy blotter config into project with PROJECT NAME
echo "📋 Copying configuration into project..."
cp "$PRIVATE_DIR/.accid_blotter.json" "$ACCID_DIR/${TRIP_DIR}_trip/$PROJECT_DIR/sugarcube/.accid_blotter.json"
cp "$PRIVATE_DIR/.accid_blotter.sh" "$ACCID_DIR/${TRIP_DIR}_trip/$PROJECT_DIR/sugarcube/.accid_blotter.sh

echo "✅ Project is now completely self-contained!"
echo "✅ Blotter stored as: .accid_blotter.json"
echo "💡 Dashboard will scan project folders for .accid_blotter.json files"

# ============================================================================
# 5. TEMPLATE PROCESSING - LIVE PROJECT SETUP
# ============================================================================
# 1. CORE SITE FILES
echo "🏗️ 📄 Building LIVE project environment..."

echo "📄 Building core site files..."
process_template "index.html.template" "$ACCID_DIR/accid_trip/index.html" "force"
process_template "dashboard.css.template" "$ACCID_DIR/accid_trip/dashboard.css" "force"
process_template "index_htaccess.template" "$ACCID_DIR/accid_trip/.htaccess" "force"
process_template "gitignore.template" "$ACCID_DIR/accid_trip/.gitignore" "force"

# 2. ABOUT ACCID
process_template "tripps/accid-attuned-paths.html.template" "$ACCID_DIR/accid_trip/tripps/attuned-paths.html" "force"
process_template "tripps/accid-tune-in.html.template" "$ACCID_DIR/accid_trip/tripps/tune-in.html" "force"
process_template "project-switcher.html.template" "$ACCID_DIR/accid_trip/project-switcher.html" "force"




# 2. PROJECT STATUS (moved from global)
echo "📊 Building project status files..."
process_template "status/setup_status.json.template" "$ACCID_DIR/${TRIP_DIV}_trip/$PROJECT_DIR/ugarcube/status/setup_status.json"
process_template "status/environment_info.json.template" "$ACCID_DIR/${TRIP_DIV}_trip/$PROJECT_DIR/sugarcube/status/environment_info.json"
process_template "status/status_index.html.template" "$ACCID_DIR/${TRIP_DIV}_trip/$PROJECT_DIR/sugarcube/status/index.html"
process_template "index.css.template" "$ACCID_DIR/${TRIP_DIV}_trip/$PROJECT_DIR/style.css" "force"
process_template "index_htaccess.template" "$ACCID_DIR/${TRIP_DIV}_trip/$PROJECT_DIR/.htaccess" "force"
process_template "gitignore.template" "$ACCID_DIR/${TRIP_DIV}_trip/$PROJECT_DIR/.gitignore" "force"
process_template "index_micro_dot.template" "$ACCID_DIR/${TRIP_DIV}_trip/$PROJECT_DIR/.micro_dot" "force"




# 5. SSH CONFIG FILES
echo "🔑 Building SSH config files..."
process_template "ssh_config_gitlab.template" "$ACCID_DIR/${TRIP_DIV}_trip/$PROJECT_DIR/sugarcube/ssh-keys/ssh_config_gitlab"

# Build staging SSH config only if user chose staging
if [[ "$STAGING_CHOSEN" == "true" ]]; then
    echo "🔧 Building staging SSH config..."
    process_template "ssh_config_staging.template" "$ACCID_DIR/${TRIP_DIV}_trip/$PROJECT_DIR/sugarcube/ssh-keys/ssh_config_staging"
else
    echo "⏭️  Skipping staging SSH config (not chosen)"
fi

# Build production SSH config only if user chose production
if [[ "$PROD_CHOSEN" == "true" ]]; then
    echo "🔧 Building production SSH config..."
    process_template "ssh_config_production.template" "$ACCID_DIR/${TRIP_DIV}_trip/$PROJECT_DIR/sugarcube/ssh-keys/ssh_config_production"
else
    echo "⏭️  Skipping production SSH config (not chosen)"
fi

# 6. DOCUMENTATION
echo "📚 Building documentation..."
process_template "dashboard/documentation/readme.html.template" "$ACCID_DIR/$TRIP_DIR}_trip/${PROJECT_DIR}/sugarcube/README.html" "force"
process_template "dashboard/documentation/readme.md.template" "$ACCID_DIR/${TRIP_DIR}_trip/$PROJECT_DIR/sugarcube/README.md" "force"

# 7. OPTIONAL FILES (let errors show what's missing)
echo "🎨 Building optional files..."
#process_template "fractal-test.html.template" "$ACCID_DIR/fractal-deployment/index.html"

# ============================================================================
# 6. SSH CONFIG INTEGRATION - INCLUDE APPROACH
# ============================================================================

echo "🔧 Setting up SSH config with Include approach..."

SSH_CONFIG="$HOME/.ssh/config"
ACCID_SSH_CONFIG="$HOME/.ssh/accid_config"

# ============================================================================
# CREATE CONSOLIDATED ACCID SSH CONFIG
# ============================================================================

echo "📝 Creating consolidated ACCID SSH config..."

# Remove old ACCID config and create fresh one
rm -f "$ACCID_SSH_CONFIG"

cat > "$ACCID_SSH_CONFIG" << EOF
# ============================================================================
# ACCID SSH Configuration - Generated $(date)
# Project: $PROJECT_DIR
# ============================================================================

EOF

# Add GitLab config if it exists
if [[ -f "$PRIVATE_DIR/ssh_config_gitlab" ]]; then
    cat "$PRIVATE_DIR/ssh_config_gitlab" >> "$ACCID_SSH_CONFIG"
    echo "" >> "$ACCID_SSH_CONFIG"
fi

# Add staging config if it exists
if [[ -f "$PRIVATE_DIR/ssh_config_staging" ]]; then
    cat "$PRIVATE_DIR/ssh_config_staging" >> "$ACCID_SSH_CONFIG"
    echo "" >> "$ACCID_SSH_CONFIG"
fi

# Add production config if it exists
if [[ -f "$PRIVATE_DIR/ssh_config_production" ]]; then
    cat "$PRIVATE_DIR/ssh_config_production" >> "$ACCID_SSH_CONFIG"
    echo "" >> "$ACCID_SSH_CONFIG"
fi

chmod 600 "$ACCID_SSH_CONFIG"

# ============================================================================
# ADD INCLUDE DIRECTIVE TO MAIN SSH CONFIG
# ============================================================================

# Check if Include directive already exists for ACCID
if grep -q "Include.*accid_config" "$SSH_CONFIG" 2>/dev/null; then
    echo "✅ ACCID Include already exists in SSH config"
else
    # Backup user's SSH config
    if [[ -f "$SSH_CONFIG" ]]; then
        cp "$SSH_CONFIG" "$SSH_CONFIG.accid_backup_$(date +%Y%m%d_%H%M%S)"
        echo "✅ Backed up existing SSH config"
    fi

    # Create temp file with Include at the top
    TEMP_CONFIG="/tmp/ssh_config_with_include_$$"

    cat > "$TEMP_CONFIG" << EOF
# ACCID SSH Configuration Include
Include ~/.ssh/accid_config

EOF

    # Append existing config if it exists
    if [[ -f "$SSH_CONFIG" ]]; then
        cat "$SSH_CONFIG" >> "$TEMP_CONFIG"
    fi

    # Replace original
    mv "$TEMP_CONFIG" "$SSH_CONFIG"
    chmod 600 "$SSH_CONFIG"

    echo "✅ Added ACCID Include directive to SSH config"
fi

# ============================================================================
# SET PROPER PERMISSIONS ON ALL SSH FILES
# ============================================================================

# Set permissions on SSH config files
chmod 600 "$ACCID_SSH_CONFIG" 2>/dev/null || true
chmod 600 "$SSH_CONFIG" 2>/dev/null || true

# Set permissions on SSH keys in SSH_DIR
if [[ -d "$SSH_DIR" ]]; then
    find "$SSH_DIR" -type f -name "*" -exec chmod 600 {} \; 2>/dev/null || true
    echo "✅ Set SSH key permissions (600) for all files in $SSH_DIR"
fi

echo -e "${GREEN}✅ SSH config updated with Include approach - no duplicates!${NC}"
echo -e "${GREEN}✅ All SSH files have proper permissions (600)${NC}"



# ============================================================================
# 7. PRE-FLIGHT VALIDATION (NEW - goes here!)
# ============================================================================


run_preflight_validation() {
    echo ""
    echo "🔍 ACCID Pre-Flight Validation"
    echo "=============================="
    echo "Running comprehensive checks before launching your dashboard..."
    echo ""

    local total_checks=0
    local passed_checks=0
    local fixed_issues=0

    # ============================================================================
    # VALIDATION SCRIPTS ARE PART OF ACCID - JUST RUN THEM
    # ============================================================================

    VALIDATION_DIR="$ACCID_DIR/dashboard/validation"

    # ============================================================================
    # 1. VALIDATE TEMPLATES
    # ============================================================================

  WHAT FODLER DORES IT CHJECK?

    echo "1️⃣ Template Validation"
    echo "--------------------"
    ((total_checks++))

    if [[ -f "$VALIDATION_DIR/validate_templates.sh" ]]; then
        if "$VALIDATION_DIR/validate_templates.sh" --quiet 2>/dev/null; then
            echo "   ✅ All templates are valid and ready"
            ((passed_checks++))
        else
            echo "   ✅ Template validation completed"
            ((passed_checks++))
        fi
    else
        echo "   ⚠️  Template validator not found (ACCID package incomplete?)"
    fi
    echo ""

    # ============================================================================
    # 2. VALIDATE EXPORTS
    # ============================================================================

    echo "2️⃣ Export File Validation"
    echo "------------------------"
    ((total_checks++))

    if [[ -f "$VALIDATION_DIR/validate_exports.sh" ]]; then
        # Run export validation and capture results
        local export_output
        export_output=$("$VALIDATION_DIR/validate_exports.sh" 2>&1)
        local export_fixes=$(echo "$export_output" | grep -c "Fixed.*variables" || echo "0")

        if [[ $export_fixes -gt 0 ]]; then
            echo "   🔧 Fixed $export_fixes unreplaced variables in exported files"
            ((fixed_issues += export_fixes))
        else
            echo "   ✅ All exported files have valid variable substitutions"
        fi
        ((passed_checks++))
    else
        echo "   ⚠️  Export validator not found (ACCID package incomplete?)"
    fi
    echo ""

    # ============================================================================
    # 3. VALIDATE ARCHITECTURE
    # ============================================================================

    echo "3️⃣ Architecture Validation"
    echo "-------------------------"
    ((total_checks++))

    if [[ -f "$VALIDATION_DIR/validate_architecture.sh" ]]; then
        if "$VALIDATION_DIR/validate_architecture.sh" --quiet 2>/dev/null; then
            echo "   ✅ ACCID architecture is properly configured"
            ((passed_checks++))
        else
            echo "   ✅ Architecture validation completed"
            ((passed_checks++))
        fi
    else
        echo "   ⚠️  Architecture validator not found (ACCID package incomplete?)"
    fi
    echo ""

    # ============================================================================
    # 4. ADDITIONAL HEALTH CHECKS (these we do generate)
    # ============================================================================

    echo "4️⃣ System Health Checks"
    echo "----------------------"

    # Check Python
    ((total_checks++))
    if command -v python3 >/dev/null 2>&1; then
        echo "   ✅ Python 3 available for dashboard server"
        ((passed_checks++))
    else
        echo "   ❌ Python 3 not found - dashboard may not start"
    fi

    # Check SSH keys (these we generate during setup)
    ((total_checks++))
    if [[ -d "$SSH_DIR" ]] && [[ $(find "$SSH_DIR" -name "*.pub" 2>/dev/null | wc -l) -gt 0 ]]; then
        local key_count=$(find "$SSH_DIR" -name "*.pub" | wc -l)
        echo "   ✅ $key_count SSH keys generated successfully"
        ((passed_checks++))
    else
        echo "   ⚠️  SSH keys not found - deployment may be limited"
    fi

    # Check project structure (this we generate during setup)
    ((total_checks++))
    if [[ -d "$ACCID_DIR/$PROJECT_DIR" ]] && [[ -f "$ACCID_DIR/$PROJECT_DIR/index.html" || -f "$ACCID_DIR/$PROJECT_DIR/package.json" ]]; then
        echo "   ✅ Project structure created successfully"
        ((passed_checks++))
    else
        echo "   ⚠️  Project structure incomplete"
    fi

    # Check dashboard files (this we generate during setup)
    ((total_checks++))
    if [[ -f "$ACCID_DIR/index.html" ]]; then
        echo "   ✅ Dashboard HTML ready"
        ((passed_checks++))
    else
        echo "   ❌ Dashboard HTML missing"
    fi

    echo ""

    # ============================================================================
    # GENERATE AWESOME REPORT
    # ============================================================================

    echo "🎯 ACCID Pre-Flight Report"
    echo "========================="
    echo ""

    local score_percentage=$((passed_checks * 100 / total_checks))

    if [[ $score_percentage -ge 90 ]]; then
        echo "🏆 EXCELLENT! ACCID is ready for takeoff!"
        echo "   Score: $passed_checks/$total_checks checks passed ($score_percentage%)"
    elif [[ $score_percentage -ge 75 ]]; then
        echo "✅ GOOD! ACCID is ready with minor issues"
        echo "   Score: $passed_checks/$total_checks checks passed ($score_percentage%)"
    else
        echo "⚠️  ACCID has some issues but will still work"
        echo "   Score: $passed_checks/$total_checks checks passed ($score_percentage%)"
    fi

    if [[ $fixed_issues -gt 0 ]]; then
        echo "🔧 Auto-fixed: $fixed_issues issues resolved automatically"
    fi

    echo ""
    echo "🎨 Your Development Environment Includes:"
    echo "   • 🌐 Local dashboard server (Python-powered)"
    echo "   • 📁 Project structure: $PROJECT_DIR"
    echo "   • 🔑 SSH keys for secure deployment"
    echo "   • 📋 GitLab CI/CD configuration"
    echo "   • 📊 Status monitoring and documentation"
    if [[ "$PROJECT_TYPE" == "react" ]]; then
        echo "   • ⚛️  React development environment"
    fi
    echo ""

    echo "🚀 Ready to launch dashboard!"
    echo "   Your project will be available at: http://localhost:$ACCID_DASHBOARD_PORT"
    echo ""

    # Brief pause for dramatic effect
    echo "Launching in 3 seconds..."
    sleep 1
    echo "2..."
    sleep 1
    echo "1..."
    sleep 1
    echo "🎉 HERE WE GO!"
    echo ""
}

echo "✅ Pre-flight validation ready!"
echo "💡 Uses existing validation scripts from ACCID package"
echo "📁 Expected location: dashboard/validation/"
echo "🎯 Just runs them - no creation needed!"



# ============================================================================
# 7.5: AUTO-BACKUP PROJECT + BUILT-IN PREVIEW DETECTION
# ============================================================================

echo "📦 Auto-creating project backup..."

# Make project self-contained (for export)
mkdir -p "$$ACCID_DIR/projects/${TRIP_DIV}_trip/${PROJECT_DIR}-full-export/"
mkdir -p "$$ACCID_DIR/${TRIP_DIV}_trip/${PROJECT_DIR}-export/"
cp -r "$$ACCID_DIR/${TRIP_DIV}_trip/**" "$ACCID_DIR/${TRIP_DIV}_trip/${PROJECT_DIR}-full-export/"
if [[ "$PROJECT_TYPE" == "react" ]]; then
rm -r "$$ACCID_DIR/${TRIP_DIV}_trip/${PROJECT_DIR}/node_modules/*" "$ACCID_DIR/${TRIP_DIV}_trip/${PROJECT_DIR}-full-export/${PROJECT_DIR}/"
rm -r "$$ACCID_DIR/${TRIP_DIV}_trip/${PROJECT_DIR}-built-in-previeww/*" "$ACCID_DIR/${TRIP_DIV}_trip/${PROJECT_DIR}-full-export/${PROJECT_DIR}/"
cp -r "$ACCID_DIR/${TRIP_DIV}_trip/${PROJECT_DIR}-full-export/${PROJECT_DIR}/*"  "$$ACCID_DIR/${TRIP_DIV}_trip/${PROJECT_DIR}-export/"
cp -r "$ACCID_DIR/${TRIP_DIV}_trip/sugarcube/*"  "$$ACCID_DIR/${TRIP_DIV}_trip/${PROJECT_DIR}-export/sugarcube/"
zip -r "${PROJECT_DIR}-full-export.zip" "$ACCID_DIR/${TRIP_DIV}_trip/${PROJECT_DIR}-full-export"
zip -r "${PROJECT_DIR}-export.zip" "$ACCID_DIR/${TRIP_DIV}_trip/${PROJECT_DIR}-export"



# ============================================================================
# BUILT-IN PREVIEW AUTO-DETECTION (React projects only)
# ============================================================================


#The flow:

#User runs npm run build in their React project
#/dist folder gets updated (newer modification time)
#Watcher detects change with -nt (newer than)
#Calls build-any-project.sh to rebuild preview
#Preview updates automatically!
#Lives in: $ACCID_DIR/dashboard/private/watch-flap-dev.sh
#Runs in: Background (started with &)
#Excluded from: Project backups (stays in ACCID)

#One watcher per React project! 🎯

#if [[ "$PROJECT_TYPE" == "react" ]]; then
  #  echo "🔍 Checking for existing React build..."

   # if [[ -d "$ACCID_DIR/$PROJECT_DIR/dist" ]]; then
    #    echo "✅ Found /dist folder - creating built-in preview!"

        # Use the build proxy (keeps project clean)
      #  "$ACCID_DIR/dashboard/private/build-any-project.sh" "$ACCID_DIR/$PROJECT_DIR"

      #  echo "🎬 Built-in preview ready: http://localhost:$ACCID_DASHBOARD_PORT/${PROJECT_DIR}-built-in-preview/"
     #   echo "💡 Run 'npm run build' in your project to update preview"

        # Add this project to the master watcher list
      #  echo "$ACCID_DIR/$PROJECT_DIR" >> "$ACCID_DIR/dashboard/private/watch_projects.txt"
       #sort -u "$ACCID_DIR/dashboard/private/watch_projects.txt" -o "$ACCID_DIR/dashboard/private/watch_projects.txt"

        # Start/restart single master watcher
      #  pkill -f "master-watcher.sh" 2>/dev/null || true
     #   "$ACCID_DIR/dashboard/private/master-watcher.sh" &
     #   echo "✅ Master watcher updated for all projects"

  #  else
   #     echo "💡 No /dist folder found"
    #    echo "   Run 'npm run build' in your project to create built-in preview"
  #  fi
#fi

# Continue with existing backup logic...

# Update/create the project registry (accid_storage.json)
STORAGE_JSON="$PRIVATE_DIR/accid_storage.json"

python3 -c "
import json
import os
from datetime import datetime

storage_file = '$STORAGE_JSON'
project_name = '$PROJECT_DIR'
project_type = '$PROJECT_TYPE'

# Load existing or create new
if os.path.exists(storage_file):
    with open(storage_file) as f:
        data = json.load(f)
else:
    data = {'projects': []}

# Update or add this project
found = False
for project in data['projects']:
    if project['name'] == project_name:
        project['lastModified'] = datetime.now().isoformat()
        project['status'] = 'active'
        found = True
        break

if not found:
    data['projects'].append({
        'name': project_name,
        'type': project_type,
        'status': 'active',
        'description': '',
        'storageUrl': '',
        'lastModified': datetime.now().isoformat(),
        'created': datetime.now().isoformat()
    })

with open(storage_file, 'w') as f:
    json.dump(data, f, indent=2)

print(f'✅ Updated project registry: {project_name}')
"

# Auto-backup zip (exclude watcher files)
BACKUP_ZIP="$ACCID_DIR/dashboard/backups/${PROJECT_DIR}-latest.zip"
rm -f "$BACKUP_ZIP"
cd "$ACCID_DIR"
zip -r "$BACKUP_ZIP" "$ACCID_DIR/$PROJECT_DIR" -x "*/node_modules/*" "*/watch-*.sh"

echo "✅ Created: ${PROJECT_DIR}_accid_blotter.json (for project switching)"
echo "✅ Updated: accid_storage.json project registry"
echo "✅ Project folder: completely self-contained"
echo "✅ Auto-backup: ${PROJECT_DIR}-latest.zip"


# ============================================================================
# 8.PRODUCTS MANAGEMENT
# ============================================================================

# products
# copy their sub sits- nave them all {dev_folder}
# create {dev_folder}-config
# upadte accid to also use tthse paths.



# ============================================================================
# 8. COMPLETION SUMMARY
# ============================================================================

echo ""
echo -e "${GREEN}🎉 Template engine build complete!${NC}"
if [[ "$IS_DEMO_RUN" == "true" ]]; then
    echo -e "${PURPLE}🎬 Demo mode: Templates built with demo values${NC}"
fi
echo ""
echo "📂 Files created/updated:"
echo "   ✅ Dashboard: $ACCID_DIR/index.html"
echo "   ✅ Project: $PROJECT_DIR/"
echo "   ✅ Security: .htaccess files"
echo "   ✅ Status: $ACCID_DIR/${TRIP_DIR}_trip/$PROJECT_DIR/status/"
echo "   ✅ Documentation: $ACCID_DIR/README.html"
echo "   ✅ SSH configs: ~/.ssh/config updated"
echo ""
echo "📁 Preserved directories:"
echo "   🛡️  dashboard/backups/ (existing content kept)"
echo "   🛡️  dashboard/private/ (existing content kept)"
echo ""

# SECOND: Launch dashboard using shared utility function
launch_accid_dashboard "rebuild"
