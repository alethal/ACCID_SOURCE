#!/bin/bash

# A.C.C.I.D. Production Server Setup
# Run this script ON your production server to set up the deploy user

set -e

echo "🏭 A.C.C.I.D. Production Server Setup"
echo "====================================="

# Get current user and system info
CURRENT_USER=$(whoami)
if [[ "$OSTYPE" == "darwin"* ]]; then
    OS_TYPE="Darwin"
    DEPLOY_HOME="/Users/deploy"
else
    OS_TYPE="Linux"
    DEPLOY_HOME="/home/deploy"
fi

echo "👤 Current user: $CURRENT_USER"
echo "💻 OS: $OS_TYPE"
echo ""

# ⚠️ PRODUCTION WARNING
echo "🚨 PRODUCTION SERVER WARNING"
echo "============================"
echo "This script will create a deploy user on your PRODUCTION server."
echo "Make sure you understand the security implications."
echo ""
read -p "Are you sure you want to set up production deployment? (yes/no): " CONFIRM

if [[ "$CONFIRM" != "yes" ]]; then
    echo "❌ Setup cancelled"
    exit 0
fi

# ✅ 1. CHECK FOR SUDO ACCESS
echo "🔐 Checking sudo access..."
if ! sudo -n true 2>/dev/null; then
    echo "⚠️  This script requires sudo access to create the deploy user"
    echo "💡 You'll be prompted for your password"
fi

# ✅ 2. CHECK/CREATE DEPLOY USER
echo "🚇 Checking deploy user..."

if id "deploy" &>/dev/null; then
    echo "✅ Deploy user already exists"
    DEPLOY_EXISTS=true
else
    echo "📝 Creating deploy user..."

    if [[ "$OS_TYPE" == "Darwin" ]]; then
        # macOS user creation
        sudo dscl . -create /Users/deploy
        sudo dscl . -create /Users/deploy UserShell /bin/bash
        sudo dscl . -create /Users/deploy RealName "ACCID Deploy User"
        sudo dscl . -create /Users/deploy UniqueID 503
        sudo dscl . -create /Users/deploy PrimaryGroupID 20
        sudo dscl . -create /Users/deploy NFSHomeDirectory "$DEPLOY_HOME"
        sudo mkdir -p "$DEPLOY_HOME"
        sudo chown deploy:staff "$DEPLOY_HOME"
    else
        # Linux user creation
        sudo useradd -m -s /bin/bash -c "ACCID Deploy User" deploy
    fi

    echo "✅ Deploy user created"
    DEPLOY_EXISTS=true
fi

# ✅ 3. SET UP SSH DIRECTORY
echo "🔑 Setting up SSH access..."

sudo mkdir -p "$DEPLOY_HOME/.ssh"
sudo chmod 700 "$DEPLOY_HOME/.ssh"
sudo chown deploy:$(id -gn deploy) "$DEPLOY_HOME/.ssh"

# Create authorized_keys if it doesn't exist
if [ ! -f "$DEPLOY_HOME/.ssh/authorized_keys" ]; then
    sudo touch "$DEPLOY_HOME/.ssh/authorized_keys"
    sudo chmod 600 "$DEPLOY_HOME/.ssh/authorized_keys"
    sudo chown deploy:$(id -gn deploy) "$DEPLOY_HOME/.ssh/authorized_keys"
fi

# ✅ 4. GET PUBLIC KEY FROM USER
echo ""
echo "🔑 SSH Key Setup"
echo "==============="
echo "Now you need to add the PUBLIC key generated during dev setup."
echo ""
echo "Option 1: Copy from your dev status folder"
echo "  File: ACCID/status/production_key.txt (if generated)"
echo ""
echo "Option 2: Paste the key now"
echo "  Copy the production public key from your dev setup"
echo ""

read -p "Do you have the production public key ready? (y/n): " HAS_KEY

if [[ "$HAS_KEY" =~ ^[Yy] ]]; then
    echo ""
    echo "📋 Paste the PUBLIC key (starts with ssh-ed25519 or ssh-rsa):"
    read -r PUBLIC_KEY

    if [[ -n "$PUBLIC_KEY" && "$PUBLIC_KEY" =~ ^ssh- ]]; then
        # Add key to authorized_keys (avoid duplicates)
        if ! sudo grep -Fxq "$PUBLIC_KEY" "$DEPLOY_HOME/.ssh/authorized_keys"; then
            echo "$PUBLIC_KEY" | sudo tee -a "$DEPLOY_HOME/.ssh/authorized_keys" > /dev/null
            echo "✅ Public key added to deploy user"
        else
            echo "ℹ️  Key already exists in authorized_keys"
        fi
    else
        echo "❌ Invalid key format. Key should start with 'ssh-'"
        exit 1
    fi
