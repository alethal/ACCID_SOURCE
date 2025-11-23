ALL SITE SECTION BREAKDOWN - some fo these do not ahve any __trip - but the overall breakn might help - __

# load_accid_utilities() {

## - smart error cheking config_parse, ssh_keygen, template_missing, envsubst_failed

# preflight checks

## - disk space, missing command tools (python3), internet timeout check, check if in icloudl backup area

# - system valid - find DIR, look for accide_taker.html

# - check ssh-keygne is possible

# Section 6 Modern Parsing Of Input

## - check for gitlab user, project name

### - Set intelligent defaults for missing values

### - Get initial conifg status



# SECTION 7 CREATE DIRECTORY STRUCTURE

## - display complete configuration

# Section 8 Deploy User Setup

# Section 9 - determine available port

# Section 10 - SSH Key Generation

# Section 11 - SSH CONFIG SETUP

# Section 12 - compute all values

## - ORIGINAL USER CONFIGURATION

## - COMPUTED VALUES

### --GITLAB / GROUP + USER

### --URLS

### --localhost.run config

### --DEFAULTS FOR OPTIONAL VALUES

### --SSH KEY PATHS

### --BUILD COMMAND  BASED ON PACKAGE MANAGER

### --PROJECT URL PATHS

### --EXPORT FOR TEMPLATES

# Section 13 - Create ACCID Blotter

## - DEMO FLAG MODE

## - USER CONFIGURATION

## - COMPUTED VALUES

## - SSH KEY CONFIGURATION (8 keys + Paths)

## - REMOTE SERVER SETUP (moved to next step)

## - ACCID DASHBOARD CONFIGURATION

### -- PORT, HOST, URL, LANDING PAGE

## - HELPER FUNCTIONS

# CONVERT BLOTTER TO JSON

# CREATE SSH KEY STATUS FILES

````
# Copy SSH keys directly to .txt files (no template processing needed)
if [[ -f "${DEV_PERSONAL_KEY_PATH}.pub" ]]; then
    cp "${DEV_PERSONAL_KEY_PATH}.pub" "$ACCID_DIR/status/personal_key.txt"
    cp "${DEV_PERSONAL_KEY_PATH}.pub" "$ACCID_DIR/status/dev_personal_key.txt"
    echo "✅ Dev personal key copied to status/"
fi
````



# STAGING SERVER SETUP (moved to next phase)

# PRODUCTION SERVER SETUP (moved to next phase)

# CALL TEMPLATE BUILDER



it really is just the STATIC FILES of a project - REACT /dist  run build - updates _trip fodler HTML - we will work it otu - 

: "${LHRUN_CUSTOM_DOMAIN:=}"

: "${LHRUN_SUB_DOMAIN:=}"

SECTION 7

````

# ============================================================================
# SECTION 10.5: DETERMINE AVAILABLE PORT
# ============================================================================

echo -e "${YELLOW}🔍 Checking available ports...${NC}"

# Check port availability (same logic as start_server.py)
ACCID_DASHBOARD_PORT="8000"
if command -v lsof >/dev/null 2>&1; then
    if lsof -i :8000 >/dev/null 2>&1; then
        echo "⚠️ Port 8000 is busy, checking alternatives..."
        for alt_port in 8888 9000; do
            if ! lsof -i :$alt_port >/dev/null 2>&1; then
                ACCID_DASHBOARD_PORT="$alt_port"
                echo "✅ Using port: $ACCID_DASHBOARD_PORT"
                break
            fi
        done
    fi
fi

ACCID_DASHBOARD_URL="http://localhost:$ACCID_DASHBOARD_PORT"
echo "✅ Dashboard will be: $ACCID_DASHBOARD_URL"

# ============================================================================
# SECTION 11: CREATE ACCID BLOTTER
# ============================================================================

echo -e "${YELLOW}⚙️ Step 11: Creating Complete ACCID Blotter${NC}"

# Detect demo mode from command line or environment
if [[ "$1" == "demo" ]] || [[ "$LAUNCH_MODE" == "demo" ]] || [[ "$DEMO_MODE" == "true" ]]; then
    DEMO_PROJECT="true"
    echo "🎬 Creating DEMO configuration"
else
    DEMO_PROJECT="false"
    echo "🏭 Creating PRODUCTION configuration"
fi

# Create the complete static ACCID Blotter
ACCID_BLOTTER="$PRIVATE_DIR/.accid_blotter.sh"

cat > "$ACCID_BLOTTER" << EOF

#!/bin/bash
# ============================================================================
# ACCID BLOTTER - Complete Static Configuration
# Single source of truth - human readable, backup-able, reusable
# Generated: $DATE
# ============================================================================


# ============================================================================
# SECTION 0: DEMO MODE FLAG (FIRST!)
# ============================================================================
export DEMO_PROJECT="$DEMO_PROJECT"


# ============================================================================
# SECTION 1: ORIGINAL USER CONFIGURATION
# ============================================================================

export PROJECT_NAME="$PROJECT_NAME"

# GitLab Configuration
export GITLAB_USER="$GITLAB_USER"
export GITLAB_GROUP="$GITLAB_GROUP"
export GITLAB_HOST="$GITLAB_HOST"
export GITLAB_PATH="$GITLAB_PATH"
export PROD_PROJECT_GITLAB_ID="$PROD_PROJECT_GITLAB_ID"
export STAGE_PROJECT_GITLAB_ID="$STAGE_PROJECT_GITLAB_ID"
export DEV_PROJECT_GITLAB_ID="$DEV_PROJECT_GITLAB_ID"

# Project Names
export DEV_PROJECT_DIR="$DEV_PROJECT_DIR"
export STAGE_PROJECT_DIR="$STAGE_PROJECT_DIR"
export PROD_PROJECT_DIR="$PROD_PROJECT_DIR"

# URLs and Tunnels
#export DEV_TUNNEL="$DEV_TUNNEL"
export STAGE_URL="$STAGE_URL"
export PROD_URL="$PROD_URL"

# Localhost.run configuration
export LHRUN_CUSTOM_DOMAIN="$LHRUN_CUSTOM_DOMAIN"
export LHRUN_SUB_DOMAIN="$LHRUN_SUB_DOMAIN"

