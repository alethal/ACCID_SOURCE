#!/bin/bash
# Auto-update built-in preview when /dist changes
DIST_DIR="$PROJECT_DIR/dist"
PREVIEW_DIR="$ACCID_DIR/${DEV_PROJECT}-built-in-preview"

while true; do
    if [[ -d "$DIST_DIR" ]] && [[ "$DIST_DIR" -nt "$PREVIEW_DIR/index.html" ]]; then
        echo "🔄 Updating built-in preview for ${DEV_PROJECT}..."
        "$ACCID_DIR/dashboard/private/build-any-project.sh" "$DEV_PROJECT"
        echo "✅ Preview updated!"
    fi
    sleep 3
done
