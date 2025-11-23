#!/usr/bin/env python3
"""
A.C.C.I.D. Demo Creator
Creates a complete demo configuration with sample data
"""

import os
import json
from datetime import datetime

def create_demo_blotter():
    """Create a complete demo .accid_blotter.sh file"""

    # Get paths
    script_dir = os.path.dirname(os.path.abspath(__file__))
    accid_dir = os.path.abspath(os.path.join(script_dir, '..', '..'))
    private_dir = script_dir

    # Demo configuration values
    demo_config = {
        'GITLAB_USER': 'demo-user',
        'GITLAB_GROUP': 'demo-group',
        'GITLAB_HOST': 'gitlab.com',
        'GITLAB_PATH': 'demo-group',
        'DEV_PROJECT': 'accid-demo',
        'STAGING_PROJECT': 'accid-demo-staging',
        'PROD_PROJECT': 'accid-demo-prod',
        'PROJECT_TYPE': 'react',
        'NODE_VERSION': '18',
        'PACKAGE_MANAGER': 'npm',
        'DEV_TUNNEL': 'accid-demo.lhr.life',
        'STAGING_URL': 'https://staging.accid-demo.com',
        'PROD_URL': 'https://accid-demo.com',
        'OS_TYPE': 'Darwin',
        'HOSTNAME': 'demo-machine',
        'CURRENT_USER': os.getenv('USER', 'demo-user'),
        'DATE': datetime.now().strftime('%Y-%m-%d %H:%M:%S'),
        'ACCID_DIR': accid_dir,
        'PROJECT_DIR': os.path.join(accid_dir, 'accid-demo'),
        'SSH_DIR': os.path.join(accid_dir, 'ssh_keys'),
        'PRIVATE_DIR': private_dir,
        'CONFIG_FILE': os.path.join(private_dir, 'accid_config.json'),
        'DEPLOY_USER': os.getenv('USER', 'demo-user'),
        'DEPLOY_HOME': os.path.expanduser('~'),
        'BUILD_COMMAND': 'npm run build',
        'INSTALL_COMMAND': 'npm ci --cache .npm --prefer-offline',
        'TEST_COMMAND': 'npm test -- --coverage --watchAll=false',
        'LINT_COMMAND': 'npm run lint || echo "⚠️ Linting issues found (continuing...)"',
        'DOCKER_IMAGE': 'node:18-alpine',
        'DOCKER_TAG': 'latest',
        'ACCID_DASHBOARD_PORT': '8000',
        'ACCID_DASHBOARD_HOST': 'localhost',
        'ACCID_DASHBOARD_URL': 'http://localhost:8000'
    }

    # Create SSH key names
    ssh_keys = {
        'DEV_PERSONAL_KEY_NAME': f"{demo_config['DEV_PROJECT']}_personal",
        'DEV_DEPLOY_KEY_NAME': f"{demo_config['DEV_PROJECT']}_deploy",
        'STAGING_PERSONAL_KEY_NAME': f"{demo_config['STAGING_PROJECT']}_personal",
        'STAGING_DEPLOY_KEY_NAME': f"{demo_config['STAGING_PROJECT']}_deploy",
        'STAGING_SERVER_KEY_NAME': f"{demo_config['STAGING_PROJECT']}_server",
        'PROD_PERSONAL_KEY_NAME': f"{demo_config['PROD_PROJECT']}_personal",
        'PROD_DEPLOY_KEY_NAME': f"{demo_config['PROD_PROJECT']}_deploy",
        'PROD_SERVER_KEY_NAME': f"{demo_config['PROD_PROJECT']}_server"
    }

    # Create SSH key paths
    ssh_key_paths = {}
    for key_type, key_name in ssh_keys.items():
        path_key = key_type.replace('_NAME', '_PATH')
        ssh_key_paths[path_key] = os.path.join(demo_config['SSH_DIR'], key_name)

    # Combine all config
    all_config = {**demo_config, **ssh_keys, **ssh_key_paths}

    # Create the blotter content
    blotter_content = f'''#!/bin/bash
# ============================================================================
# ACCID BLOTTER - Complete Static Configuration (DEMO MODE)
# Single source of truth - human readable, backup-able, reusable
# Generated: {all_config['DATE']}
# ============================================================================

# ============================================================================
# DEMO MODE FLAG
# ============================================================================
DEMO_MODE="true"

# ============================================================================
# SECTION 1: ORIGINAL USER CONFIGURATION
# ============================================================================

# GitLab Configuration
GITLAB_USER="{all_config['GITLAB_USER']}"
GITLAB_GROUP="{all_config['GITLAB_GROUP']}"
GITLAB_HOST="{all_config['GITLAB_HOST']}"
GITLAB_PATH="{all_config['GITLAB_PATH']}"

# ============================================================================
# SECTION 2: PROJECT CONFIGURATION
# ============================================================================

# Project names (computed from user input)
DEV_PROJECT="{all_config['DEV_PROJECT']}"
STAGING_PROJECT="{all_config['STAGING_PROJECT']}"
PROD_PROJECT="{all_config['PROD_PROJECT']}"

# Project URLs
DEV_TUNNEL="{all_config['DEV_TUNNEL']}"
STAGING_URL="{all_config['STAGING_URL']}"
PROD_URL="{all_config['PROD_URL']}"

# ============================================================================
# SECTION 3: TECHNICAL CONFIGURATION
# ============================================================================

# Project type and build settings
PROJECT_TYPE="{all_config['PROJECT_TYPE']}"
NODE_VERSION="{all_config['NODE_VERSION']}"
PACKAGE_MANAGER="{all_config['PACKAGE_MANAGER']}"

# ============================================================================
# SECTION 4: SYSTEM CONFIGURATION (computed during setup)
# ============================================================================

# System information
OS_TYPE="{all_config['OS_TYPE']}"
CURRENT_USER="{all_config['CURRENT_USER']}"
HOSTNAME="{all_config['HOSTNAME']}"
DATE="{all_config['DATE']}"

# Directory paths (computed during setup)
ACCID_DIR="{all_config['ACCID_DIR']}"
PROJECT_DIR="{all_config['PROJECT_DIR']}"
SSH_DIR="{all_config['SSH_DIR']}"
PRIVATE_DIR="{all_config['PRIVATE_DIR']}"
CONFIG_FILE="{all_config['CONFIG_FILE']}"

# Deploy user configuration
DEPLOY_USER="{all_config['DEPLOY_USER']}"
DEPLOY_HOME="{all_config['DEPLOY_HOME']}"

# SSH key names (computed from project names)
DEV_PERSONAL_KEY_NAME="{all_config['DEV_PERSONAL_KEY_NAME']}"
DEV_DEPLOY_KEY_NAME="{all_config['DEV_DEPLOY_KEY_NAME']}"
STAGING_PERSONAL_KEY_NAME="{all_config['STAGING_PERSONAL_KEY_NAME']}"
STAGING_DEPLOY_KEY_NAME="{all_config['STAGING_DEPLOY_KEY_NAME']}"
STAGING_SERVER_KEY_NAME="{all_config['STAGING_SERVER_KEY_NAME']}"
PROD_PERSONAL_KEY_NAME="{all_config['PROD_PERSONAL_KEY_NAME']}"
PROD_DEPLOY_KEY_NAME="{all_config['PROD_DEPLOY_KEY_NAME']}"
PROD_SERVER_KEY_NAME="{all_config['PROD_SERVER_KEY_NAME']}"

# SSH key paths (computed from SSH_DIR + key names)
DEV_PERSONAL_KEY_PATH="{all_config['DEV_PERSONAL_KEY_PATH']}"
DEV_DEPLOY_KEY_PATH="{all_config['DEV_DEPLOY_KEY_PATH']}"
STAGING_PERSONAL_KEY_PATH="{all_config['STAGING_PERSONAL_KEY_PATH']}"
STAGING_DEPLOY_KEY_PATH="{all_config['STAGING_DEPLOY_KEY_PATH']}"
STAGING_SERVER_KEY_PATH="{all_config['STAGING_SERVER_KEY_PATH']}"
PROD_PERSONAL_KEY_PATH="{all_config['PROD_PERSONAL_KEY_PATH']}"
PROD_DEPLOY_KEY_PATH="{all_config['PROD_DEPLOY_KEY_PATH']}"
PROD_SERVER_KEY_PATH="{all_config['PROD_SERVER_KEY_PATH']}"

# Server users (demo - not configured)
STAGING_USER=""
PROD_USER=""
STAGING_HOST=""
PROD_HOST=""

# Environment deployment flags
STAGING_CHOSEN="false"
PROD_CHOSEN="false"

# Deploy home directories
DEPLOY_EXISTS="true"

# ============================================================================
# SECTION 5: BUILD CONFIGURATION (derived from project type)
# ============================================================================

# Package manager commands (computed based on user choice)
BUILD_COMMAND="{all_config['BUILD_COMMAND']}"
INSTALL_COMMAND="{all_config['INSTALL_COMMAND']}"
TEST_COMMAND="{all_config['TEST_COMMAND']}"
LINT_COMMAND="{all_config['LINT_COMMAND']}"

# Docker configuration
DOCKER_IMAGE="{all_config['DOCKER_IMAGE']}"
DOCKER_TAG="{all_config['DOCKER_TAG']}"

# ============================================================================
# SECTION 6: ACCID DASHBOARD CONFIGURATION
# ============================================================================
ACCID_DASHBOARD_PORT="{all_config['ACCID_DASHBOARD_PORT']}"
ACCID_DASHBOARD_HOST="{all_config['ACCID_DASHBOARD_HOST']}"
ACCID_DASHBOARD_URL="{all_config['ACCID_DASHBOARD_URL']}"

# Export all variables so they're available to envsubst and child processes
export GITLAB_USER GITLAB_GROUP GITLAB_HOST GITLAB_PATH
export DEV_PROJECT STAGING_PROJECT PROD_PROJECT
export DEV_TUNNEL STAGING_URL PROD_URL
export PROJECT_TYPE NODE_VERSION PACKAGE_MANAGER
export OS_TYPE CURRENT_USER HOSTNAME DATE
export ACCID_DIR PROJECT_DIR SSH_DIR PRIVATE_DIR CONFIG_FILE
export DEPLOY_USER DEPLOY_HOME
export DEV_PERSONAL_KEY_NAME DEV_DEPLOY_KEY_NAME
export STAGING_PERSONAL_KEY_NAME STAGING_DEPLOY_KEY_NAME STAGING_SERVER_KEY_NAME
export PROD_PERSONAL_KEY_NAME PROD_DEPLOY_KEY_NAME PROD_SERVER_KEY_NAME
export DEV_PERSONAL_KEY_PATH DEV_DEPLOY_KEY_PATH
export STAGING_PERSONAL_KEY_PATH STAGING_DEPLOY_KEY_PATH STAGING_SERVER_KEY_PATH
export PROD_PERSONAL_KEY_PATH PROD_DEPLOY_KEY_PATH PROD_SERVER_KEY_PATH
export STAGING_USER PROD_USER STAGING_HOST PROD_HOST
export STAGING_CHOSEN PROD_CHOSEN DEPLOY_EXISTS
export BUILD_COMMAND INSTALL_COMMAND TEST_COMMAND LINT_COMMAND
export DOCKER_IMAGE DOCKER_TAG
export ACCID_DASHBOARD_PORT ACCID_DASHBOARD_HOST ACCID_DASHBOARD_URL
export DEMO_MODE

echo "✅ ACCID Demo Blotter loaded - all variables exported"
'''

    # Write the demo blotter file as HIDDEN template
    demo_template_path = os.path.join(private_dir, '.demo_blotter_template.sh')
    with open(demo_template_path, 'w') as f:
        f.write(blotter_content)

    # Make it executable
    os.chmod(demo_template_path, 0o755)

    print(f"✅ Demo template ready: {demo_template_path}")
    return demo_template_path, config

def create_demo_project_structure(config):
    """Create the demo project directory structure"""
    project_dir = config['PROJECT_DIR']

    # Create project directory
    os.makedirs(project_dir, exist_ok=True)

    # Create SSH keys directory
    os.makedirs(config['SSH_DIR'], exist_ok=True)

    print(f"✅ Demo project structure created: {project_dir}")

def main():
    """Main demo creation function"""
    print("🎬 Creating ACCID Demo Configuration...")

    try:
        # Create demo blotter
        blotter_path, config = create_demo_blotter()
        print(f"✅ Demo blotter created: {blotter_path}")

        # Create project structure
        create_demo_project_structure(config)

        print("")
        print("🎉 ACCID Demo Ready!")
        print("==================")
        print(f"📁 Demo project: {config['DEV_PROJECT']}")
        print(f"🔧 Configuration: {blotter_path}")
        print("")
        print("🚀 Next steps:")
        print("   1. Run ./MACos_Users_Start_ACCID.command")
        print("   2. Choose 'Open Demo Dashboard'")
        print("   3. Explore the working demo!")
        print("")

        return True

    except Exception as e:
        print(f"❌ Demo creation failed: {e}")
        return False

if __name__ == "__main__":
    main()
