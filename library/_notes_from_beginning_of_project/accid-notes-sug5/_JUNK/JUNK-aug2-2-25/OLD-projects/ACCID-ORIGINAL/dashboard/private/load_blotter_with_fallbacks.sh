#!/bin/bash
# Smart blotter loader - user config with template fallbacks

load_accid_config() {
    # First, load template defaultsz2
    if [[ -f "$(dirname "$0")/.accid_blotter_template.sh" ]]; then
        source "$(dirname "$0")/.accid_blotter_template.sh"
    fi

    # Then, load user config (overrides defaults where provided)
    if [[ -f "$(dirname "$0")/.accid_blotter.sh" ]]; then
        source "$(dirname "$0")/.accid_blotter.sh"
    fi

    echo "✅ ACCID config loaded with safe fallbacks"
}

# Load the configuration
load_accid_config
