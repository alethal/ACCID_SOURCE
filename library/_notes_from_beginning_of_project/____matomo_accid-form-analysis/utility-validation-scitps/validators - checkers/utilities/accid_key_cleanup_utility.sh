#!/bin/bash

# 🧹 ACCID Key Cleanup Utility
# Safely removes or backs up ACCID-generated SSH keys for fresh testing

echo "🧹 ACCID Key Cleanup Utility"
echo "============================"
echo ""

# Check if any ACCID keys exist
ACCID_KEYS=$(ls ~/.ssh/accid_* 2>/dev/null | wc -l)

if [ "$ACCID_KEYS" -eq 0 ]; then
    echo "✅ No ACCID keys found - you're already clean!"
    exit 0
fi

echo "🔍 Found $ACCID_KEYS ACCID key files in ~/.ssh/"
echo ""
echo "📋 Current ACCID keys:"
ls -la ~/.ssh/accid_* 2>/dev/null | awk '{print "   " $9 " (" $5 " bytes, " $6 " " $7 " " $8 ")"}'
echo ""

# Show SSH config entries
ACCID_SSH_ENTRIES=$(grep -c "Host.*accid" ~/.ssh/config 2>/dev/null || echo "0")
if [ "$ACCID_SSH_ENTRIES" -gt 0 ]; then
    echo "🔧 Found $ACCID_SSH_ENTRIES ACCID entries in SSH config"
    echo ""
fi

# Check deploy user keys
DEPLOY_KEYS=""
if id "deploy" &>/dev/null; then
    DEPLOY_HOME=$(eval echo ~deploy)
    if [ -f "$DEPLOY_HOME/.ssh/authorized_keys" ]; then
        DEPLOY_ACCID_KEYS=$(grep -c "A.C.C.I.D." "$DEPLOY_HOME/.ssh/authorized_keys" 2>/dev/null || echo "0")
        if [ "$DEPLOY_ACCID_KEYS" -gt 0 ]; then
            echo "👤 Found $DEPLOY_ACCID_KEYS ACCID keys in deploy user authorized_keys"
            DEPLOY_KEYS="true"
        fi
    fi
fi

echo ""
echo "🤔 What would you like to do?"
echo "   [1] BACKUP and remove all ACCID keys (recommended for testing)"
echo "   [2] Remove all ACCID keys permanently (no backup)"
echo "   [3] Show me what would be removed (dry run)"
echo "   [4] Keep existing keys (exit without changes)"
echo ""
read -p "Your choice (1-4): " CHOICE

case $CHOICE in
    1)
        # BACKUP APPROACH
        BACKUP_DIR="$HOME/.accid_key_backups/backup_$(date +%Y%m%d_%H%M%S)"
        mkdir -p "$BACKUP_DIR"

        echo ""
        echo "📦 Creating backup in: $BACKUP_DIR"

        # Backup SSH keys
        if [ "$ACCID_KEYS" -gt 0 ]; then
            cp ~/.ssh/accid_* "$BACKUP_DIR/" 2>/dev/null
            echo "✅ SSH keys backed up"
        fi

        # Backup SSH config
        if [ "$ACCID_SSH_ENTRIES" -gt 0 ]; then
            cp ~/.ssh/config "$BACKUP_DIR/ssh_config_backup"
            echo "✅ SSH config backed up"
        fi

        # Backup deploy user keys
        if [ "$DEPLOY_KEYS" == "true" ]; then
            sudo cp "$DEPLOY_HOME/.ssh/authorized_keys" "$BACKUP_DIR/deploy_authorized_keys_backup" 2>/dev/null || true
            echo "✅ Deploy authorized_keys backed up"
        fi

        echo ""
        echo "🗑️ Removing ACCID keys..."

        # Remove SSH keys
        rm -f ~/.ssh/accid_*
        echo "✅ ACCID SSH keys removed"

        # Remove SSH config entries
        if [ -f ~/.ssh/config ] && [ "$ACCID_SSH_ENTRIES" -gt 0 ]; then
            # Remove ACCID entries from SSH config
            sed -i.bak '/Host.*accid/,/^$/d' ~/.ssh/config 2>/dev/null || true
            echo "✅ ACCID SSH config entries removed"
        fi

        # Remove deploy user keys
        if [ "$DEPLOY_KEYS" == "true" ]; then
            sudo sed -i.bak '/A\.C\.C\.I\.D\./d' "$DEPLOY_HOME/.ssh/authorized_keys" 2>/dev/null || true
            echo "✅ ACCID keys removed from deploy user"
        fi

        echo ""
        echo "🎉 Cleanup complete!"
        echo "📦 Backup location: $BACKUP_DIR"
        echo ""
        echo "🔄 To restore later:"
        echo "   cp $BACKUP_DIR/accid_* ~/.ssh/"
        echo "   cp $BACKUP_DIR/ssh_config_backup ~/.ssh/config"
        echo "   sudo cp $BACKUP_DIR/deploy_authorized_keys_backup $DEPLOY_HOME/.ssh/authorized_keys"
        ;;

    2)
        # PERMANENT REMOVAL
        echo ""
        echo "⚠️  This will PERMANENTLY delete all ACCID keys!"
        read -p "Are you absolutely sure? (type 'DELETE' to confirm): " CONFIRM

        if [ "$CONFIRM" != "DELETE" ]; then
            echo "❌ Confirmation failed. Exiting without changes."
            exit 1
        fi

        echo ""
        echo "🗑️ Permanently removing ACCID keys..."

        # Remove everything
        rm -f ~/.ssh/accid_*
        if [ -f ~/.ssh/config ] && [ "$ACCID_SSH_ENTRIES" -gt 0 ]; then
            sed -i.bak '/Host.*accid/,/^$/d' ~/.ssh/config 2>/dev/null || true
        fi
        if [ "$DEPLOY_KEYS" == "true" ]; then
            sudo sed -i.bak '/A\.C\.C\.I\.D\./d' "$DEPLOY_HOME/.ssh/authorized_keys" 2>/dev/null || true
        fi

        echo "✅ All ACCID keys permanently removed"
        ;;

    3)
        # DRY RUN
        echo ""
        echo "🔍 DRY RUN - What would be removed:"
        echo ""
        echo "📁 SSH Keys that would be removed:"
        ls -la ~/.ssh/accid_* 2>/dev/null | awk '{print "   ❌ " $9}'

        if [ "$ACCID_SSH_ENTRIES" -gt 0 ]; then
            echo ""
            echo "⚙️ SSH Config entries that would be removed:"
            grep -n "Host.*accid" ~/.ssh/config 2>/dev/null | awk '{print "   ❌ Line " $1}'
        fi

        if [ "$DEPLOY_KEYS" == "true" ]; then
            echo ""
            echo "👤 Deploy user keys that would be removed:"
            grep -n "A\.C\.C\.I\.D\." "$DEPLOY_HOME/.ssh/authorized_keys" 2>/dev/null | awk '{print "   ❌ Line " $1}'
        fi

        echo ""
        echo "💡 No changes made. Run again with option 1 or 2 to actually remove keys."
        ;;

    4)
        echo ""
        echo "✅ No changes made. Existing keys preserved."
        echo ""
        echo "💡 For a truly clean test, you might want to:"
        echo "   - Use different project names"
        echo "   - Or backup and remove keys before testing"
        ;;

    *)
        echo "❌ Invalid choice. Exiting without changes."
        exit 1
        ;;
esac

echo ""
echo "🚀 Ready for fresh ACCID setup!"