else
    echo "⚠️  Skipping key installation"
    echo "💡 You can add the key later by running:"
    echo "   sudo echo 'YOUR_PUBLIC_KEY' >> $DEPLOY_HOME/.ssh/authorized_keys"
fi

# ✅ 5. SET UP DEPLOYMENT DIRECTORY
echo ""
echo "📁 Setting up deployment directories..."

# Create common deployment directories
sudo mkdir -p "$DEPLOY_HOME/apps"
sudo mkdir -p "$DEPLOY_HOME/backups"
sudo mkdir -p "$DEPLOY_HOME/logs"
sudo mkdir -p "$DEPLOY_HOME/releases"  # For zero-downtime deployments
sudo chown -R deploy:$(id -gn deploy) "$DEPLOY_HOME/apps" "$DEPLOY_HOME/backups" "$DEPLOY_HOME/logs" "$DEPLOY_HOME/releases"

# ✅ 6. CONFIGURE PRODUCTION SECURITY
echo "🔒 Configuring production security..."

# Disable password login for deploy user (key-only access)
if [[ "$OS_TYPE" == "Linux" ]]; then
    sudo usermod -L deploy  # Lock password
fi

# Set stricter permissions for production
sudo chmod 750 "$DEPLOY_HOME"
sudo chmod 700 "$DEPLOY_HOME/.ssh"
sudo chmod 600 "$DEPLOY_HOME/.ssh/authorized_keys"

# ✅ 7. PRODUCTION HARDENING RECOMMENDATIONS
echo ""
echo "🛡️  Production Security Recommendations"
echo "======================================"
echo ""
echo "Consider implementing these additional security measures:"
echo ""
echo "1. Firewall Configuration:"
echo "   - Only allow SSH from known IPs"
echo "   - Restrict web server ports (80, 443)"
echo ""
echo "2. SSH Hardening:"
echo "   - Disable root login"
echo "   - Change default SSH port"
echo "   - Use fail2ban for brute force protection"
echo ""
echo "3. System Updates:"
echo "   - Enable automatic security updates"
echo "   - Regular system patching schedule"
echo ""
echo "4. Monitoring:"
echo "   - Set up log monitoring"
echo "   - Configure alerts for suspicious activity"
echo ""

# ✅ 8. TEST SSH ACCESS
echo "🧪 Testing SSH setup..."
echo ""
echo "Test from your dev machine:"
echo "  ssh deploy@$(hostname -f 2>/dev/null || hostname)"
echo "  ssh deploy@$(curl -s ifconfig.me 2>/dev/null || echo 'YOUR_SERVER_IP')"
echo ""

# ✅ 9. PRODUCTION CHECKLIST
echo "📋 Production Deployment Checklist"
echo "=================================="
echo ""
echo "Before deploying to production:"
echo "□ SSL certificate configured"
echo "□ Domain DNS pointing to this server"
echo "□ Web server (nginx/apache) configured"
echo "□ Database configured and secured"
echo "□ Backup strategy implemented"
echo "□ Monitoring and logging set up"
echo "□ Security hardening completed"
echo "□ Staging environment tested"
echo ""

# ✅ 10. SUMMARY
echo "🎉 Production Server Setup Complete!"
echo "===================================="
echo ""
echo "✅ Deploy user created: deploy"
echo "✅ SSH directory configured: $DEPLOY_HOME/.ssh"
echo "✅ Deployment directories created:"
echo "   - $DEPLOY_HOME/apps (for applications)"
echo "   - $DEPLOY_HOME/backups (for backups)"
echo "   - $DEPLOY_HOME/logs (for logs)"
echo "   - $DEPLOY_HOME/releases (for deployments)"
echo ""

if [[ "$HAS_KEY" =~ ^[Yy] ]]; then
    echo "✅ SSH key installed - GitLab CI/CD should work!"
else
    echo "⚠️  Remember to install the SSH key for GitLab CI/CD"
fi

echo ""
echo "🔗 Next steps:"
echo "1. Complete the production checklist above"
echo "2. Test SSH access from your dev machine"
echo "3. Configure your GitLab CI/CD pipeline for production"
echo "4. Set up your web server and SSL"
echo "5. Test your deployment process in staging first!"
echo ""
echo "🚨 Remember: This is PRODUCTION - test everything twice!"
echo ""
echo "Happy deploying! 🚀"