# Project Type and Build Settings
export PROJECT_TYPE="$PROJECT_TYPE"
export NODE_VERSION="$NODE_VERSION"
export PACKAGE_MANAGER="$PACKAGE_MANAGER"

# ============================================================================
# SECTION 2: COMPUTED VALUES
# ============================================================================

# System information
export OS_TYPE="$OS_TYPE"
export CURRENT_USER="$CURRENT_USER"
export HOSTNAME="$HOSTNAME"
export DATE="$DATE"

# Directory paths
export ACCID_DIR="$ACCID_DIR"
export PROJECT_DIR="$PROJECT_DIR"
export SSH_DIR="$SSH_DIR"
export PRIVATE_DIR="$PRIVATE_DIR"
export CONFIG_FILE="$CONFIG_FILE"

# Deploy configuration
export DEPLOY_USER="$DEPLOY_USER"
export DEPLOY_HOME="$DEPLOY_HOME"

# ============================================================================
# SECTION 3: SSH KEY CONFIGURATION (all 8 keys)
# ============================================================================

# SSH Key Names (for clear identification)
export DEV_PERSONAL_KEY_NAME="${DEV_PROJECT_DIR}_personal"
export DEV_DEPLOY_KEY_NAME="${DEV_PROJECT_DIR}_deploy"
export STAGE_PERSONAL_KEY_NAME="${STAGE_PROJECT_DIR}_personal"
export STAGE_DEPLOY_KEY_NAME="${STAGE_PROJECT_DIR}_deploy"
export STAGE_SERVER_KEY_NAME="${STAGE_PROJECT_DIR}_server"
export PROD_PERSONAL_KEY_NAME="${PROD_PROJECT_DIR}_personal"
export PROD_DEPLOY_KEY_NAME="${PROD_PROJECT_DIR}_deploy"
export PROD_SERVER_KEY_NAME="${PROD_PROJECT_DIR}_server"

# SSH Key Paths (full paths to key files)
export DEV_PERSONAL_KEY_PATH="$DEV_PERSONAL_KEY_PATH"
export DEV_DEPLOY_KEY_PATH="$DEV_DEPLOY_KEY_PATH"
export STAGE_PERSONAL_KEY_PATH="$STAGE_PERSONAL_KEY_PATH"
export STAGE_DEPLOY_KEY_PATH="$STAGE_DEPLOY_KEY_PATH"
export STAGE_SERVER_KEY_PATH="$STAGE_SERVER_KEY_PATH"
export PROD_PERSONAL_KEY_PATH="$PROD_PERSONAL_KEY_PATH"
export PROD_DEPLOY_KEY_PATH="$PROD_DEPLOY_KEY_PATH"
export PROD_SERVER_KEY_PATH="$PROD_SERVER_KEY_PATH"

# ============================================================================
# SECTION 4: REMOTE SERVER CONFIGURATION (if configured)
# ============================================================================

# Server hostnames (empty if not configured)
export STAGE_HOST=""
export PROD_HOST=""

# Server users (if configured)
export STAGE_USER=""
export PROD_USER=""

# Environment deployment flags
export STAGE_CHOSEN="false"
export PROD_CHOSEN="false"

# Deploy home directories
export DEPLOY_HOME="$DEPLOY_HOME"
export DEPLOY_EXISTS="true"

# ============================================================================
# SECTION 5: BUILD CONFIGURATION (derived from project type)
# ============================================================================

# Package manager commands (computed based on user choice)
export BUILD_COMMAND="$BUILD_COMMAND"
export INSTALL_COMMAND="$INSTALL_COMMAND"
export TEST_COMMAND="$TEST_COMMAND"
export LINT_COMMAND="$LINT_COMMAND"

# Docker configuration
export DOCKER_IMAGE="node:${NODE_VERSION}-alpine"
export DOCKER_TAG="latest"

# ============================================================================
# SECTION 6: ACCID DASHBOARD CONFIGURATION
# ============================================================================
export ACCID_DASHBOARD_PORT="$ACCID_DASHBOARD_PORT"
export ACCID_DASHBOARD_HOST="localhost"
export ACCID_DASHBOARD_URL="$ACCID_DASHBOARD_URL"
export PROJECT_LANDING_PAGE="$PROJECT_LANDING_PAGE"

# ============================================================================
# SECTION 7: HELPER FUNCTIONS
# ============================================================================

# Function to display configuration summary
show_config_summary() {
    echo ""
    echo "📋 ACCID Configuration Summary"
    echo "=============================="
    echo "🎯 Project: \$DEV_PROJECT_DIR (\$PROJECT_TYPE)"
    echo "👤 GitLab User: \$GITLAB_USER"
    echo "🌐 GitLab Host: \$GITLAB_HOST"
    if [[ "\$PROJECT_TYPE" == "react" ]]; then
        echo "📦 Package Manager: \$PACKAGE_MANAGER"
        echo "🟢 Node Version: \$NODE_VERSION"
    fi
    echo "🏠 STAGE: \$([ "\$STAGE_CHOSEN" == "true" ] && echo "Enabled (\$STAGE_URL)" || echo "Disabled")"
    echo "🏭 Production: \$([ "\$PROD_CHOSEN" == "true" ] && echo "Enabled (\$PROD_URL)" || echo "Disabled")"
    echo "🔑 SSH Keys: 8 keys generated"
    echo ""
}

echo "✅ ACCID Blotter loaded - all variables exported"
EOF

# Make the blotter executable
chmod +x "$ACCID_BLOTTER"

if [[ "$DEMO_PROJECT" == "true" ]]; then
    echo "✅ Complete DEMO ACCID Blotter created: $ACCID_BLOTTER"
else
    echo "✅ Complete PRODUCTION ACCID Blotter created: $ACCID_BLOTTER"
fi

# ============================================================================
# SECTION 12: CONVERT BLOTTER TO JSON
# ============================================================================

echo "📄 Converting blotter to JSON format..."

