#!/bin/bash
echo "🔄 ACCID Project Restore Script"
echo "=============================="

# Read manifest
source ./.accid_manifest

echo "📋 Restoring project: $PROJECT_NAME"
echo "📅 Backup date: $BACKUP_DATE"
echo "🎯 Project type: $PROJECT_TYPE"

# Restore SSH keys
if [[ -d ".accid_keys" ]]; then
    echo "🔑 Restoring SSH keys..."
    mkdir -p ~/.ssh
    cp .accid_keys/* ~/.ssh/ 2>/dev/null || true
    chmod 600 ~/.ssh/accid_*
    echo "✅ SSH keys restored"
fi

# Restore SSH config
if [[ -f ".accid_ssh/accid_config" ]]; then
    echo "🔧 Restoring SSH config..."
    cp .accid_ssh/accid_config ~/.ssh/accid_config

    # Add Include directive if missing
    if ! grep -q "Include.*accid_config" ~/.ssh/config 2>/dev/null; then
        echo -e "Include ~/.ssh/accid_config\n$(cat ~/.ssh/config 2>/dev/null)" > ~/.ssh/config
        echo "✅ Added SSH Include directive"
    fi
fi

# Setup project in current ACCID installation
echo "📁 Setting up project in current ACCID..."
CURRENT_ACCID_DIR=$(pwd | sed 's|/[^/]*$||')  # Parent directory

# Copy blotter to current ACCID private directory
if [[ -f ".accid_blotter.json" ]]; then
    mkdir -p "$CURRENT_ACCID_DIR/dashboard/private"
    cp .accid_blotter.json "$CURRENT_ACCID_DIR/dashboard/private/.accid_blotter.json"
    echo "✅ Restored project configuration"
fi

echo ""
echo "🎉 Project restore complete!"
echo "📍 Project location: $(pwd)"
echo "🚀 Run template builder to activate project"
echo ""
