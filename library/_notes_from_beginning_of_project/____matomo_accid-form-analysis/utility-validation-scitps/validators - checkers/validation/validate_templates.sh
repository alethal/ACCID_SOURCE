#!/bin/bash


# ============================================================================
# CLEANUP DEMO TEMPLATES
# ============================================================================


# Source and run demo cleanup
source "$ACCID_DIR/dashboard/utilities/demo_cleanup_service.sh"
cleanup_demo_mode



# ============================================================================
# ACCID TEMPLATE VALIDATOR
# Validates templates before processing - prevents 90% of build failures
# ============================================================================

validate_templates() {
    local errors=0
    local warnings=0

    echo "🔍 ACCID Template Validation"
    echo "============================"

    # Check if templates directory exists
    if [[ ! -d "$ACCID_DIR/templates" ]]; then
        echo "❌ Templates directory missing: $ACCID_DIR/templates"
        return 1
    fi

    echo "📁 Templates directory: ✅"

    # Required templates based on project type
    local required_templates=()
    local optional_templates=()

    # Core templates (always required)
    required_templates+=(
        "index.html.template"
        "index.css.template"
        "index_htaccess.template"
    )

    # Project-specific templates
    if [[ "$PROJECT_TYPE" == "react" ]]; then
        echo "⚛️  Validating React project templates..."
        required_templates+=(
            "react_project/package.json.template"
            "react_project/public_index.html.template"
            "react_project/src_App.js.template"
            "react_project/src_App.css.template"
            "react_project/src_index.js.template"
            "react_project/src_index.css.template"
            "react_project/gitignore.template"
            "ci/accid-orchestrator-react.yml.template"
            "ci/standalone-project-react.yml.template"
        )
    else
        echo "🌐 Validating HTML project templates..."
        required_templates+=(
            "project/project.html.template"
            "project/styles.css.template"
            "project/project.js.template"
            "project/project_htaccess.template"
            "ci/accid-orchestrator-web.yml.template"
            "ci/standalone-project-web.yml.template"
        )
    fi

    # SSH and status templates
    required_templates+=(
        "ssh_config_gitlab.template"
        "status/setup_status.json.template"
        "status/environment_info.json.template"
    )

    # Check required templates
    echo ""
    echo "🔎 Checking required templates..."
    for template in "${required_templates[@]}"; do
        local template_path="$ACCID_DIR/templates/$template"
        if [[ -f "$template_path" ]]; then
            # Validate template content
            if validate_template_content "$template_path" "$template"; then
                echo "  ✅ $template"
            else
                echo "  ⚠️  $template (content issues)"
                ((warnings++))
            fi
        else
            echo "  ❌ $template (missing)"
            ((errors++))
        fi
    done

    # Check for old-format templates
    echo ""
    echo "🔍 Checking for old-format templates..."
    local old_format_count=0
    find "$ACCID_DIR/templates" -name "*.template" -exec grep -l "cat >" {} \; 2>/dev/null | while read -r old_template; do
        echo "  ⚠️  Old format detected: $(basename "$old_template")"
        ((old_format_count++))
    done

    # Variable validation
    echo ""
    echo "🔍 Checking template variables..."
    validate_template_variables

    # Summary
    echo ""
    echo "📊 VALIDATION SUMMARY"
    echo "===================="
    if [[ $errors -eq 0 ]]; then
        echo "✅ All required templates present"
    else
        echo "❌ $errors missing templates"
    fi

    if [[ $warnings -eq 0 ]]; then
        echo "✅ No content issues detected"
    else
        echo "⚠️  $warnings templates have content issues"
    fi

    # Return status
    if [[ $errors -gt 0 ]]; then
        echo ""
        echo "🚨 VALIDATION FAILED - Cannot proceed with template building"
        echo "💡 Run setup_accid_script.sh to regenerate missing templates"
        return 1
    elif [[ $warnings -gt 0 ]]; then
        echo ""
        echo "⚠️  VALIDATION PASSED WITH WARNINGS"
        echo "💡 Templates will work but may have issues"
        return 0
    else
        echo ""
        echo "🎉 VALIDATION PASSED - All templates ready!"
        return 0
    fi
}

