#!/bin/bash

# A.C.C.I.D. Staging Server Setup
# Run this script ON your staging server to set up the deploy user

set -e

echo "🌐 A.C.C.I.D. Staging Server Setup"
echo "=================================="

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
echo "  File: ACCID/status/staging_key.txt (if generated)"
echo ""
echo "Option 2: Paste the key now"
echo "  Copy the staging public key from your dev setup"
echo ""

read -p "Do you have the staging public key ready? (y/n): " HAS_KEY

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
sudo chown -R deploy:$(id -gn deploy) "$DEPLOY_HOME/apps" "$DEPLOY_HOME/backups" "$DEPLOY_HOME/logs"

# ✅ 6. CONFIGURE BASIC SECURITY
echo "🔒 Configuring security..."

# Disable password login for deploy user (key-only access)
if [[ "$OS_TYPE" == "Linux" ]]; then
    sudo usermod -L deploy  # Lock password
fi

# ✅ 7. TEST SSH ACCESS
echo ""
echo "🧪 Testing SSH setup..."
echo ""
echo "Test from your dev machine:"
echo "  ssh deploy@$(hostname -f 2>/dev/null || hostname)"
echo "  ssh deploy@$(curl -s ifconfig.me 2>/dev/null || echo 'YOUR_SERVER_IP')"
echo ""

# ✅ 8. SUMMARY
echo "🎉 Staging Server Setup Complete!"
echo "================================"
echo ""
echo "✅ Deploy user created: deploy"
echo "✅ SSH directory configured: $DEPLOY_HOME/.ssh"
echo "✅ Deployment directories created:"
echo "   - $DEPLOY_HOME/apps (for applications)"
echo "   - $DEPLOY_HOME/backups (for backups)"
echo "   - $DEPLOY_HOME/logs (for logs)"
echo ""

if [[ "$HAS_KEY" =~ ^[Yy] ]]; then
    echo "✅ SSH key installed - GitLab CI/CD should work!"
else
    echo "⚠️  Remember to install the SSH key for GitLab CI/CD"
fi

echo ""
echo "🔗 Next steps:"
echo "1. Test SSH access from your dev machine"
echo "2. Configure your GitLab CI/CD pipeline"
echo "3. Set up your web server (nginx, apache, etc.)"
echo "4. Configure your application deployment process"
echo ""
echo "Happy deploying! 🚀"