# Convert all variables to JSON for HTML form
cat > "$PRIVATE_DIR/.accid_blotter.json" << EOF
{
  "PROJECT_NAME": "$PROJECT_NAME",
  "GITLAB_USER": "$GITLAB_USER",
  "GITLAB_GROUP": "$GITLAB_GROUP",
  "GITLAB_HOST": "$GITLAB_HOST",
  "GITLAB_PATH": "$GITLAB_PATH",
  "PROD_PROJECT_GITLAB_ID": "$PROD_PROJECT_GITLAB_ID",
  "STAGE_PROJECT_GITLAB_ID": "$STAGE_PROJECT_GITLAB_ID",
  "DEV_PROJECT_GITLAB_ID": "$DEV_PROJECT_GITLAB_ID",
  "DEV_PROJECT_DIR": "$DEV_PROJECT_DIR",
  "STAGE_PROJECT_DIR": "$STAGE_PROJECT_DIR",
  "PROD_PROJECT_DIR": "$PROD_PROJECT_DIR",
  "LHRUN_CUSTOM_DOMAIN": "$LHRUN_CUSTOM_DOMAIN",
  "LHRUN_SUB_DOMAIN": "$LHRUN_SUB_DOMAIN",
  "STAGE_URL": "$STAGE_URL",
  "PROD_URL": "$PROD_URL",
  "PROJECT_TYPE": "$PROJECT_TYPE",
  "NODE_VERSION": "$NODE_VERSION",
  "PACKAGE_MANAGER": "$PACKAGE_MANAGER",
  "OS_TYPE": "$OS_TYPE",
  "CURRENT_USER": "$CURRENT_USER",
  "HOSTNAME": "$HOSTNAME",
  "DATE": "$DATE",
  "ACCID_DIR": "$ACCID_DIR",
  "PROJECT_DIR": "$PROJECT_DIR",
  "SSH_DIR": "$SSH_DIR",
  "PRIVATE_DIR": "$PRIVATE_DIR",
  "CONFIG_FILE": "$CONFIG_FILE",
  "DEPLOY_USER": "$DEPLOY_USER",
  "DEPLOY_HOME": "$DEPLOY_HOME",
  "DEV_PERSONAL_KEY_NAME": "${DEV_PROJECT_DIR}_personal",
  "DEV_DEPLOY_KEY_NAME": "${DEV_PROJECT_DIR}_deploy",
  "STAGE_PERSONAL_KEY_NAME": "${STAGE_PROJECT_DIR}_personal",
  "STAGE_DEPLOY_KEY_NAME": "${STAGE_PROJECT}_deploy",
  "STAGE_SERVER_KEY_NAME": "${STAGE_PROJECT}_server",
  "PROD_PERSONAL_KEY_NAME": "${PROD_PROJECT_DIR}_personal",
  "PROD_DEPLOY_KEY_NAME": "${PROD_PROJECT_DIR}_deploy",
  "PROD_SERVER_KEY_NAME": "${PROD_PROJECT_DIR}_server",
  "DEV_PERSONAL_KEY_PATH": "$DEV_PERSONAL_KEY_PATH",
  "DEV_DEPLOY_KEY_PATH": "$DEV_DEPLOY_KEY_PATH",
  "STAGE_PERSONAL_KEY_PATH": "$STAGE_PERSONAL_KEY_PATH",
  "STAGE_DEPLOY_KEY_PATH": "$STAGE_DEPLOY_KEY_PATH",
  "STAGE_SERVER_KEY_PATH": "$STAGE_SERVER_KEY_PATH",
  "PROD_PERSONAL_KEY_PATH": "$PROD_PERSONAL_KEY_PATH",
  "PROD_DEPLOY_KEY_PATH": "$PROD_DEPLOY_KEY_PATH",
  "PROD_SERVER_KEY_PATH": "$PROD_SERVER_KEY_PATH",
  "STAGE_HOST": "",
  "PROD_HOST": "",
  "STAGE_USER": "",
  "PROD_USER": "",
  "STAGE_CHOSEN": "false",
  "PROD_CHOSEN": "false",
  "DEPLOY_EXISTS": "true",
  "BUILD_COMMAND": "$BUILD_COMMAND",
  "INSTALL_COMMAND": "$INSTALL_COMMAND",
  "TEST_COMMAND": "$TEST_COMMAND",
  "LINT_COMMAND": "$LINT_COMMAND",
  "DOCKER_IMAGE": "node:${NODE_VERSION}-alpine",
  "DOCKER_TAG": "latest",
  "ACCID_DASHBOARD_PORT": "$ACCID_DASHBOARD_PORT",
  "ACCID_DASHBOARD_HOST": "localhost",
  "ACCID_DASHBOARD_URL": "$ACCID_DASHBOARD_URL",
  "PROJECT_LANDING_PAGE": "$PROJECT_LANDING_PAGE"
}
EOF

echo "✅ JSON config created: $PRIVATE_DIR/.accid_blotter.json"

# Source the blotter immediately to export all variables
source "$ACCID_BLOTTER"

# ============================================================================
# SECTION 13: CREATE SSH KEY STATUS FILES
# ============================================================================

echo -e "${YELLOW}📄 Step 13: Creating SSH key status files...${NC}"

# Create status directory
mkdir -p "$ACCID_DIR/status"

# Copy SSH keys directly to .txt files (no template processing needed)
if [[ -f "${DEV_PERSONAL_KEY_PATH}.pub" ]]; then
    cp "${DEV_PERSONAL_KEY_PATH}.pub" "$ACCID_DIR/status/personal_key.txt"
    cp "${DEV_PERSONAL_KEY_PATH}.pub" "$ACCID_DIR/status/dev_personal_key.txt"
    echo "✅ Dev personal key copied to status/"
fi

if [[ -f "${DEV_DEPLOY_KEY_PATH}.pub" ]]; then
    cp "${DEV_DEPLOY_KEY_PATH}.pub" "$ACCID_DIR/status/dev_deploy_key.txt"
    echo "✅ Dev deploy key copied to status/"
fi

if [[ -f "${STAGE_PERSONAL_KEY_PATH}.pub" ]]; then
    cp "${STAGE_PERSONAL_KEY_PATH}.pub" "$ACCID_DIR/status/STAGE_personal_key.txt"
    echo "✅ STAGE personal key copied to status/"
fi

if [[ -f "${STAGE_DEPLOY_KEY_PATH}.pub" ]]; then
    cp "${STAGE_DEPLOY_KEY_PATH}.pub" "$ACCID_DIR/status/STAGE_deploy_key.txt"
    echo "✅ STAGE deploy key copied to status/"
