# ============================================================================
# FUTURE ENHANCEMENT: Automated GitLab Project Creation
# Add this to master config for future implementation
# ============================================================================

# Additional config needed for GitLab API automation
GITLAB_TOKEN="__GITLAB_TOKEN__"               # Personal access token
GITLAB_PROJECT_VISIBILITY="private"           # private, internal, public
GITLAB_PROJECT_DESCRIPTION="A.C.C.I.D. automated deployment for $DEV_PROJECT"
GITLAB_DEFAULT_BRANCH="main"

# ============================================================================
# FUTURE FUNCTION: create_gitlab_project()
# This would be added to setup_accid_script.sh
# ============================================================================

create_gitlab_project() {
    local project_name="$1"
    local project_description="$2"
    local visibility="$3"

    echo "🦊 Creating GitLab project: $project_name"

    # Create project via GitLab API
    local create_response=$(curl -s -X POST \
        -H "PRIVATE-TOKEN: $GITLAB_TOKEN" \
        -H "Content-Type: application/json" \
        "https://$GITLAB_HOST/api/v4/projects" \
        -d "{
            \"name\": \"$project_name\",
            \"description\": \"$project_description\",
            \"visibility\": \"$visibility\",
            \"default_branch\": \"$GITLAB_DEFAULT_BRANCH\",
            \"initialize_with_readme\": false,
            \"issues_enabled\": true,
            \"merge_requests_enabled\": true,
            \"wiki_enabled\": false,
            \"builds_enabled\": true,
            \"namespace_id\": $(get_namespace_id)
        }")

    # Extract project ID
    PROJECT_ID=$(echo "$create_response" | grep -o '"id":[0-9]*' | head -1 | cut -d':' -f2)

    if [[ -n "$PROJECT_ID" ]]; then
        echo "✅ GitLab project created! ID: $PROJECT_ID"
        echo "🌐 URL: https://$GITLAB_HOST/$GITLAB_PATH/$project_name"
        return 0
    else
        echo "❌ Failed to create GitLab project"
        echo "Response: $create_response"
        return 1
    fi
}

# ============================================================================
# FUTURE FUNCTION: setup_deploy_keys()
# ============================================================================

setup_deploy_keys() {
    local project_id="$1"

    echo "🔑 Setting up deploy keys for project $project_id"

    # Add dev deploy key
    echo "📤 Adding dev deploy key..."
    curl -s -X POST \
        -H "PRIVATE-TOKEN: $GITLAB_TOKEN" \
        -H "Content-Type: application/json" \
        "https://$GITLAB_HOST/api/v4/projects/$project_id/deploy_keys" \
        -d "{
            \"title\": \"ACCID Dev Deploy Key\",
            \"key\": \"$DEV_DEPLOY_KEY_CONTENT\",
            \"can_push\": true
        }" > /dev/null

    # Add staging deploy key (if staging chosen)
    if [[ "$STAGING_CHOSEN" == "true" ]]; then
        echo "📤 Adding staging deploy key..."
        curl -s -X POST \
            -H "PRIVATE-TOKEN: $GITLAB_TOKEN" \
            -H "Content-Type: application/json" \
            "https://$GITLAB_HOST/api/v4/projects/$project_id/deploy_keys" \
            -d "{
                \"title\": \"ACCID Staging Deploy Key\",
                \"key\": \"$STAGING_DEPLOY_KEY_CONTENT\",
                \"can_push\": true
            }" > /dev/null
    fi

    # Add production deploy key (if production chosen)
    if [[ "$PROD_CHOSEN" == "true" ]]; then
        echo "📤 Adding production deploy key..."
        curl -s -X POST \
            -H "PRIVATE-TOKEN: $GITLAB_TOKEN" \
            -H "Content-Type: application/json" \
            "https://$GITLAB_HOST/api/v4/projects/$project_id/deploy_keys" \
            -d "{
                \"title\": \"ACCID Production Deploy Key\",
                \"key\": \"$PROD_DEPLOY_KEY_CONTENT\",
                \"can_push\": true
            }" > /dev/null
    fi

    echo "✅ Deploy keys configured"
}

# ============================================================================
# FUTURE FUNCTION: setup_cicd_variables()
# ============================================================================

