# Fix the SSH Key content variables section in template_builder.sh
# Replace lines ~180-220 with this safer approach:

# SSH Key content variables (read from status files - MORE RELIABLE)
echo "🔑 Reading SSH key content from status files..."

# Read key content more safely with error checking
read_key_content() {
    local key_file="$1"
    local var_name="$2"

    if [[ -f "$ACCID_DIR/status/$key_file" ]] && [[ -s "$ACCID_DIR/status/$key_file" ]]; then
        local content=$(cat "$ACCID_DIR/status/$key_file")
        if [[ -n "$content" ]]; then
            # Escape special characters for sed
            content=$(echo "$content" | sed 's/[[\.*^$()+?{|]/\\&/g')
            sed -i.bak "s|${${var_name}}|$content|g" "$output_file"
            echo "✅ Applied $var_name"
        else
            echo "⚠️ $key_file exists but is empty"
            sed -i.bak "s|${${var_name}}|<!-- Key file empty -->|g" "$output_file"
        fi
    else
        echo "⚠️ $key_file not found, using placeholder"
        sed -i.bak "s|${${var_name}}|<!-- Key not generated yet -->|g" "$output_file"
    fi
}

# In the build_from_template function, replace the SSH key section with:
if [[ "$output_file" == *".html"* ]] || [[ "$output_file" == *".txt"* ]]; then
    echo "🔑 Processing SSH keys for $output_file..."

    # Read all key files
    read_key_content "personal_key.txt" "PERSONAL_KEY_CONTENT"
    read_key_content "dev_personal_key.txt" "DEV_PERSONAL_KEY_CONTENT"
    read_key_content "dev_deploy_key.txt" "DEV_DEPLOY_KEY_CONTENT"
    read_key_content "staging_personal_