fi

if [[ -f "${STAGE_SERVER_KEY_PATH}.pub" ]]; then
    cp "${STAGE_SERVER_KEY_PATH}.pub" "$ACCID_DIR/status/STAGE_server_key.txt"
    echo "✅ STAGE server key copied to status/"
fi

if [[ -f "${PROD_PERSONAL_KEY_PATH}.pub" ]]; then
    cp "${PROD_PERSONAL_KEY_PATH}.pub" "$ACCID_DIR/status/prod_personal_key.txt"
    echo "✅ Prod personal key copied to status/"
fi

if [[ -f "${PROD_DEPLOY_KEY_PATH}.pub" ]]; then
    cp "${PROD_DEPLOY_KEY_PATH}.pub" "$ACCID_DIR/status/prod_deploy_key.txt"
    echo "✅ Prod deploy key copied to status/"
fi

if [[ -f "${PROD_SERVER_KEY_PATH}.pub" ]]; then
    cp "${PROD_SERVER_KEY_PATH}.pub" "$ACCID_DIR/status/prod_server_key.txt"
    echo "✅ Prod server key copied to status/"
fi

echo -e "${GREEN}✅ All SSH key status files created${NC}"


# ============================================================================
# SECTION 14: REMOTE SERVER SETUP (OPTIONAL) - FIXED VERSION
# ============================================================================

echo ""
echo -e "${BLUE}🌐 Remote Server Setup (Optional)${NC}"
echo "================================="
echo "🐻 Your local setup is complete! SSH keys ready, CI/CD configured."
echo ""
echo "Want to set up remote servers too? We'll show you exactly what we'll do."
echo "These are simple, standard commands every developer knows - no surprises!"
echo ""
echo "📋 HOW REMOTE SERVER SETUP WORKS:"
echo "================================="
echo "🎭 STAGE: We'll give you 2 options:"
echo "   • Automatic setup (we'll ask for your server password)"
echo "   • Manual commands (copy/paste approach)"
echo ""
echo "🏭 PRODUCTION: Manual commands only (safer)"
echo "   • We generate the commands"
echo "   • You copy/paste them on your server"
echo "   • Takes 2 minutes total"
echo ""
echo "💡 All commands are saved to files for easy copy/paste!"
echo ""


********* REMOTE SERVER SETUP DOES A


read -p "Set up remote servers now? (y/n): " SETUP_REMOTE

