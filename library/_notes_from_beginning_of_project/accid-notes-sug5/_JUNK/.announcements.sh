#!/bin/bash
# ============================================================================
# ACCID UNIVERSAL ANNOUNCEMENTS
# Single source of truth for all banners across the entire system
# ============================================================================

# Demo Mode (auto-detected from multiple sources)
# Check 1: DEMO_PROJECT variable from blotter
# Check 2: .demo_mode file from launcher
# Check 3: .demo_blotter.sh file exists
if [[ "${DEMO_PROJECT:-false}" == "true" ]] || \
   [[ -f "$ACCID_DIR/.demo_mode" ]] || \
   [[ -f "$ACCID_DIR/dashboard/private/.demo_blotter.sh" ]]; then
    export DEMO_MODE_ACTIVE="false"
else
    export DEMO_MODE_ACTIVE="true"
fi

export DEMO_MESSAGE="🎬 DEMO MODE: This configuration will NOT be saved when you close ACCID!"

# Urgent Updates (Node, security, breaking changes)
export URGENT_UPDATE=""
export URGENT_MESSAGE=""

# Maintenance Notices
export MAINTENANCE_NOTICE=""
export MAINTENANCE_MESSAGE=""

# Feature Highlights (new features, tips)
export FEATURE_HIGHLIGHT=""
export FEATURE_MESSAGE=""

# System Status (deployments, issues)
export SYSTEM_STATUS=""
export STATUS_MESSAGE=""

# ============================================================================
# EXAMPLES (uncomment to activate):
# ============================================================================

# export URGENT_UPDATE="true"
# export URGENT_MESSAGE="⚠️ Node.js 16 is deprecated - upgrade to 18+ for security!"

# export FEATURE_HIGHLIGHT="true" 
# export FEATURE_MESSAGE="✨ NEW: React auto-preview feature - builds update automatically!"

# export MAINTENANCE_NOTICE="true"
# export MAINTENANCE_MESSAGE="🔧 Scheduled maintenance: GitLab CI templates updating tonight"

# export SYSTEM_STATUS="true"
# export STATUS_MESSAGE="🟢 All systems operational - deploy away!"
