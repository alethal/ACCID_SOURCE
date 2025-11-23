# ============================================================================
# SSH KEY GENERATION (add this before your SSH config section)
# ============================================================================

echo "🔑 Generating SSH keys for ACCID deployment..."

# Create SSH keys directory if it doesn't exist
mkdir -p "$HOME/.ssh"
mkdir -p "$SSH_DIR"

generate_ssh_key() {
    local key_name="$1"
    local key_path="$HOME/.ssh/$key_name"
    local comment="$2"

    if [[ -f "$key_path" ]]; then
        echo "⏭️  SSH key already exists: $key_name"
        return 0
    fi

    echo "🔨 Generating SSH key: $key_name"

    # Generate key with no passphrase for automation
    ssh-keygen -t ed25519 -f "$key_path" -N "" -C "$comment" -q

    if [[ $? -eq 0 ]]; then
        echo "✅ Generated: $key_name"

        # Set proper permissions
        chmod 600 "$key_path"
        chmod 644 "$key_path.pub"

        # Copy to project SSH directory for backup
        cp "$key_path" "$SSH_DIR/"
        cp "$key_path.pub" "$SSH_DIR/"

        # Display public key for easy copying
        echo "📋 Public key for $key_name:"
        echo "   $(cat "$key_path.pub")"
        echo ""

        return 0
    else
        echo "❌ Failed to generate: $key_name"
        return 1
    fi
}

# Generate keys based on project configuration
echo "🔑 Generating project SSH keys..."

# Always generate GitLab key
generate_ssh_key "accid_${DEV_PROJECT}_gitlab" "${USER}@${HOSTNAME}-accid-gitlab"

# Generate staging key if staging is configured
if [[ "$STAGING_CHOSEN" == "true" ]] && [[ -n "$STAGING_SERVER" ]]; then
    generate_ssh_key "accid_${DEV_PROJECT}_staging" "${USER}@${HOSTNAME}-accid-staging"
fi

# Generate production key if production is configured
if [[ "$PROD_CHOSEN" == "true" ]] && [[ -n "$PROD_SERVER" ]]; then
    generate_ssh_key "accid_${DEV_PROJECT}_production" "${USER}@${HOSTNAME}-accid-production"
fi

# Generate a master ACCID key for general use
generate_ssh_key "accid_master" "${USER}@${HOSTNAME}-accid-master"

echo "🎯 SSH Key Summary:"
echo "=================="
echo "📁 Keys stored in: $HOME/.ssh/"
echo "📁 Backups in: $SSH_DIR"
echo "🔧 Configuration: $HOME/.ssh/accid_config"
echo ""
echo "📋 Next Steps:"
echo "   1. Add public keys to your repositories/servers"
echo "   2. Test connections with: ssh -T git@gitlab.com"
echo "   3. Deploy using generated CI/CD configurations"
echo ""

# Create a key management script for later use
cat > "$SSH_DIR/manage_keys.sh" << 'EOF'
#!/bin/bash
echo "🔑 ACCID SSH Key Management"
echo "=========================="
echo "Available commands:"
echo "  list    - List all ACCID SSH keys"
echo "  show    - Show public keys for copying"
echo "  test    - Test connections to configured servers"
echo "  backup  - Backup all keys to project directory"

case "$1" in
    "list")
        echo "🔑 ACCID SSH Keys:"
        ls -la ~/.ssh/accid_* 2>/dev/null || echo "No ACCID keys found"
        ;;
    "show")
        echo "📋 Public Keys (copy these to your servers):"
        for key in ~/.ssh/accid_*.pub; do
            if [[ -f "$key" ]]; then
                echo "$(basename "$key"):"
                cat "$key"
                echo ""
            fi
        done
        ;;
    "test")
        echo "🧪 Testing SSH connections..."
        ssh -T git@gitlab.com
        ;;
    "backup")
        echo "💾 Backing up SSH keys..."
        cp ~/.ssh/accid_* "$SSH_DIR/" 2>/dev/null
        echo "✅ Keys backed up to $SSH_DIR"
        ;;
    *)
        echo "Usage: $0 {list|show|test|backup}"
        ;;
esac
EOF

chmod +x "$SSH_DIR/manage_keys.sh"
echo "✅ Created key management script: $SSH_DIR/manage_keys.sh"


