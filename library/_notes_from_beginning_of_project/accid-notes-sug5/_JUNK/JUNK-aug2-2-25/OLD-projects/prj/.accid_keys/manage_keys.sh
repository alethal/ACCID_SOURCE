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