setup_cicd_variables() {
    local project_id="$1"

    echo "⚙️ Setting up CI/CD variables for project $project_id"

    # Array of variables to set
    declare -A cicd_vars=(
        ["STAGING_HOST"]="$STAGING_HOST"
        ["PROD_HOST"]="$PROD_HOST"
        ["STAGING_USER"]="deploy"
        ["PROD_USER"]="deploy"
        ["PROJECT_TYPE"]="$PROJECT_TYPE"
        ["NODE_VERSION"]="$NODE_VERSION"
        ["PACKAGE_MANAGER"]="$PACKAGE_MANAGER"
        ["STAGING_URL"]="$STAGING_URL"
        ["PROD_URL"]="$PROD_URL"
    )

    # Set each variable
    for var_key in "${!cicd_vars[@]}"; do
        local var_value="${cicd_vars[$var_key]}"
        if [[ -n "$var_value" ]]; then
            echo "📝 Setting CI/CD variable: $var_key"
            curl -s -X POST \
                -H "PRIVATE-TOKEN: $GITLAB_TOKEN" \
                -H "Content-Type: application/json" \
                "https://$GITLAB_HOST/api/v4/projects/$project_id/variables" \
                -d "{
                    \"key\": \"$var_key\",
                    \"value\": \"$var_value\",
                    \"protected\": false,
                    \"masked\": false
                }" > /dev/null
        fi
    done

    # Set SSH private keys as protected, masked variables
    if [[ "$STAGING_CHOSEN" == "true" && -f "$STAGING_SERVER_KEY_PATH" ]]; then
        echo "🔐 Setting staging SSH private key..."
        curl -s -X POST \
            -H "PRIVATE-TOKEN: $GITLAB_TOKEN" \
            -H "Content-Type: application/json" \
            "https://$GITLAB_HOST/api/v4/projects/$project_id/variables" \
            -d "{
                \"key\": \"STAGING_SSH_PRIVATE_KEY\",
                \"value\": \"$(cat $STAGING_SERVER_KEY_PATH | base64 -w 0)\",
                \"protected\": true,
                \"masked\": true
            }" > /dev/null
    fi

    if [[ "$PROD_CHOSEN" == "true" && -f "$PROD_SERVER_KEY_PATH" ]]; then
        echo "🔐 Setting production SSH private key..."
        curl -s -X POST \
            -H "PRIVATE-TOKEN: $GITLAB_TOKEN" \
            -H "Content-Type: application/json" \
            "https://$GITLAB_HOST/api/v4/projects/$project_id/variables" \
            -d "{
                \"key\": \"PROD_SSH_PRIVATE_KEY\",
                \"value\": \"$(cat $PROD_SERVER_KEY_PATH | base64 -w 0)\",
                \"protected\": true,
                \"masked\": true
            }" > /dev/null
    fi

    echo "✅ CI/CD variables configured"
}

# ============================================================================
# FUTURE FUNCTION: push_initial_code()
# ============================================================================

push_initial_code() {
    local project_name="$1"

    echo "📤 Pushing initial code to GitLab..."

    # Initialize git repo in ACCID directory
    cd "$ACCID_DIR"

    # Initialize if not already a git repo
    if [ ! -d ".git" ]; then
        git init
        git config user.name "$GITLAB_USER"
        git config user.email "$GITLAB_USER@$GITLAB_HOST"
    fi

    # Add GitLab remote
    git remote add origin "git@$GITLAB_HOST:$GITLAB_PATH/$project_name.git" 2>/dev/null || \
    git remote set-url origin "git@$GITLAB_HOST:$GITLAB_PATH/$project_name.git"

    # Create .gitignore
    cat > .gitignore << 'EOF'
# ACCID specific
.accid_master_config.sh
.template_vars.sh
.*_key_content
dashboard/private/
status/
dashboard/backups/

# IDE and system files
.vscode/
.idea/
.DS_Store
Thumbs.db
*.log

# Dependencies
node_modules/
.npm/

# Build outputs
build/
dist/
coverage/
EOF

    # Stage all files
    git add .
    git commit -m "🚀 Initial ACCID setup

Project: $project_name ($PROJECT_TYPE)
Generated: $(date)
ACCID: Accessible Cross-Cloud Infrastructure & Deployment"

    # Push to GitLab
    git push -u origin main

    echo "✅ Code pushed to GitLab!"
    echo "🌐 Repository: https://$GITLAB_HOST/$GITLAB_PATH/$project_name"
}