Pasted content
4.56 KB •146 lines
•
Formatting may be inconsistent from source



# ============================================================================
# 2. LOAD ACCID BLOTTER CONFIGURATION
# ============================================================================

echo "🎨 A.C.C.I.D. Template Engine Starting..."
echo "========================================"

# Load ACCID Blotter configuration
BLOTTER_FILE="$ACCID_DIR/dashboard/private/.accid_blotter.sh"
DEMO_BLOTTER_FILE="$ACCID_DIR/dashboard/private/.demo_blotter.sh"

# Check for demo mode by looking for demo blotter OR demo mode file
if [[ -f "$ACCID_DIR/dashboard/private/.demo_blotter.sh" ]] || [[ -f "$ACCID_DIR/.demo_mode" ]]; then
    BLOTTER_FILE="$ACCID_DIR/dashboard/private/.demo_blotter.sh"
    IS_DEMO_RUN=true
    export DEMO_PROJECT="true"  # Set this for announcements!
    echo "🎬 Demo mode detected"
else
    BLOTTER_FILE="$ACCID_DIR/dashboard/private/.accid_blotter.sh"
    IS_DEMO_RUN=false
    export DEMO_PROJECT="false"  # Set this for announcements!
    echo "🏭 Production mode"
fi

if [[ ! -f "$BLOTTER_FILE" ]]; then
    echo -e "${RED}❌ ACCID Blotter not found: $BLOTTER_FILE${NC}"
    echo "🔧 Run setup_accid_script.sh first to create configuration!"
    exit 1
fi

echo "📖 Loading ACCID Blotter configuration..."
source "$BLOTTER_FILE"
echo -e "${GREEN}✅ Configuration loaded from blotter${NC}"



# ============================================================================
# 6. SSH CONFIG INTEGRATION - INCLUDE APPROACH
# ============================================================================

echo "🔧 Setting up SSH config with Include approach..."

SSH_CONFIG="$HOME/.ssh/config"
ACCID_SSH_CONFIG="$HOME/.ssh/accid_config"

# ============================================================================
# CREATE CONSOLIDATED ACCID SSH CONFIG
# ============================================================================

echo "📝 Creating consolidated ACCID SSH config..."

# Remove old ACCID config and create fresh one
rm -f "$ACCID_SSH_CONFIG"

cat > "$ACCID_SSH_CONFIG" << EOF
# ============================================================================
# ACCID SSH Configuration - Generated $(date)
# Project: $DEV_PROJECT
# ============================================================================

EOF

# Add GitLab config if it exists
if [[ -f "$PRIVATE_DIR/ssh_config_gitlab" ]]; then
    cat "$PRIVATE_DIR/ssh_config_gitlab" >> "$ACCID_SSH_CONFIG"
    echo "" >> "$ACCID_SSH_CONFIG"
fi

# Add staging config if it exists
if [[ -f "$PRIVATE_DIR/ssh_config_staging" ]]; then
    cat "$PRIVATE_DIR/ssh_config_staging" >> "$ACCID_SSH_CONFIG"
    echo "" >> "$ACCID_SSH_CONFIG"
fi

# Add production config if it exists
if [[ -f "$PRIVATE_DIR/ssh_config_production" ]]; then
    cat "$PRIVATE_DIR/ssh_config_production" >> "$ACCID_SSH_CONFIG"
    echo "" >> "$ACCID_SSH_CONFIG"
fi

chmod 600 "$ACCID_SSH_CONFIG"

# ============================================================================
# ADD INCLUDE DIRECTIVE TO MAIN SSH CONFIG
# ============================================================================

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
# SET PROPER PERMISSIONS ON ALL SSH FILES
# ============================================================================

# Set permissions on SSH config files
chmod 600 "$ACCID_SSH_CONFIG" 2>/dev/null || true
chmod 600 "$SSH_CONFIG" 2>/dev/null || true

# Set permissions on SSH keys in SSH_DIR
if [[ -d "$SSH_DIR" ]]; then
    find "$SSH_DIR" -type f -name "*" -exec chmod 600 {} \; 2>/dev/null || true
    echo "✅ Set SSH key permissions (600) for all files in $SSH_DIR"
fi

echo -e "${GREEN}✅ SSH config updated with Include approach - no duplicates!${NC}"
echo -e "${GREEN}✅ All SSH files have proper permissions (600)${NC}"



