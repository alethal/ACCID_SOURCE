# ============================================================================
# SSH INCLUDE APPROACH - Keep ACCID completely separate
# ~/.ssh/config includes ~/.ssh/accid_config
# ============================================================================

echo "🔑 Setting up ACCID SSH with Include approach..."

SSH_CONFIG="$HOME/.ssh/config"
ACCID_SSH_CONFIG="$HOME/.ssh/accid_config"

# ============================================================================
# 1. CREATE FRESH ACCID CONFIG (completely separate file)
# ============================================================================

echo "📝 Creating ACCID SSH config file..."

# Remove old ACCID config and create fresh one
rm -f "$ACCID_SSH_CONFIG"

cat > "$ACCID_SSH_CONFIG" << EOF
# ============================================================================
# ACCID SSH Configuration - Generated $(date)
# Project: $DEV_PROJECT
# User: $(whoami)@$(hostname)
# ============================================================================

# GitLab Configuration for $DEV_PROJECT
Host $GITLAB_HOST
    HostName $GITLAB_HOST
    User git
    IdentityFile $DEV_PERSONAL_KEY_PATH
    IdentitiesOnly yes
    ConnectTimeout 10

EOF

echo "✅ Added GitLab SSH: $GITLAB_HOST"

# Add staging if configured
if [[ "$STAGING_CHOSEN" == "true" && "$STAGING_HOST" != "staging.example.com" ]]; then
    cat >> "$ACCID_SSH_CONFIG" << EOF
# ACCID Staging Server for $DEV_PROJECT
Host $STAGING_HOST
    HostName $STAGING_HOST
    User $STAGING_USER
    IdentityFile $STAGING_SERVER_KEY_PATH
    IdentitiesOnly yes
    ConnectTimeout 10

EOF
    echo "✅ Added Staging SSH: $STAGING_HOST"
fi

# Add production if configured
if [[ "$PROD_CHOSEN" == "true" && "$PROD_HOST" != "production.example.com" ]]; then
    cat >> "$ACCID_SSH_CONFIG" << EOF
# ACCID Production Server for $DEV_PROJECT
Host $PROD_HOST
    HostName $PROD_HOST
    User $PROD_USER
    IdentityFile $PROD_SERVER_KEY_PATH
    IdentitiesOnly yes
    ConnectTimeout 10

EOF
    echo "✅ Added Production SSH: $PROD_HOST"
fi

chmod 600 "$ACCID_SSH_CONFIG"

# ============================================================================
# 2. ADD INCLUDE TO USER'S SSH CONFIG (only once, safely)
# ============================================================================

echo "🔗 Setting up SSH Include directive..."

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
# 3. CREATE REMOVAL SCRIPT (for clean uninstall)
# ============================================================================

cat > "$ACCID_DIR/remove_accid_ssh.sh" << 'EOF'
#!/bin/bash
# Remove ACCID SSH configuration

SSH_CONFIG="$HOME/.ssh/config"
ACCID_SSH_CONFIG="$HOME/.ssh/accid_config"

echo "🧹 Removing ACCID SSH configuration..."

# Remove ACCID config file
if [[ -f "$ACCID_SSH_CONFIG" ]]; then
    rm "$ACCID_SSH_CONFIG"
    echo "✅ Removed ACCID SSH config file"
fi

# Remove Include directive from main SSH config
if [[ -f "$SSH_CONFIG" ]]; then
    # Backup first
    cp "$SSH_CONFIG" "$SSH_CONFIG.accid_removal_backup_$(date +%Y%m%d_%H%M%S)"

    # Remove ACCID Include lines
    sed -i.bak '/^# ACCID SSH Configuration Include$/,/^Include ~\/.ssh\/accid_config$/d' "$SSH_CONFIG" 2>/dev/null || true

    echo "✅ Removed ACCID Include from SSH config"
fi

echo "✅ ACCID SSH configuration completely removed"
echo "📁 Your original SSH config is preserved"
EOF

chmod +x "$ACCID_DIR/remove_accid_ssh.sh"

# ============================================================================
# 4. SHOW RESULTS
# ============================================================================

echo ""
echo "✅ ACCID SSH Include Setup Complete!"
echo "📁 ACCID SSH config: $ACCID_SSH_CONFIG"
echo "📁 Main SSH config: $SSH_CONFIG"
echo "🔗 Connection: SSH includes ACCID config automatically"
echo ""
echo "🎯 Available SSH connections:"
echo "   📦 GitLab: ssh git@$GITLAB_HOST"
[[ "$STAGING_CHOSEN" == "true" && "$STAGING_HOST" != "staging.example.com" ]] && echo "   🎭 Staging: ssh $STAGING_USER@$STAGING_HOST"
[[ "$PROD_CHOSEN" == "true" && "$PROD_HOST" != "production.example.com" ]] && echo "   🏭 Production: ssh $PROD_USER@$PROD_HOST"
echo ""
echo "💡 Benefits of Include approach:"
echo "   ✅ ACCID config completely separate from user's SSH config"
echo "   ✅ User's original SSH config untouched (except one Include line)"
echo "   ✅ Fresh ACCID config generated each run"
echo "   ✅ Easy removal: ./remove_accid_ssh.sh"
echo "   ✅ No blame for SSH issues - ACCID config is isolated"
echo "   ✅ Standard SSH behavior - no special flags needed"
echo ""
echo "🔧 Files created:"
echo "   • ~/.ssh/accid_config (ACCID SSH entries)"
echo "   • ./remove_accid_ssh.sh (clean removal script)"