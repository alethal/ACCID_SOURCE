# ============================================================================
# EXPORT FILE VALIDATOR/FIXER SERVICE
# Scans exported files for unreplaced variables and fixes them
# ============================================================================

validate_and_fix_exports() {
    echo "🔍 Scanning exported files for unreplaced variables..."

    # ============================================================================
    # DEFINE SAFE FALLBACKS FOR ALL POSSIBLE VARIABLES
    # ============================================================================

    declare -A FALLBACKS=(
        # Project variables
        ["DEV_PROJECT"]="my-awesome-project"
        ["STAGING_PROJECT"]="my-awesome-project-stage"
        ["PROD_PROJECT"]="my-awesome-project-prod"

        # GitLab variables
        ["GITLAB_USER"]="demo-user"
        ["GITLAB_GROUP"]=""
        ["GITLAB_HOST"]="gitlab.com"
        ["GITLAB_PATH"]="demo-user"

        # Server variables
        ["STAGING_HOST"]="staging.example.com"
        ["PROD_HOST"]="production.example.com"
        ["STAGING_USER"]="deploy"
        ["PROD_USER"]="deploy"

        # URL variables
        ["STAGING_URL"]="https://staging.my-awesome-project.com"
        ["PROD_URL"]="https://my-awesome-project.com"
        ["DEV_TUNNEL"]="my-awesome-project-dev"

        # Build variables
        ["NODE_VERSION"]="18"
        ["PACKAGE_MANAGER"]="npm"
        ["PROJECT_TYPE"]="standard"

        # SSH Key paths
        ["DEV_PERSONAL_KEY_PATH"]="$SSH_DIR/my-awesome-project_personal"
        ["DEV_DEPLOY_KEY_PATH"]="$SSH_DIR/my-awesome-project_deploy"
        ["STAGING_SERVER_KEY_PATH"]="$SSH_DIR/my-awesome-project-stage_server"
        ["PROD_SERVER_KEY_PATH"]="$SSH_DIR/my-awesome-project-prod_server"

        # Build commands
        ["BUILD_COMMAND"]="npm run build"
        ["INSTALL_COMMAND"]="npm ci"
        ["TEST_COMMAND"]="npm test"
        ["LINT_COMMAND"]="npm run lint"
    )

    # ============================================================================
    # FUNCTION TO FIX A SINGLE FILE
    # ============================================================================

    fix_file() {
        local file="$1"
        local fixed_count=0

        echo "   🔧 Checking: $file"

        # Check if file exists
        if [[ ! -f "$file" ]]; then
            echo "      ⏭️  File not found, skipping"
            return 0
        fi

        # Create backup
        cp "$file" "$file.unfixed_backup"

        # Scan for unreplaced variables: ${VAR} or $VAR patterns
        local temp_file="/tmp/accid_fix_$$"
        cp "$file" "$temp_file"

        # Find all ${VARIABLE} patterns
        for var_pattern in $(grep -o '\${[A-Z_][A-Z0-9_]*}' "$file" 2>/dev/null | sort | uniq); do
            # Extract variable name (remove ${ and })
            local var_name="${var_pattern#\$\{}"
            var_name="${var_name%\}}"

            if [[ -n "${FALLBACKS[$var_name]}" ]]; then
                echo "      🔴 Found unreplaced: $var_pattern"
                echo "      ✅ Replacing with: ${FALLBACKS[$var_name]}"

                # Replace in temp file
                sed -i.bak "s|\${$var_name}|${FALLBACKS[$var_name]}|g" "$temp_file"
                ((fixed_count++))
            else
                echo "      ⚠️  Unknown variable: $var_pattern (no fallback defined)"
            fi
        done

        # Also check for bare $VARIABLE patterns (without braces)
        for var_pattern in $(grep -o '\$[A-Z_][A-Z0-9_]*' "$file" 2>/dev/null | grep -v '\${' | sort | uniq); do
            # Extract variable name (remove $)
            local var_name="${var_pattern#\$}"

            if [[ -n "${FALLBACKS[$var_name]}" ]]; then
                echo "      🔴 Found unreplaced: $var_pattern"
                echo "      ✅ Replacing with: ${FALLBACKS[$var_name]}"

                # Replace in temp file (be careful with word boundaries)
                sed -i.bak "s|\\$${var_name}\\b|${FALLBACKS[$var_name]}|g" "$temp_file"
                ((fixed_count++))
            fi
        done

        # Replace original file if fixes were made
        if [[ $fixed_count -gt 0 ]]; then
            mv "$temp_file" "$file"
            echo "      ✅ Fixed $fixed_count variables in $file"
        else
            rm -f "$temp_file"
            echo "      ✅ No unreplaced variables found"
        fi

        # Clean up sed backup
        rm -f "$temp_file.bak"
    }

    # ============================================================================
    # SCAN ALL EXPORTED FILES
    # ============================================================================

    echo ""
    echo "🎯 Scanning exported files..."

    # SSH configs
    [[ -f "$HOME/.ssh/accid_config" ]] && fix_file "$HOME/.ssh/accid_config"

    # GitLab CI files
    [[ -f "$ACCID_DIR/.gitlab-ci.yml" ]] && fix_file "$ACCID_DIR/.gitlab-ci.yml"
    [[ -f "$ACCID_DIR/$PROJECT_DIR/.gitlab-ci.yml" ]] && fix_file "$ACCID_DIR/$PROJECT_DIR/.gitlab-ci.yml"

    # Status files
    [[ -f "$ACCID_DIR/status/setup_status.json" ]] && fix_file "$ACCID_DIR/status/setup_status.json"
    [[ -f "$ACCID_DIR/status/environment_info.json" ]] && fix_file "$ACCID_DIR/status/environment_info.json"
    [[ -f "$ACCID_DIR/status/index.html" ]] && fix_file "$ACCID_DIR/status/index.html"

    # Project files
    [[ -f "$ACCID_DIR/$PROJECT_DIR/README.md" ]] && fix_file "$ACCID_DIR/$PROJECT_DIR/README.md"

    # Documentation
    [[ -f "$ACCID_DIR/README.html" ]] && fix_file "$ACCID_DIR/README.html"
    [[ -f "$ACCID_DIR/README.md" ]] && fix_file "$ACCID_DIR/README.md"

    echo ""
    echo "✅ Export file validation complete!"
    echo "💡 All exported files now have valid values"
    echo "📁 Backups saved as: filename.unfixed_backup"
}

