#!/bin/bash
# Master watcher - watches ALL projects from one process

while true; do
    if [[ -f "$ACCID_DIR/dashboard/private/watch_projects.txt" ]]; then
        while read -r project; do
            [[ -z "$project" ]] && continue

            DIST_DIR="$ACCID_DIR/$project/dist"
            PREVIEW_DIR="$ACCID_DIR/${project}-built-in-preview"

            if [[ -d "$DIST_DIR" ]] && [[ "$DIST_DIR" -nt "$PREVIEW_DIR/index.html" ]]; then
                echo "🔄 Updating preview for $project..."
                "$ACCID_DIR/dashboard/private/build-any-project.sh" "$project"
            fi
        done < "$ACCID_DIR/dashboard/private/watch_projects.txt"
    fi
    sleep 3
done