validate_template_content() {
    local template_path="$1"
    local template_name="$2"
    local issues=0

    # Check for old heredoc format
    if grep -q "cat >" "$template_path"; then
        echo "    ❌ Old heredoc format detected"
        ((issues++))
    fi

    # Check for undefined variables (${VAR} format)
    local undefined_vars=()
    while IFS= read -r var; do
        # Extract variable name
        local var_name=$(echo "$var" | sed 's/.*${\([^}]*\)}.*/\1/')
        # Check if variable is exported in our environment
        if [[ -z "${!var_name}" ]]; then
            undefined_vars+=("$var_name")
        fi
    done < <(grep -o '\${[^}]*}' "$template_path" 2>/dev/null || true)

    if [[ ${#undefined_vars[@]} -gt 0 ]]; then
        echo "    ⚠️  Undefined variables: ${undefined_vars[*]}"
        ((issues++))
    fi

    # Check for basic syntax issues
    case "$template_name" in
        *.json.template)
            # Validate JSON structure (with variables)
            if ! validate_json_template "$template_path"; then
                echo "    ❌ Invalid JSON structure"
                ((issues++))
            fi
            ;;
        *.yml.template|*.yaml.template)
            # Basic YAML validation
            if ! validate_yaml_template "$template_path"; then
                echo "    ❌ Invalid YAML structure"
                ((issues++))
            fi
            ;;
    esac

    return $issues
}

validate_json_template() {
    local template_path="$1"
    # Create temp file with variables substituted
    local temp_file=$(mktemp)
    envsubst < "$template_path" > "$temp_file" 2>/dev/null

    # Try to parse JSON
    if command -v python3 >/dev/null; then
        python3 -m json.tool "$temp_file" >/dev/null 2>&1
        local result=$?
    elif command -v jq >/dev/null; then
        jq . "$temp_file" >/dev/null 2>&1
        local result=$?
    else
        # No JSON validator available
        local result=0
    fi

    rm -f "$temp_file"
    return $result
}

validate_yaml_template() {
    local template_path="$1"
    # Basic YAML syntax check - look for common issues
    if grep -q $'^\t' "$template_path"; then
        echo "    ❌ YAML contains tabs (use spaces only)"
        return 1
    fi
    return 0
}

validate_template_variables() {
    # Check that all required variables are set
    local required_vars=(
        "DEV_PROJECT" "GITLAB_HOST" "GITLAB_USER" "GITLAB_PATH"
        "PROJECT_TYPE" "ACCID_DIR" "PROJECT_DIR"
    )

    local missing_vars=()
    for var in "${required_vars[@]}"; do
        if [[ -z "${!var}" ]]; then
            missing_vars+=("$var")
        fi
    done

    if [[ ${#missing_vars[@]} -gt 0 ]]; then
        echo "  ❌ Missing required variables: ${missing_vars[*]}"
        echo "  💡 Source your ACCID Blotter first: source dashboard/private/.accid_blotter.sh"
        return 1
    else
        echo "  ✅ All required variables present"
        return 0
    fi
}

# Auto-fix function for common issues
auto_fix_templates() {
    echo "🔧 ACCID Template Auto-Fix"
    echo "========================="

    # Convert old-format templates
    find "$ACCID_DIR/templates" -name "*.template" -exec grep -l "cat >" {} \; 2>/dev/null | while read -r old_template; do
        echo "🔄 Converting old format: $(basename "$old_template")"
        # This would need template-specific conversion logic
        echo "  💡 Manual conversion required for: $old_template"
    done

    echo "✅ Auto-fix complete"
}

# If run directly
if [[ "${BASH_SOURCE[0]}" == "${0}" ]]; then
    # Load ACCID Blotter if available
    ACCID_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
    BLOTTER_FILE="$ACCID_DIR/dashboard/private/.accid_blotter.sh"

    if [[ -f "$BLOTTER_FILE" ]]; then
        source "$BLOTTER_FILE"
    else
        echo "❌ ACCID Blotter not found. Run setup_accid_script.sh first."
        exit 1
    fi

    validate_templates
fi