#!/bin/bash

# A.C.C.I.D. Apache Configuration Backup Script
# =============================================
# Backs up all Apache configuration files on macOS

set -e

# Configuration
BACKUP_DIR="./backups/apache_config_backup_$(date +%Y%m%d_%H%M%S)"
TIMESTAMP=$(date +"%Y-%m-%d %H:%M:%S")

echo "🔧 A.C.C.I.D. Apache Configuration Backup"
echo "=========================================="
echo "📅 Timestamp: $TIMESTAMP"
echo "📁 Backup directory: $BACKUP_DIR"
echo ""

# Create backup directory
mkdir -p "$BACKUP_DIR"

# Function to backup a file/directory if it exists
backup_if_exists() {
    local source="$1"
    local dest_name="$2"
    
    if [ -e "$source" ]; then
        echo "✅ Backing up: $source"
        if [ -d "$source" ]; then
            cp -R "$source" "$BACKUP_DIR/$dest_name"
        else
            cp "$source" "$BACKUP_DIR/$dest_name"
        fi
    else
        echo "⚠️  Not found: $source"
    fi
}

echo "📦 Backing up Apache configuration files..."
echo ""

# Main Apache configuration
backup_if_exists "/etc/apache2/httpd.conf" "httpd.conf"

# Extra configurations directory
backup_if_exists "/etc/apache2/extra" "extra"

# User-specific configurations
backup_if_exists "/etc/apache2/users" "users"

# Other custom configurations
backup_if_exists "/etc/apache2/other" "other"

# Apache modules directory (for reference)
backup_if_exists "/etc/apache2/modules" "modules"

# Original configuration directory (if exists)
backup_if_exists "/etc/apache2/original" "original"

# Any existing backups
backup_if_exists "/etc/apache2/httpd.conf.backup"* "existing_backups"

echo ""
echo "📊 Current Apache Status:"
echo "========================="

# Check if Apache is running
if pgrep httpd > /dev/null; then
    echo "✅ Apache is running"
    echo "🔍 Processes: $(pgrep httpd | wc -l) httpd processes"
else
    echo "❌ Apache is not running"
fi

# Check Apache configuration syntax
echo ""
echo "🧪 Configuration Test:"
if sudo apachectl configtest 2>&1 | grep -q "Syntax OK"; then
    echo "✅ Apache configuration syntax is OK"
else
    echo "⚠️  Apache configuration has syntax issues:"
    sudo apachectl configtest 2>&1
fi

echo ""
echo "📋 Current Apache Settings:"
echo "==========================="

# Document current settings
{
    echo "# Apache Configuration Summary"
    echo "# Generated: $TIMESTAMP"
    echo "# System: $(uname -a)"
    echo ""
    
    echo "## Apache Version"
    httpd -v 2>/dev/null || echo "Apache version not available"
    echo ""
    
    echo "## Loaded Modules"
    httpd -M 2>/dev/null || echo "Module list not available"
    echo ""
    
    echo "## Current Configuration"
    if [ -f "/etc/apache2/httpd.conf" ]; then
        echo "### Main httpd.conf (non-comment lines):"
        grep -v '^#' /etc/apache2/httpd.conf | grep -v '^$'
    fi
    echo ""
    
    echo "## User Configurations"
    if [ -d "/etc/apache2/users" ]; then
        for conf in /etc/apache2/users/*.conf; do
            if [ -f "$conf" ]; then
                echo "### $(basename "$conf"):"
                cat "$conf"
                echo ""
            fi
        done
    fi
    
    echo "## Current Listening Ports"
    if command -v lsof >/dev/null; then
        lsof -i :80 -i :443 2>/dev/null || echo "No processes listening on ports 80/443"
    fi
    
} > "$BACKUP_DIR/apache_summary.txt"

echo "📄 Apache summary saved to: $BACKUP_DIR/apache_summary.txt"

# Create a restoration script
cat > "$BACKUP_DIR/restore_apache_config.sh" << 'EOF'
#!/bin/bash

# Apache Configuration Restoration Script
# =======================================
# Restores Apache configuration from this backup

set -e

BACKUP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "🔄 Restoring Apache Configuration"
echo "================================="
echo "📁 From backup: $BACKUP_DIR"
echo ""

# Function to restore a file/directory if backup exists
restore_if_exists() {
    local backup_name="$1"
    local target="$2"
    
    if [ -e "$BACKUP_DIR/$backup_name" ]; then
        echo "🔄 Restoring: $backup_name → $target"
        
        # Create backup of current file
        if [ -e "$target" ]; then
            sudo cp -R "$target" "${target}.pre-restore-backup.$(date +%Y%m%d_%H%M%S)"
        fi
        
        # Restore from backup
        sudo cp -R "$BACKUP_DIR/$backup_name" "$target"
    else
        echo "⚠️  Backup not found: $backup_name"
    fi
}

# Restore files
restore_if_exists "httpd.conf" "/etc/apache2/httpd.conf"
restore_if_exists "extra" "/etc/apache2/extra"
restore_if_exists "users" "/etc/apache2/users"
restore_if_exists "other" "/etc/apache2/other"

echo ""
echo "🧪 Testing restored configuration..."
if sudo apachectl configtest; then
    echo "✅ Configuration test passed"
    echo ""
    echo "🔄 Restarting Apache..."
    sudo apachectl restart
    echo "✅ Apache restarted successfully"
else
    echo "❌ Configuration test failed - please check manually"
fi

echo ""
echo "✅ Restoration complete!"
EOF

chmod +x "$BACKUP_DIR/restore_apache_config.sh"

echo ""
echo "🎉 Backup Complete!"
echo "=================="
echo "📁 Backup location: $BACKUP_DIR"
echo "📄 Summary: $BACKUP_DIR/apache_summary.txt"
echo "🔄 Restoration script: $BACKUP_DIR/restore_apache_config.sh"
echo ""
echo "💡 To restore this configuration later:"
echo "   cd '$BACKUP_DIR'"
echo "   sudo ./restore_apache_config.sh"
echo ""

# List backup contents
echo "📋 Backup Contents:"
echo "=================="
ls -la "$BACKUP_DIR"

echo ""
echo "✅ Apache configuration safely backed up!"