#!/bin/bash
# ============================================================================
# SIMPLE DEMO CLEANUP - JUST DELETE AND REFRESH
# No more complex moving - just clean slate every time
# ============================================================================

cleanup_demo_mode() {
    local accid_dir="${1:-$ACCID_DIR}"

    echo "🧹 Simple demo cleanup (delete and refresh)..."

    # STEP 1: Delete ALL demo folders (including nested ones)
    echo "🗑️ Removing ALL demo projects..."
    find "$accid_dir" -maxdepth 1 -name "demo-*" -type d -exec rm -rf {} + 2>/dev/null || true

    # STEP 2: Delete ALL demo SSH keys
    echo "🔑 Removing ALL demo SSH keys..."
    rm -f ~/.ssh/demo_* 2>/dev/null || true

    console_log{ "pwd: $(pwd)"};


    # STEP 3: Delete ALL demo config files
    echo "📄 Removing ALL demo configs..."
    rm -f "$accid_dir/dashboard/private/.accid_demo_blotter.json" 2>/dev/null || true
    rm -f "$accid_dir/dashboard/private/.demo_blotter.sh" 2>/dev/null || true
    rm -f "$accid_dir/dashboard/private/.demo_blotter.json" 2>/dev/null || true

    # STEP 4: Copy fresh demo template (if it exists)
    if [[ -f "$accid_dir/dashboard/private/.accid_demo_blotter_template.json" ]]; then
        echo "📋 Copying fresh demo template..."
        cp "$accid_dir/dashboard/private/.accid_demo_blotter_template.json" \
           "$accid_dir/dashboard/private/.accid_demo_blotter.json"
        echo "✅ Fresh demo config ready"
    else
        echo "ℹ️  No demo template found - demo will use form defaults"
    fi

    # STEP 5: Remove demo flag (will be set again if user chooses demo)
    rm -f "$accid_dir/.demo_mode" 2>/dev/null || true

    echo "✅ Demo cleanup complete - fresh slate ready"
    return 0
}

# If run directly, execute cleanup
if [[ "${BASH_SOURCE[0]}" == "${0}" ]]; then
    cleanup_demo_mode "$@"
fi