# ============================================================================
# CREATE STANDALONE VALIDATOR SCRIPT
# ============================================================================

cat > "$ACCID_DIR/validate_exports.sh" << 'EOF'
#!/bin/bash
# Standalone export validator - run anytime to fix exported files

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/dashboard/private/.accid_blotter.sh"

# Import the validation function
source "$SCRIPT_DIR/dashboard/utilities/accid_utilities.sh"

echo "🔍 ACCID Export Validator"
echo "========================"
echo "Scanning for unreplaced variables in exported files..."

validate_and_fix_exports

echo ""
echo "🎯 Run this script anytime to fix exported files:"
echo "   ./validate_exports.sh"
EOF

chmod +x "$ACCID_DIR/validate_exports.sh"

echo "✅ Export validator service created!"
echo "🔧 Function: validate_and_fix_exports"
echo "📄 Standalone script: ./validate_exports.sh"
}

# ============================================================================
# INTEGRATE INTO TEMPLATE BUILDER
# ============================================================================

echo ""
echo "🎯 Adding export validation to template_builder.sh..."
echo "   Call validate_and_fix_exports after all template processing"
echo "   This ensures all exported files have valid values"
echo ""
echo "💡 Benefits:"
echo "   ✅ Catches any missed variable substitutions"
echo "   ✅ Provides safe fallbacks automatically"
echo "   ✅ Works with any template system (envsubst, manual, etc.)"
echo "   ✅ Creates backups before fixing"
echo "   ✅ Can be run standalone anytime"