if [[ "$SETUP_REMOTE" =~ ^[Yy] ]]; then
    echo ""
    echo "🎭 STAGE Server Setup"
    echo "======================"
    read -p "STAGE server hostname or IP (e.g., STAGE.example.com or 192.168.1.100): " STAGE_HOST

    if [[ -n "$STAGE_HOST" ]]; then
        read -p "SSH username for STAGE server: " STAGE_USER
        echo ""

        # Use the computed STAGE SSH key path (not the placeholder variable)
        echo "🔑 Using existing STAGE SSH key..."
        STAGE_KEY_PATH="${SSH_DIR}/${STAGE_PROJECT}_server"

        echo "🔍 Debug: Looking for key at: $STAGE_KEY_PATH.pub"

        # Check if the key actually exists
        if [[ -f "$STAGE_KEY_PATH.pub" ]]; then
            # Store public key in status folder
            cat "$STAGE_KEY_PATH.pub" > "$ACCID_DIR/status/STAGE_key.txt"
            echo "✅ STAGE key found and stored"
        else
            echo -e "${RED}❌ STAGE SSH key not found at: $STAGE_KEY_PATH.pub${NC}"
            echo "🔧 Available SSH keys:"
            ls -la "$SSH_DIR"/*.pub 2>/dev/null || echo "No SSH keys found in $SSH_DIR"
            echo ""
            echo "⏭️ Skipping STAGE server setup"
            STAGE_CHOSEN="false"
            return 0
        fi
        echo ""

        # Show them exactly what we'll do (using the actual key)
        echo "📋 Here's exactly what we'll run on your server:"
        echo "   ssh $STAGE_USER@$STAGE_HOST"
        echo "   sudo mkdir -p /home/deploy/.ssh"
        echo "   echo \'$(cat $STAGE_KEY_PATH.pub)\' | sudo tee -a /home/deploy/.ssh/authorized_keys"
        echo "   sudo chown -R deploy:deploy /home/deploy/.ssh"
        echo "   sudo chmod 700 /home/deploy/.ssh"
        echo "   sudo chmod 600 /home/deploy/.ssh/authorized_keys"
        echo ""
        echo "🤔 Choose your approach:"
        echo "   [1] Enter your server password - we'll test connection and upload SSH key automatically"
        echo "   [2] Show me manual copy/paste commands (no password needed)"
        echo "   [3] Skip STAGE server setup"
        echo ""
        read -p "Your choice (1/2/3): " STAGE_CHOICE

        case $STAGE_CHOICE in
            1)
                echo ""
                echo "🔑 Step 1A: First, we need your server password to test the connection"
                read -s -p "Enter SSH password for $STAGE_USER@$STAGE_HOST: " STAGE_PASS
                echo ""
                echo ""
                echo "🔍 Step 1B: Testing connection to $STAGE_HOST with your password..."
                echo ""

                # Test connection WITH the password (requires sshpass)
                if command -v sshpass >/dev/null 2>&1; then
                    if sshpass -p "$STAGE_PASS" ssh -o ConnectTimeout=10 -o StrictHostKeyChecking=no "$STAGE_USER@$STAGE_HOST" 'echo "Connection test"' >/dev/null 2>&1; then
                        echo "✅ Connection successful!"

                        echo "🚀 Connection successful! Now uploading SSH key to STAGE server..."
                        echo "📤 Uploading SSH key and configuring deploy user..."
                        # Run the setup commands
                        sshpass -p "$STAGE_PASS" ssh -o StrictHostKeyChecking=no "$STAGE_USER@$STAGE_HOST" "
                            echo '$STAGE_PASS' | sudo -S mkdir -p /home/deploy/.ssh >/dev/null 2>&1 &&
                            echo '$(cat $STAGE_KEY_PATH.pub)' | echo '$STAGE_PASS' | sudo -S tee -a /home/deploy/.ssh/authorized_keys >/dev/null 2>&1 &&
                            echo '$STAGE_PASS' | sudo -S chown -R deploy:deploy /home/deploy/.ssh >/dev/null 2>&1 &&
                            echo '$STAGE_PASS' | sudo -S chmod 700 /home/deploy/.ssh >/dev/null 2>&1 &&
                            echo '$STAGE_PASS' | sudo -S chmod 600 /home/deploy/.ssh/authorized_keys >/dev/null 2>&1
                        "

                        if [ $? -eq 0 ]; then
                            echo "✅ STAGE server setup complete!"
                            STAGE_CHOSEN="true"
                        else
                            echo "❌ Setup failed. Try manual approach instead."
                            STAGE_CHOSEN="false"
                        fi

                        # Clear password
                        unset STAGE_PASS
                    else
                        echo "❌ Cannot connect to STAGE server. Check hostname/credentials."
                        echo "💡 Try the manual approach instead"
                        STAGE_CHOSEN="false"
                    fi
                else
                    echo "❌ sshpass not installed. Using manual approach..."
                    STAGE_CHOICE="2"  # Fall through to manual
                fi
                ;;
            2)
                echo ""
                echo "📋 Manual Setup Commands for STAGE Server"
                echo "==========================================="
                echo ""
                echo "Step 1: SSH into your server"
                echo "   ssh $STAGE_USER@$STAGE_HOST"
                echo ""
                echo "Step 2: Run these commands one by one:"
                echo "   sudo mkdir -p /home/deploy/.ssh"
                echo "   echo '$(cat $STAGE_KEY_PATH.pub)' | sudo tee -a /home/deploy/.ssh/authorized_keys"
                echo "   sudo chown -R deploy:deploy /home/deploy/.ssh"
                echo "   sudo chmod 700 /home/deploy/.ssh"
                echo "   sudo chmod 600 /home/deploy/.ssh/authorized_keys"
                echo ""
                echo "Step 3: Test the setup (from your local machine):"
                echo "   ssh -i $STAGE_KEY_PATH deploy@$STAGE_HOST 'whoami'"
                echo ""
                echo "💡 These commands are also saved in: $ACCID_DIR/status/STAGE_setup_commands.txt"

                # Save commands to file for easy copy/paste
                cat > "$ACCID_DIR/status/STAGE_setup_commands.txt" << EOF
# Staging Server Setup Commands
# Run these on your staging server: $STAGE_HOST

sudo mkdir -p /home/deploy/.ssh
echo '$(cat $STAGE_KEY_PATH.pub)' | sudo tee -a /home/deploy/.ssh/authorized_keys
sudo chown -R deploy:deploy /home/deploy/.ssh
sudo chmod 700 /home/deploy/.ssh
sudo chmod 600 /home/deploy/.ssh/authorized_keys

# Test from local machine:
ssh -i $STAGE_KEY_PATH deploy@$STAGE_HOST 'whoami'
EOF
                echo "✅ Commands saved for easy copy/paste"
                STAGE_CHOSEN="true"
                ;;
            3)
                echo "⏭️  Skipping staging server setup"
                STAGE_CHOSEN="false"
                ;;
            *)
                echo "⏭️  Invalid choice. Skipping staging server setup"
                STAGE_CHOSEN="false"
                ;;
        esac
    else
        echo "⏭️  No staging hostname provided. Skipping staging setup."
        STAGE_CHOSEN="false"
    fi

# PRODUCTION SERVER SETUP
    echo ""
    echo "🏭 Production Server Setup"
    echo "========================="
    echo "⚠️  This will give you the commands and files needed, so you can manually configure your production server in less than 2 minutes!"
    read -p "Continue with production setup? (y/n): " SETUP_PROD

    if [[ "$SETUP_PROD" =~ ^[Yy] ]]; then
        read -p "Production server hostname or IP (e.g., prod.example.com or 192.168.1.22): " PROD_HOST

        if [[ -n "$PROD_HOST" ]]; then
            read -p "SSH username for production server: " PROD_USER
            echo ""

            # Use the computed production SSH key path (not the placeholder variable)
            echo "🔑 Using existing production SSH key..."
            PROD_KEY_PATH="${SSH_DIR}/${PROD_PROJECT_DIR}_server"

            echo "🔍 Debug: Looking for key at: $PROD_KEY_PATH.pub"

            # Check if the key actually exists
            if [[ -f "$PROD_KEY_PATH.pub" ]]; then
                # Store public key in status folder
                cat "$PROD_KEY_PATH.pub" > "$ACCID_DIR/status/production_key.txt"
                echo "✅ Production key found and stored"
            else
                echo -e "${RED}❌ Production SSH key not found at: $PROD_KEY_PATH.pub${NC}"
                echo "🔧 Available SSH keys:"
                ls -la "$SSH_DIR"/*.pub 2>/dev/null || echo "No SSH keys found in $SSH_DIR"
                echo ""
                echo "⏭️ Skipping production server setup"
                PROD_CHOSEN="false"
                return 0
            fi
            echo ""

            echo "📋 Manual Setup Commands for Production Server"
            echo "=============================================="
            echo ""
            echo "Step 1: SSH into your production server"
            echo "   ssh $PROD_USER@$PROD_HOST"
            echo ""
            echo "Step 2: Run these commands one by one:"
            echo "   sudo mkdir -p /home/deploy/.ssh"
            echo "   echo '$(cat $PROD_KEY_PATH.pub)' | sudo tee -a /home/deploy/.ssh/authorized_keys"
            echo "   sudo chown -R deploy:deploy /home/deploy/.ssh"
            echo "   sudo chmod 700 /home/deploy/.ssh"
            echo "   sudo chmod 600 /home/deploy/.ssh/authorized_keys"
            echo ""
            echo "💡 These commands are also saved in: $ACCID_DIR/status/production_setup_commands.txt"

            # Save commands to file
            cat > "$ACCID_DIR/status/production_setup_commands.txt" << EOF
# Production Server Setup Commands
# Run these on your production server: $PROD_HOST

sudo mkdir -p /home/deploy/.ssh
echo '$(cat $PROD_KEY_PATH.pub)' | sudo tee -a /home/deploy/.ssh/authorized_keys
sudo chown -R deploy:deploy /home/deploy/.ssh
sudo chmod 700 /home/deploy/.ssh
sudo chmod 600 /home/deploy/.ssh/authorized_keys

# Test from local machine:
ssh -i $PROD_KEY_PATH deploy@$PROD_HOST 'whoami'
EOF
            echo "✅ Commands saved for easy copy/paste"
            PROD_CHOSEN="true"
        else
            echo "⏭️  No production hostname provided. Skipping production setup."
            PROD_CHOSEN="false"
        fi
    else
        echo "⏭️  Skipping production server setup"
        PROD_CHOSEN="false"
    fi
else
    # User skipped all remote setup
    STAGE_CHOSEN="false"
    PROD_CHOSEN="false"
    echo "⏭️  Skipping remote server setup"
    echo "💡 You can set up remote servers later if needed"
fi

# Export the remote server flags for templates
export STAGE_CHOSEN PROD_CHOSEN
export STAGE_HOST PROD_HOST

# Update the blotter with remote server info
if [[ "$STAGE_CHOSEN" == "true" || "$PROD_CHOSEN" == "true" ]]; then
    echo ""
    echo "🔄 Updating ACCID Blotter with remote server configuration..."

    # Update the blotter file with remote server info
    sed -i.bak "s/STAGE_HOST=\"\"/STAGE_HOST=\"${STAGE_HOST:-}\"/" "$ACCID_BLOTTER"
    sed -i.bak "s/PROD_HOST=\"\"/PROD_HOST=\"${PROD_HOST:-}\"/" "$ACCID_BLOTTER"
    sed -i.bak "s/STAGE_CHOSEN=\"false\"/STAGE_CHOSEN=\"${STAGE_CHOSEN}\"/" "$ACCID_BLOTTER"
    sed -i.bak "s/PROD_CHOSEN=\"false\"/PROD_CHOSEN=\"${PROD_CHOSEN}\"/" "$ACCID_BLOTTER"



echo -e "${GREEN}✅ Remote server setup complete${NC}"

fi

# ============================================================================
# SECTION 15: CALL TEMPLATE BUILDER
# ============================================================================

echo -e "${YELLOW}🏗️ Step 15: Building Templates & Files${NC}"

# Check if template builder exists
TEMPLATE_BUILDER="$ACCID_DIR/template_builder.sh"
if [[ ! -f "$TEMPLATE_BUILDER" ]]; then
    echo -e "${RED}❌ Template builder not found: $TEMPLATE_BUILDER${NC}"
    exit 1
fi

# Make it executable
chmod +x "$TEMPLATE_BUILDER"

echo "🏗️ Calling template builder..."
echo "================================================"

# Call template builder
"$TEMPLATE_BUILDER"

# NOTE: template_builder.sh handles completion summary and dashboard launch
# This script exits when template_builder.sh finishes
TRIP_DIR="$ACCID_DIR/${TRIP_NAME}_trip"
PROJECT_DIR="$TRIP_DIR/$PROJECT_NAME"
PROJECT_SUGARCUBE="$PROJECT_DIR/sugarcube"
SSH_DIR="$PROJECT_SUGARCUBE/ssh-keys"

NO - it is much simpler

TRIP_DIR="$ACCID_DIR/${PROJECT_NAME}_trip" (use PROJECT_NAME - unless they make a group) FOR NOW FOR SIMPLICTY let's jsut do PROJECTNAME - we can do group stuff after.
PROJECT_DIR="$ACCID_DIR/$PROJECT_NAME"
PROJECT_SUGARCUBE="$ACCID_DIR/$PROJECT_DIR/sugarcube"
SSH_DIR="$ACCID_DIR/$PROJECT_SUGARCUBE/ssh-keys"

QUESTION?>????
WOUld ti be better if the _trip fodler was UNDER teh PROJECTANAME? in my mind it is a separate thing for ACCID - and if they wnat the PROJECT by itself they do not need it?



NO IDEA IN THE WORDL WHAT THIS IS TRYING TO DO?
# Web paths for _trip functionality
PROJECT_WEB_PATH="${TRIP_NAME}_trip/$PROJECT_NAME"

this is ok - 
PROJECT_URL="http://localhost:8000/$PROJECT_WEB_PATH"


so with the ORINGLA 
TRIP_DIR="$ACCID_DIR/${TRIP_NAME}_trip"
PROJECT_DIR="$TRIP_DIR/$PROJECT_NAME"
stuff in section 7 

all of this - becomes MUSH

I will add in more of hte code here since yo uwill need it most likely

#################################################
# DIRECTORY CREATION WITH VALIDATION
#################################################

echo -e "\n${YELLOW}Creating directory structure...${NC}"

# Create all necessary directories atomically
mkdir -p "$SSH_DIR" "$PROJECT_DIR" "$ACCID_PRIVATE"

# Verify critical directories were created
if [[ -d "$SSH_DIR" && -d "$PROJECT_DIR" && -d "$ACCID_PRIVATE" ]]; then
    echo -e "  ${GREEN}✓${NC} All directories created successfully"
else
    echo -e "  ${RED}✗${NC} Failed to create required directories"
    echo "    SSH_DIR: $SSH_DIR $([ -d "$SSH_DIR" ] && echo "✓" || echo "✗")"
    echo "    PROJECT_DIR: $PROJECT_DIR $([ -d "$PROJECT_DIR" ] && echo "✓" || echo "✗")"
    echo "    ACCID_PRIVATE: $ACCID_PRIVATE $([ -d "$ACCID_PRIVATE" ] && echo "✓" || echo "✗")"
    exit 1
fi

#################################################
# DISPLAY COMPREHENSIVE CONFIGURATION
#################################################

echo -e "\n${GREEN}📋 Complete Configuration Summary:${NC}"
echo -e "\n${BLUE}🎯 Project Info:${NC}"
echo -e "  Trip Name:     $TRIP_NAME"
echo -e "  Project Name:  $PROJECT_NAME"
echo -e "  Project Type:  $PROJECT_TYPE"
echo -e "  GitLab User:   ${GITLAB_USER:-Not specified}"
echo -e "  GitLab Host:   $GITLAB_HOST"

echo -e "\n${BLUE}📁 Directory Structure:${NC}"
echo -e "  ACCID Root:    $ACCID_DIR"
echo -e "  Trip Dir:      $TRIP_DIR"
echo -e "  Project Dir:   $PROJECT_DIR"
echo -e "  Sugarcube:     $PROJECT_SUGARCUBE"
echo -e "  SSH Keys:      $SSH_DIR"
if [[ -n "$LEGACY_PROJECT_DIR" ]]; then
echo -e "  Legacy Dir:    $LEGACY_PROJECT_DIR"
fi

echo -e "\n${BLUE}🌐 Web Access:${NC}"
echo -e "  Project URL:   $PROJECT_URL"
echo -e "  Web Path:      /$PROJECT_WEB_PATH"

echo -e "\n${BLUE}🚀 _trip Functionality:${NC}"
echo -e "  When accessed via _trip URL, content serves as if from domain root"
echo -e "  Perfect for React routing and clean production deployment"

# Export all key variables for use in subsequent sections
export TRIP_DIR PROJECT_DIR PROJECT_SUGARCUBE SSH_DIR
export PROJECT_WEB_PATH PROJECT_URL ACCID_PRIVATE ACCID_STORAGE
export TRIP_NAME PROJECT_NAME PROJECT_TYPE GITLAB_USER GITLAB_HOST

# ============================================================================
# SECTION 8: DEPLOY USER SETUP
# ============================================================================
echo -e "${YELLOW}👤 Step 8: Deploy User Setup${NC}"

# Check if we need to create deploy user
CURRENT_USER=$(whoami)
if [[ "$CURRENT_USER" != "deploy" ]]; then
    echo "Current user: $CURRENT_USER"
    echo "Note: For production deployment, consider creating a 'deploy' user"
    DEPLOY_USER="$CURRENT_USER"
else
    DEPLOY_USER="deploy"
    echo "✅ Running as deploy user"
fi

DEPLOY_HOME=$(eval echo ~$DEPLOY_USER)
echo "✅ Deploy home: $DEPLOY_HOME"

# ============================================================================
# SECTION 9: SSH KEY GENERATION
# ============================================================================

**** THIS HAD TRIP STUFF IN IT BTU I TOOK IT OUT - so let's 2x check it!

echo -e "${YELLOW}🔑 Step 9: SSH Key Generation${NC}"

# Check for existing ACCID keys and backup if found
existing_keys=$(ls ~/.ssh/accid_* 2>/dev/null | wc -l)
if [ "$existing_keys" -gt 0 ]; then
    echo "📦 Found existing ACCID keys - creating backup..."
    BACKUP_DIR="$ACCID_DIR/dashboard/backups/ssh_backup_$(date +%Y%m%d_%H%M%S)"
    mkdir -p "$BACKUP_DIR"

    # Backup all existing ACCID keys
    cp ~/.ssh/accid_* "$BACKUP_DIR/" 2>/dev/null || true

    # Backup SSH config entries
    if grep -q "accid" ~/.ssh/config 2>/dev/null; then
        cp ~/.ssh/config "$BACKUP_DIR/ssh_config_backup"
    fi

    echo "✅ Existing keys backed up to: $BACKUP_DIR"
    echo "🔄 Proceeding with new key generation..."
fi

# Key naming function
generate_ssh_key() {
    local key_name="$1"
    local key_path="$SSH_DIR/$key_name"

    if [[ -f "$key_path" ]]; then
        echo "  ⚠️  Key exists: $key_name"
    else
        ssh-keygen -t rsa -b 4096 -f "$key_path" -N "" -C "$key_name@accid-$(date +%Y%m%d)"
        echo "  ✅ Generated: $key_name"
    fi
}
# Generate all 8 SSH keys
echo "Generating SSH keys..."

# Development keys
generate_ssh_key "${DEV_PROJECT_DIR}_personal"
generate_ssh_key "${DEV_PROJECT_DIR}_deploy"

# STAGE keys
generate_ssh_key "${STAGE_PROJECT_DIR}_personal"
generate_ssh_key "${STAGE_PROJECT_DIR}_deploy"
generate_ssh_key "${STAGE_PROJECT_DIR}_server"

# Production keys
generate_ssh_key "${PROD_PROJECT_DIR}_personal"
generate_ssh_key "${PROD_PROJECT_DIR}_deploy"
generate_ssh_key "${PROD_PROJECT_DIR}_server"

echo -e "${GREEN}✅ All SSH keys generated${NC}"


# ============================================================================
# SECTION 9v: SSH CONFIG SETUP
# ============================================================================

echo -e "${YELLOW}🔑 Step 9b: SSH Key Generation${NC}"

echo ""
echo "🔑 SSH Configuration Setup"
echo "=========================="
echo "ACCID needs to add SSH configurations for GitLab and your servers."
echo ""
echo "🎯 We will:"
echo "   1. Create ~/.ssh/accid_config (ACCID's SSH settings)"
echo "   2. Add one line to ~/.ssh/config: 'Include ~/.ssh/accid_config'"
echo "   3. Your existing SSH config stays completely untouched"
echo ""
echo "💡 Benefits:"
echo "   ✅ ACCID SSH completely separate from your SSH"
echo "   ✅ Easy to remove later with ./remove_accid_ssh.sh"
echo "   ✅ No interference with your existing SSH connections"
echo ""
read -p "Add ACCID SSH configuration? (y/n): " ADD_SSH_CONFIG

if [[ ! "$ADD_SSH_CONFIG" =~ ^[Yy]$ ]]; then
    echo "⏭️  Skipping SSH configuration"
    echo "💡 You can manually add SSH configs later if needed"
    SSH_CONFIG_ADDED="false"
else
    echo "✅ Proceeding with SSH configuration..."
    SSH_CONFIG_ADDED="true"

    # Show them exactly what we're adding
    echo ""
    echo "📝 We will add this line to ~/.ssh/config:"
    echo "   Include ~/.ssh/accid_config"
    echo ""
    read -p "Continue? (y/n): " CONFIRM_SSH

    if [[ ! "$CONFIRM_SSH" =~ ^[Yy]$ ]]; then
        echo "⏭️  SSH configuration cancelled"
        SSH_CONFIG_ADDED="false"
    fi
fi



# ============================================================================
# SECTION 10: COMPUTE ALL VALUES
# ============================================================================

***** BUILT IN PREVIEW - was a precurosr to _trip - and should be removed - 

CHECK LOGIC - There was some _trippy stuff in here.

echo -e "${YELLOW}⚙️ Step 10: Computing All Values${NC}"

# System info
OS_TYPE=$(uname -s)
HOSTNAME=$(hostname)
DATE=$(date +"%Y-%m-%d %H:%M:%S")

# GitLab path logic
if [[ -n "$GITLAB_GROUP" ]]; then
    GITLAB_PATH="$GITLAB_GROUP"
else
    GITLAB_PATH="$GITLAB_USER"
fi

# Parse additional config values
#DEV_TUNNEL=$(grep '"devTunnel"' "$CONFIG_FILE" | cut -d'"' -f4)


STAGE_URL=$(grep '"STAGE_URL"' "$CONFIG_FILE" | cut -d'"' -f4)
PROD_URL=$(grep '"PROD_URL"' "$CONFIG_FILE" | cut -d'"' -f4)
NODE_VERSION=$(grep '"NODE_VERSION"' "$CONFIG_FILE" | cut -d'"' -f4)
PACKAGE_MANAGER=$(grep '"PACKAGE_MANAGER"' "$CONFIG_FILE" | cut -d'"' -f4)

# Parse localhost.run configuration
LHRUN_CUSTOM_DOMAIN=$(grep '"LHRUN_CUSTOM_DOMAIN"' "$CONFIG_FILE" | cut -d'"' -f4)
LHRUN_SUB_DOMAIN=$(grep '"LHRUN_SUB_DOMAIN"' "$CONFIG_FILE" | cut -d'"' -f4)

# Set defaults for optional values
GITLAB_HOST=${GITLAB_HOST:-"gitlab.com"}
PROJECT_TYPE=${PROJECT_TYPE:-"standard"}
NODE_VERSION=${NODE_VERSION:-"18"}
PACKAGE_MANAGER=${PACKAGE_MANAGER:-"npm"}

# Compute SSH key paths (all 8 keys)
DEV_PERSONAL_KEY_PATH="${SSH_DIR}/${DEV_PROJECT_DIR}_personal"
DEV_DEPLOY_KEY_PATH="${SSH_DIR}/${DEV_PROJECT_DIR}_deploy"
STAGE_PERSONAL_KEY_PATH="${SSH_DIR}/${STAGE_PROJECT_DIR}_personal"
STAGE_DEPLOY_KEY_PATH="${SSH_DIR}/${STAGE_PROJECT_DIR}_deploy"
STAGE_SERVER_KEY_PATH="${SSH_DIR}/${STAGE_PROJECT_DIR}_server"
PROD_PERSONAL_KEY_PATH="${SSH_DIR}/${PROD_PROJECT_DIR}_personal"
PROD_DEPLOY_KEY_PATH="${SSH_DIR}/${PROD_PROJECT_DIR}_deploy"
PROD_SERVER_KEY_PATH="${SSH_DIR}/${PROD_PROJECT_DIR}_server"

# Determine build commands based on package manager
if [ "$PACKAGE_MANAGER" = "yarn" ]; then
    BUILD_COMMAND="yarn build"
    INSTALL_COMMAND="yarn install --frozen-lockfile"
    TEST_COMMAND="yarn test --coverage --watchAll=false"
    LINT_COMMAND="yarn lint || echo '⚠️ Linting issues found (continuing...)'"
    BUILT_IN_PREVIEW_COMMAND="yarn build && yarn copy-to-preview"
    COPY_TO_PREVIEW_COMMAND="rm -rf public/built-in-preview && cp -r dist public/built-in-preview && echo '✅ Built-in preview updated!'"
elif [ "$PACKAGE_MANAGER" = "pnpm" ]; then
    BUILD_COMMAND="pnpm build"
    INSTALL_COMMAND="npm install -g pnpm && pnpm install --frozen-lockfile"
    TEST_COMMAND="pnpm test --coverage --watchAll=false"
    LINT_COMMAND="pnpm lint || echo '⚠️ Linting issues found (continuing...)'"
    BUILT_IN_PREVIEW_COMMAND="pnpm build && pnpm copy-to-preview"
    COPY_TO_PREVIEW_COMMAND="rm -rf public/built-in-preview && cp -r dist public/built-in-preview && echo '✅ Built-in preview updated!'"
else
    BUILD_COMMAND="npm run build"
    INSTALL_COMMAND="npm ci --cache .npm --prefer-offline"
    TEST_COMMAND="npm test -- --coverage --watchAll=false"
    LINT_COMMAND="npm run lint || echo '⚠️ Linting issues found (continuing...)'"
    BUILT_IN_PREVIEW_COMMAND="npm run build && npm run copy-to-preview"
    COPY_TO_PREVIEW_COMMAND="rm -rf public/built-in-preview && cp -r dist public/built-in-preview && echo '✅ Built-in preview updated!'"
fi

# Compute project URL paths
if [ "$PROJECT_TYPE" = "react" ]; then
    PROJECT_LANDING_PAGE="${DEV_PROJECT_DIR}/"
    P#ROJECT_BUILT_IN_PREVIEW_PATH="${DEV_PROJECT_DIR}/public/built-in-preview/"
    PROJECT_DEV_SERVER_PORT="5173"
    #echo "✅ React project URL: http://localhost:${ACCID_DASHBOARD_PORT}/${PROJECT_LANDING_PAGE}"
    #echo "✅ React built-in preview: http://localhost:${ACCID_DASHBOARD_PORT}/${PROJECT_BUILT_IN_PREVIEW_PATH}"
else
    #PROJECT_LANDING_PAGE="${DEV_PROJECT_DIR}/"
    #PROJECT_BUILT_IN_PREVIEW_PATH="${DEV_PROJECT_DIR}/"
    PROJECT_DEV_SERVER_PORT="8000"
    echo "✅ Standard project URL: http://localhost:${ACCID_DASHBOARD_PORT}/${PROJECT_LANDING_PAGE}"
fi

# Export for templates
export PROJECT_LANDING_PAGE
#export PROJECT_BUILT_IN_PREVIEW_PATH
export PROJECT_DEV_SERVER_PORT
#export BUILT_IN_PREVIEW_COMMAND
#export COPY_TO_PREVIEW_COMMAND

echo "✅ All values computed"






````