# ============================================================================
# FUTURE FUNCTION: full_automated_setup()
# This would replace the manual GitLab steps
# ============================================================================

full_automated_setup() {
    echo ""
    echo "🤖 FULLY AUTOMATED GITLAB SETUP"
    echo "================================"
    echo "🎯 This will create everything automatically:"
    echo "   ✅ GitLab project: $DEV_PROJECT"
    echo "   ✅ Deploy keys (all environments)"
    echo "   ✅ CI/CD variables and secrets"
    echo "   ✅ Initial code push"
    echo "   ✅ First pipeline trigger"
    echo ""

    read -p "🚀 Proceed with full automation? (y/n): " AUTO_CONFIRM

    if [[ "$AUTO_CONFIRM" =~ ^[Yy] ]]; then
        echo ""
        echo "🦊 Step 1: Creating GitLab project..."
        if create_gitlab_project "$DEV_PROJECT" "$GITLAB_PROJECT_DESCRIPTION" "$GITLAB_PROJECT_VISIBILITY"; then

            echo "🔑 Step 2: Setting up deploy keys..."
            setup_deploy_keys "$PROJECT_ID"

            echo "⚙️ Step 3: Configuring CI/CD variables..."
            setup_cicd_variables "$PROJECT_ID"

            echo "📤 Step 4: Pushing initial code..."
            push_initial_code "$DEV_PROJECT"

            echo ""
            echo "🎉 FULLY AUTOMATED SETUP COMPLETE!"
            echo "=================================="
            echo "✅ GitLab Project: https://$GITLAB_HOST/$GITLAB_PATH/$DEV_PROJECT"
            echo "✅ Pipeline: https://$GITLAB_HOST/$GITLAB_PATH/$DEV_PROJECT/-/pipelines"
            echo "✅ Local Dashboard: http://localhost:8000/"
            echo ""
            echo "🚀 Your deployment pipeline is now running automatically!"

        else
            echo "❌ Project creation failed. Check your GitLab token and permissions."
            return 1
        fi
    else
        echo "⏭️ Using manual GitLab setup instead"
        return 0
    fi
}

# ============================================================================
# HELPER FUNCTIONS
# ============================================================================

get_namespace_id() {
    # Get user or group namespace ID
    if [[ -n "$GITLAB_GROUP" ]]; then
        # Get group ID
        curl -s -H "PRIVATE-TOKEN: $GITLAB_TOKEN" \
            "https://$GITLAB_HOST/api/v4/groups/$GITLAB_GROUP" | \
            grep -o '"id":[0-9]*' | head -1 | cut -d':' -f2
    else
        # Get user ID
        curl -s -H "PRIVATE-TOKEN: $GITLAB_TOKEN" \
            "https://$GITLAB_HOST/api/v4/user" | \
            grep -o '"id":[0-9]*' | head -1 | cut -d':' -f2
    fi
}

test_gitlab_api_access() {
    echo "🔍 Testing GitLab API access..."

    local user_info=$(curl -s -H "PRIVATE-TOKEN: $GITLAB_TOKEN" \
        "https://$GITLAB_HOST/api/v4/user")

    if echo "$user_info" | grep -q '"username"'; then
        local username=$(echo "$user_info" | grep -o '"username":"[^"]*"' | cut -d'"' -f4)
        echo "✅ GitLab API access confirmed for user: $username"
        return 0
    else
        echo "❌ GitLab API access failed. Check your token."
        echo "Response: $user_info"
        return 1
    fi
}

# ============================================================================
# WHAT THIS ENABLES
# ============================================================================

# Future user experience:
# 1. Fill out accid_taker.html (same as now)
# 2. Run: ./setup_accid_script.sh --auto-gitlab
# 3. Enter GitLab token when prompted
# 4. Watch everything get created automatically
# 5. Your app is deployed and running!

# No more:
# - Manual GitLab project creation
# - Manual deploy key configuration
# - Manual CI/CD variable setup
# - Manual code pushing
# - Copy/paste of SSH keys

# Just:
# - One script run
# - Everything works