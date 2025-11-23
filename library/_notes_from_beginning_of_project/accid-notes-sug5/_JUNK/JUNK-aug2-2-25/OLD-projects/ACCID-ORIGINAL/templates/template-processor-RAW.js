process_template_with_includes() {
    local template_file="$1"
    local output_file="$2"

    echo "🔨 Processing: $template_file"

    # Create temp file for processing
    temp_file="/tmp/template_with_includes_$$"

    # Process includes first
    while IFS= read -r line; do
        if [[ "$line" =~ \$\{TEMPLATE_INCLUDE:([^}]+)\} ]]; then
            include_path="${BASH_REMATCH[1]}"
            include_file="$ACCID_DIR/templates/$include_path"

            if [[ -f "$include_file" ]]; then
                echo "  📎 Including: $include_path"
                cat "$include_file" >> "$temp_file"
                echo "" >> "$temp_file"  # Add spacing
            else
                echo "  ❌ Include not found: $include_path"
                echo "<!-- MISSING: $include_path -->" >> "$temp_file"
            fi
        else
            echo "$line" >> "$temp_file"
        fi
    done < "$ACCID_DIR/templates/$template_file"

    # Then process variables
    envsubst < "$temp_file" > "$output_file"

    # Cleanup
    rm -f "$temp_file"

    echo "✅ Built: $output_file"
}