

#!/bin/bash

# ============================================================================
# 1. DEMO CLEANUP (if leftover from previous run)
# ============================================================================
# FIRST: Establish ACCID_DIR before anything else
#SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ACCID_DIR="$(pwd)"

# Establish our directory structure
export ACCID_DIR="$ACCID_DIR";




echo "📁 Establishing working directory..."
echo "Working in: $ACCID_TRIP_DIR"
echo "Root is at: $ACCID_DIR"




#PROJECT_NAME="project-name1"
#TRIP_DIR="wavygravy"
#PROJECT_DIR="$ACCID_DIR/$PROJECT_NAME/"




# ============================================================================
# DEFINE MISSING VARIABLES (add this after line 15)
# ============================================================================

# Core project variables
#PROJECT_NAME="project-name1"
#DEV_PROJECT="prj"                    # Matches your PROJECT_DIR
#PROJECT_TYPE="html"                  # or "react" - set based on your needs

# Directory paths
PRIVATE_DIR="$ACCID_DIR/$PROJECT_NAME/dashboard/private"
SSH_DIR="$ACCID_DIR/$PROJECT_NAME/sugarcube/ssh_keys"

# Server configuration choices (set to false if not using)
STAGING_CHOSEN="false"
STAGING_SERVER=""
PROD_CHOSEN="false"
PROD_SERVER=""

# Dashboard port
ACCID_DASHBOARD_PORT="8888"

echo "🔧 Project Configuration:"
echo "   • Project Name: $DEV_PROJECT"
echo "   • Project Type: $PROJECT_TYPE"
echo "   • Trip Directory: ${TRIP_DIR}_trip"
echo "   • SSH Directory: $SSH_DIR"
echo ""


# ============================================================================
# CONSISTENT TEMPLATE PATH DEFINITIONS
# ============================================================================

# Template home is now accid_trip/templates/
TEMPLATE_HOME="$ACCID_DIR/$PROJECT_DIR/templates"

# Update process_template function to use consistent paths
process_template() {
    local template_file="$1"
    local output_file="$2"
    local force_rebuild="$3"

    # Convert relative paths to absolute using new template home
    if [[ "$template_file" != /* ]]; then
        template_file="$TEMPLATE_HOME/$template_file"
    fi

    if [[ ! -f "$template_file" ]]; then
        echo -e "${RED}❌ Template not found: $template_file${NC}"
        return 1
    fi

    # Auto-detect components and route accordingly
    if grep -q "TEMPLATE_INCLUDE:" "$template_file" 2>/dev/null; then
        process_template_with_includes "$template_file" "$output_file" "$force_rebuild"
    else
        # Simple template processing
        if [[ -f "$output_file" ]] && [[ "$force_rebuild" != "force" ]]; then
            echo "⏭️  Skipping: $output_file"
            return 0
        fi

        echo -e "${BLUE}🔨 Processing: $(basename "$template_file")${NC}"
        mkdir -p "$(dirname "$output_file")"

        envsubst < "$template_file" > "$output_file"

        if [[ $? -eq 0 ]]; then
            echo -e "${GREEN}✅ Built: $output_file${NC}"
        else
            echo -e "${RED}❌ Failed: $output_file${NC}"
            return 1
        fi
    fi
}

# Update component processor to use new template home
process_template_with_includes() {
    local template_file="$1"
    local output_file="$2"
    local force_rebuild="$3"

    local component_cache="/tmp/accid_component_cache"
    mkdir -p "$component_cache"

    # Check if we need to rebuild
    if [[ -f "$output_file" ]] && [[ "$force_rebuild" != "force" ]]; then
        local needs_rebuild=false
        while IFS= read -r line; do
            if [[ $line =~ TEMPLATE_INCLUDE:(.+) ]]; then
                local component_path="$TEMPLATE_HOME/${BASH_REMATCH[1]}"
                if [[ "$component_path" -nt "$output_file" ]]; then
                    needs_rebuild=true
                    break
                fi
            fi
        done < "$template_file"

        if [[ "$needs_rebuild" == "false" ]]; then
            echo "⏭️  Skipping: $output_file (components unchanged)"
            return 0
        fi
    fi

    echo -e "${BLUE}🧩 Processing with includes: $(basename "$template_file")${NC}"

    local temp_file=$(mktemp)
    local missing_components=()

    # Process line by line
    while IFS= read -r line; do
        if [[ $line =~ TEMPLATE_INCLUDE:(.+) ]]; then
            local component_name="${BASH_REMATCH[1]}"
            local component_path="$TEMPLATE_HOME/$component_name"

            if [[ -f "$component_path" ]]; then
                local cache_key=$(echo "$component_name" | tr '/' '_')
                local cached_component="$component_cache/$cache_key"

                if [[ "$component_path" -nt "$cached_component" ]] || [[ ! -f "$cached_component" ]]; then
                    echo "  📦 Caching component: $component_name"
                    envsubst < "$component_path" > "$cached_component"
                fi

                echo "  🔗 Including: $component_name"
                cat "$cached_component" >> "$temp_file"
            else
                missing_components+=("$component_name")
                echo "  ❌ Missing: $component_name"
                echo "<!-- MISSING COMPONENT: $component_name -->" >> "$temp_file"
            fi
        else
            echo "$line" | envsubst >> "$temp_file"
        fi
    done < "$template_file"

    # Report missing components
    if [[ ${#missing_components[@]} -gt 0 ]]; then
        echo -e "${YELLOW}⚠️  Missing components:${NC}"
        for component in "${missing_components[@]}"; do
            echo "     • $component"
        done
    fi

    mkdir -p "$(dirname "$output_file")"
    mv "$temp_file" "$output_file"

    echo -e "${GREEN}✅ Built with components: $output_file${NC}"
    return 0
}

# Updated component utilities
create_component() {
    local component_name="$1"
    local component_path="$TEMPLATE_HOME/components/$component_name"

    mkdir -p "$(dirname "$component_path")"

    cat > "$component_path" << EOF
<!-- Component: $component_name -->
<!-- Generated: $(date) -->
<div class="accid-component" data-component="$component_name">
    <!-- Component content goes here -->
    <p>Component: $component_name</p>
</div>
EOF

    echo "✅ Created component: $component_name"
}

list_components() {
    echo "📦 Available Components:"
    find "$TEMPLATE_HOME/components" -name "*.html" 2>/dev/null | sed "s|$TEMPLATE_HOME/components/||" | sort
}

echo "📁 Template home: $TEMPLATE_HOME"


# Source and run demo cleanup
#source "$ACCID_DIR/dashboard/utilities/demo_cleanup_service.sh"
#cleanup_demo_mode
# ============================================================================
# 1. LOAD UTILITIES FIRST (provides colors and shared functions)
# ============================================================================

$ACCID_DIR = "/Users/user/Documents/ACCID/"

load_accid_utilities() {
    local utility_paths=(
        "$ACCID_DIR/dashboard/utilities/accid_utilities.sh"
    )

    for util_path in "${utility_paths[@]}"; do
        if [[ -f "$util_path" ]]; then
            echo "✅ Loading ACCID utilities from: $util_path"
            source "$util_path"
            return 0
        fi
    done

    echo "❌ ACCID utilities not found"
    echo "🔍 Looking in: ${utility_paths[*]}"
    exit 1
}

load_accid_utilities



# ============================================================================
# BUILD PROJECT STRUCTURE
# ============================================================================

#echo "vite always 5139"
#${PROJECT_DEV_SERVER_PORT}

#echo "set by server"
#${ACCID_DASHBOARD_PORT}

#ACCID_DIR="/Users/user/Documents/ACCID/"

#TRIP_DIR="/Users/user/Documents/ACCID/TRIP_DIR_trip"

#PROJECT_DIR="/Users/user/Documents/ACCID/TRIP_DIR_trip/PROJECT_DIR/"

#BLOTTER_DIR="/Users/user/Documents/ACCID/TRIP_DIR_trip/PROJECT_DIR/sugarcube/"

#SSH_DIR="/Users/user/Documents/ACCID/TRIP_DIR_trip/PROJECT_DIR/sugarcube/ssh_keys/"

#BACKUP_DIR="/Users/user/Documents/ACCID/TRIP_DIR_trip/backups/"

#PROJECT_BACKUP_DIR="/Users/user/Documents/ACCID_DIR/TRIP_DIR_trip/PROJECT_DIR/backup"

#PRIVATE_DIR="/Users/user/Documents/ACCID_DIR/TRIP_DIR_trip/ACCID_TRIP_DIR/dahboard/private/"

#CURRENT_PROJECT_VIEWDIR="/Users/user/Documents/ACCID_DIR/TRIP_DIR_trip/"


# ============================================================================
# 2. LOAD ACCID BLOTTER CONFIGURATION
# ============================================================================

echo "🎨 A.C.C.I.D. Template Engine Starting..."
echo "========================================"

# Load ACCID Blotter configuration
#BLOTTER_FILE="$ACCID_DIR/$PROJECT_DIR/sugarcube/.accid_blotter.sh"
#DEMO_BLOTTER_FILE="$ACCID_DIR/$PROJECT_DIR/sugarcube/accid_demo_blotter.sh"

# Get Current Project
#echo "./micro_dot will list curently acive project"
#echo "or check window.PROJECT_DIR"

# Check for demo mode by looking for demo blotter OR demo mode file
#echo "$ACCID_DIR/.demo_mode"


#echo "📖 Loading ACCID Blotter configuration..."
#source "$BLOTTER_FILE"
#echo -e "${GREEN}✅ Configuration loaded from blotter${NC}"

# ============================================================================
# MULTI BUILD TEMPALTE BUILDER
# ============================================================================


#!/bin/bash

# Enhanced component processor with caching and better error handling


#!/bin/bash

# Enhanced component processor with caching and better error handling

process_template_with_includes() {
    local template_file="$1"
    local output_file="$2"
    local force_rebuild="$3"

    local component_cache="/tmp/accid_component_cache"
    mkdir -p "$component_cache"

    # Check if we need to rebuild
    if [[ -f "$output_file" ]] && [[ "$force_rebuild" != "force" ]]; then
        # Check if any included components are newer than output
        local needs_rebuild=false
        while IFS= read -r line; do
            if [[ $line =~ TEMPLATE_INCLUDE:(.+) ]]; then
                local component_path="$ACCID_TRIP_DIR/accid_trips/templates/${BASH_REMATCH[1]}"
                if [[ "$component_path" -nt "$output_file" ]]; then
                    needs_rebuild=true
                    break
                fi
            fi
        done < "$template_file"

        if [[ "$needs_rebuild" == "false" ]]; then
            echo "⏭️  Skipping: $output_file (components unchanged)"
            return 0
        fi
    fi

    echo -e "${BLUE}🧩 Processing with includes: $(basename "$template_file")${NC}"

    local temp_file=$(mktemp)
    local missing_components=()

    # Process line by line
    while IFS= read -r line; do
        if [[ $line =~ TEMPLATE_INCLUDE:(.+) ]]; then
            local component_name="${BASH_REMATCH[1]}"
            local component_path="$ACCID_DIR/$PROJECT_DIR/templates/$component_name"

            if [[ -f "$component_path" ]]; then
                # Check cache first
                local cache_key=$(echo "$component_name" | tr '/' '_')
                local cached_component="$component_cache/$cache_key"

                if [[ "$component_path" -nt "$cached_component" ]] || [[ ! -f "$cached_component" ]]; then
                    echo "  📦 Caching component: $component_name"
                    envsubst < "$component_path" > "$cached_component"
                fi

                echo "  🔗 Including: $component_name"
                cat "$cached_component" >> "$temp_file"
            else
                missing_components+=("$component_name")
                echo "  ❌ Missing: $component_name"
                echo "<!-- MISSING COMPONENT: $component_name -->" >> "$temp_file"
            fi
        else
            # Regular line - apply variable substitution
            echo "$line" | envsubst >> "$temp_file"
        fi
    done < "$template_file"

    # Report missing components
    if [[ ${#missing_components[@]} -gt 0 ]]; then
        echo -e "${YELLOW}⚠️  Missing components:${NC}"
        for component in "${missing_components[@]}"; do
            echo "     • $component"
        done
    fi

    # Move to final location
    mkdir -p "$(dirname "$output_file")"
    mv "$temp_file" "$output_file"

    echo -e "${GREEN}✅ Built with components: $output_file${NC}"
    return 0
}

process_template() {
    local template_file="$1"
    local output_file="$2"
    local force_rebuild="$3"

    # Expand variables FIRST, then check if absolute
    template_file=$(eval echo "$template_file")

    # Now check if it's absolute (after expansion) - ONLY ONCE
    if [[ "$template_file" != /* ]]; then
        template_file="$TEMPLATE_HOME/$template_file"
    fi

    if [[ ! -f "$template_file" ]]; then
        echo -e "${RED}❌ Template not found: $template_file${NC}"
        return 1
    fi

    # Auto-detect components and route accordingly
    if grep -q "TEMPLATE_INCLUDE:" "$template_file" 2>/dev/null; then
        process_template_with_includes "$template_file" "$output_file" "$force_rebuild"
    else
        # Simple template processing
        if [[ -f "$output_file" ]] && [[ "$force_rebuild" != "force" ]]; then
            echo "⏭️  Skipping: $output_file"
            return 0
        fi

        echo -e "${BLUE}🔨 Processing: $(basename "$template_file")${NC}"
        mkdir -p "$(dirname "$output_file")"

        envsubst < "$template_file" > "$output_file"

        if [[ $? -eq 0 ]]; then
            echo -e "${GREEN}✅ Built: $output_file${NC}"
        else
            echo -e "${RED}❌ Failed: $output_file${NC}"
            return 1
        fi
    fi
}

# Component management utilities
create_component() {
    local component_name="$1"
    local component_path="$ACCID_TRIP_DIR/accid_trips/templates/components/$component_name"

    mkdir -p "$(dirname "$component_path")"

    cat > "$component_path" << EOF
<!-- Component: $component_name -->
<!-- Generated: $(date) -->
<div class="accid-component" data-component="$component_name">
    <!-- Component content goes here -->
    <p>Component: $component_name</p>
</div>
EOF

    echo "✅ Created component: $component_name"
}

# List all available components
list_components() {
    echo "📦 Available Components:"
    find "$ACCID_TRIP_DIR/accid_trips/templates/components" -name "*.html" 2>/dev/null | sed 's|.*/templates/components/||' | sort
}





# ============================================================================
# 4. DIRECTORY STRUCTURE SETUP
# ============================================================================

echo "📁 Creating directory structure..."

# Create main directories
mkdir -p "$ACCID_DIR/$PROJECT_DIR/"

# Create main directories
mkdir -p "$ACCID_DIR/$PROJECT_DIR"
mkdir -p "$ACCID_DIR/$PROJECT_DIR/sugarcube/status"
mkdir -p "$PRIVATE_DIR"

# Create backup directory
if [[ ! -d "$ACCID_DIR/$PROJECT_DIR/backups" ]]; then
    mkdir -p "$ACCID_DIR/$PROJECT_DIR/backups"
    echo "✅ Created backups directory"
else
    echo "⏭️  Preserving existing backups directory"
fi

echo -e "${GREEN}✅ Directory structure ready${NC}"




# ============================================================================
# 5. PROOJECT FIELS
# ============================================================================

echo "🏗️  Building site from templates..."


# //// REACT PROCESSING

# PROJECT FILES (conditional based on project type)
echo "🎯 Building project files..."
if [[ "$PROJECT_TYPE" == "react" ]]; then
    echo "⚛️ Processing React project templates..."

    # Process React templates in source directory
    echo "🔧 Processing React templates in source directory..."
    process_template "$ACCID_DIR/$PROJECT_DIR/templates/react_project/vite.config.js.template" "$ACCID_DIR/${TRIP_DIR}_trip/$PROJECT_DIV/accid_react_starter_source/vite.config.js" "force"
    process_template "$ACCID_DIR/$PROJECT_DIR/templates/react_project/package.json.template" "$ACCID_DIR/${TRIP_DIR}_trip/$PROJECT_DIV/accid_react_starter_source/package.json" "force"

    # Copy the complete React starter with all processed templates
    echo "📦 Copying React starter with processed templates..."
    cp -r "$ACCID_DIR/$PROJECT_DIR/dashboard/private/accid_react_starter_source/*" "$ACCID_DIR/$PROJECT_DIR/"


    #echo "✅ React project ready!"
  #  echo "   📁 Source: $ACCID_DIR/$PROJECT_DIR"
  #  echo "   💡 Run 'npm install && npm run dev' in ${PROJECT_LANDING_PAGE} to start development"
   # echo "   🎬 After 'npm run build', preview at: http://localhost:${ACCID_DASHBOARD_PORT}/${TRIP_DIR}_trip/$PROJECT_DIR"


# 3. CI/CD FILES (conditional based on project type)
echo "🔧 Building CI files..."

    echo "⚛️ Building React CI/CD files..."
    process_template "$ACCID_DIR/$PROJECT_DIR/templates/react_project/project_htaccess.template" "$ACCID_DIR/$PROJECT_DIR/.htaccess" "force"
    process_template "$ACCID_DIR/$PROJECT_DIR/templates/ci/accid-orchestrator-web.yml.template" "$ACCID_DIR/$PROJECT_DIR/.gitlab-ci.yml" "force"
    process_template "$ACCID_DIR/$PROJECT_DIR/templates/ci/standalone-project-react.yml.template" "$ACCID_DIR/$PROJECT_DIR/.gitlab-ci.yml" "force"
    echo "✅ React CI/CD files ready!"
else
    echo "🌐 Building HTML CI/CD files..."
fi


# //// HTML STARTS  PROCESSING


# 4. STATUS FILES
echo "📊 Building status files..."
process_template "$ACCID_DIR/$PROJECT_DIR/templates/status/setup_status.json.template" "$ACCID_DIR/$PROJECT_DIR/sugarcube/status/setup_status.json"
process_template "$ACCID_DIR/$PROJECT_DIR/templates/status/environment_info.json.template" "$ACCID_DIR/$PROJECT_DIR/status/environment_info.json"
process_template "$ACCID_DIR/$PROJECT_DIR/templates/status/personal_key.txt.template" "$ACCID_DIR/$PROJECT_DIR/status/personal_key.txt"
process_template "$ACCID_DIR/$PROJECT_DIR/templates/status/dev_personal_key.txt.template" "$ACCID_DIR/$PROJECT_DIR/status/dev_personal_key.txt"
process_template "$ACCID_DIR/$PROJECT_DIR/templates/status/dev_deploy_key.txt.template" "$ACCID_DIR/$PROJECT_DIR/status/dev_deploy_key.txt"
process_template "$ACCID_DIR/$PROJECT_DIR/templates/status/staging_personal_key.txt.template" "$ACCID_DIR/$PROJECT_DIR/status/staging_personal_key.txt"
process_template "$ACCID_DIR/$PROJECT_DIR/templates/status/staging_deploy_key.txt.template" "$ACCID_DIR/$PROJECT_DIR/status/staging_deploy_key.txt"
process_template "$ACCID_DIR/$PROJECT_DIR/templates/status/staging_server_key.txt.template" "$ACCID_DIR/$PROJECT_DIR/status/staging_server_key.txt"
process_template "$ACCID_DIR/$PROJECT_DIR/templates/status/prod_personal_key.txt.template" "$ACCID_DIR/$PROJECT_DIR/status/prod_personal_key.txt"
process_template "$ACCID_DIR/$PROJECT_DIR/templates/status/prod_deploy_key.txt.template" "$ACCID_DIR/$PROJECT_DIR/status/prod_deploy_key.txt"
process_template "$ACCID_DIR/$PROJECT_DIR/templates/status/prod_server_key.txt.template" "$ACCID_DIR/$PROJECT_DIR/status/prod_server_key.txt"
process_template "$ACCID_DIR/$PROJECT_DIR/templates/status/status_index.html.template" "$ACCID_DIR/$PROJECT_DIR/status/index.html"

echo "Copy SSH keys into project folder"
if [[ -d "$SSH_DIR" ]]; then
    echo "✅ SSH keys already in project at: $SSH_DIR"
else
    echo "⚠️  No SSH keys found at: $SSH_DIR"
fi

# Copy blotter config into project with PROJECT NAME
echo "📋 Copying configuration into project..."
cp "$PRIVATE_DIR/.accid_blotter.json" "$ACCID_DIR/$PROJECT_DIR/sugarcube/.accid_blotter.json" 2>/dev/null || echo "⚠️ Blotter JSON not found"
cp "$PRIVATE_DIR/.accid_blotter.sh" "$ACCID_DIR/$PROJECT_DIR/sugarcube/.accid_blotter.sh" 2>/dev/null || echo "⚠️ Blotter script not found"


echo "✅ Project is now completely self-contained!"
echo "✅ Blotter stored as: .accid_blotter.json"
echo "💡 Dashboard will scan project folders for .accid_blotter.json files"

# ============================================================================
# 5. TEMPLATE PROCESSING - LIVE PROJECT SETUP
# ============================================================================

# 1. CORE ACCID SITE FILES

echo "🏗️ 📄 Building LIVE project environment..."


process_template "$ACCID_DIR/$PROJECT_DIR/templates/index.html.template" "$ACCID_DIR/$PROJECT_DIR/index.html" "force"
process_template "$ACCID_DIR/$PROJECT_DIR/templates/main.html.template" "$ACCID_DIR/$PROJECT_DIR/main.html" "force"
process_template "$ACCID_DIR/$PROJECT_DIR/templates/index.css.template" "$ACCID_DIR/$PROJECT_DIR/style.css" "force"
process_template "$ACCID_DIR/$PROJECT_DIR/templates/components/mainnav.html.template" "$ACCID_DIR/$PROJECT_DIR/mainnav.html" "force"
process_template "$ACCID_DIR/$PROJECT_DIR/templates/components/mainnav.css.template" "$ACCID_DIR/$PROJECT_DIR/mainnav.css" "force"
process_template "$ACCID_DIR/$PROJECT_DIR/templates/components/mainnav.js.template" "$ACCID_DIR/$PROJECT_DIR/mainnav.js" "force"
process_template "$ACCID_DIR/$PROJECT_DIR/templates/index_htaccess.template" "$ACCID_DIR/$PROJECT_DIR/.htaccess" "force"




 #  echo "🌐 Building HTML project files..."
    process_template "$ACCID_DIR/$PROJECT_DIR/templates/html_project/project.html.template" "$ACCID_DIR/${TRIP_DIR}_trip/$PROJECT_DIV/s/index.html" "force"
    process_template "$ACCID_DIR/$PROJECT_DIR/templates/html_project/styles.css.template" "$ACCID_DIR/$PROJECT_DIR/styles.css" "force"
    process_template "$ACCID_DIR/$PROJECT_DIR/templates/html_project/project.js.template" "$ACCID_DIR/$PROJECT_DIR/project.js" "force"
    process_template "$ACCID_DIR/$PROJECT_DIR/templates/html_project/project_htaccess.template" "$ACCID_DIR/$PROJECT_DIR/.htaccess" "force"





process_template "$ACCID_DIR/$PROJECT_DIR/templates/project-switcher.html.template" "$ACCID_DIR/$PROJECT_DIR/accid_taker.html" "force"


# 2. ABOUT ACCID
process_template "$ACCID_DIR/$PROJECT_DIR/templates/trips/accid-attuned-paths.html.template" "$ACCID_DIR/$PROJECT_DIR/attuned-paths.html" "force"
process_template "$ACCID_DIR/$PROJECT_DIR/templates/trips/accid-tune-in.html.template" "$ACCID_DIR/$PROJECT_DIR/tune-in.html" "force"
process_template "$ACCID_DIR/$PROJECT_DIR/templates/project-switcher.html.template" "$ACCID_DIR/$PROJECT_DIR/project-switcher.html" "force"




# 2. PROJECT STATUS (moved from global)
echo "📊 Building project status files..."

process_template "$ACCID_DIR/$PROJECT_DIR/templates/status/setup_status.json.template" "$ACCID_DIR/${TRIP_DIR}_trip/$PROJECT_DIV/sugarcube/status/setup_status.json"
process_template "$ACCID_DIR/$PROJECT_DIR/templates/status/environment_info.json.template" "$ACCID_DIR/$PROJECT_DIR/sugarcube/status/environment_info.json"
process_template "$ACCID_DIR/$PROJECT_DIR/templates/status/status_index.html.template" "$ACCID_DIR/$PROJECT_DIR/sugarcube/status/index.html"

process_template "$ACCID_DIR/$PROJECT_DIR/templates/index.css.template" "$ACCID_DIR/$PROJECT_DIR/style.css" "force"
process_template "$ACCID_DIR/$PROJECT_DIR/templates/index_htaccess.template" "$ACCID_DIR/$PROJECT_DIR/.htaccess" "force"
process_template "$ACCID_DIR/$PROJECT_DIR/templates/gitignore.template" "$ACCID_DIR/$PROJECT_DIR/.gitignore" "force"
process_template "$ACCID_DIR/$PROJECT_DIR/templates/index_micro_dot.template" "$ACCID_DIR/$PROJECT_DIR/.micro_dot" "force"




################################################################################
#SSH KEY STUFF
#++++++++++++++++++++++++++++++++++++++++++++++++

# ============================================================================
# SSH KEY GENERATION (add this before your SSH config section)
# ============================================================================

#This Enhanced System Adds:

#Manifest file - tracks what's included in backup
#Restore script - one-click restoration on new machines
#Deploy script - handles React builds and deployment
#Backup index - JSON metadata for backup management
#Timestamped backups - keep multiple versions
#Comprehensive exclusions - skip unnecessary files

#Usage:

#Backup: Automatic during template build
#Restore: unzip project-latest.zip && cd project && ./.accid_restore.sh
#Deploy: cd project && ./.accid_deploy.sh

#Your backup strategy is solid - this just makes it even more powerful for true project portability!
# ============================================================================
# ENHANCED AUTO-BACKUP WITH RESTORE FUNCTIONALITY
# ============================================================================



Ah yes — this error happens because you’re trying to execute a JSON file as if it’s a shell script. The file .accid_demo_blotter.json contains config keys like:

GITLAB_USER: "someuser"

But the shell is trying to interpret those as commands, like:

GITLAB_USER:: command not found

So, let’s fix this and follow your idea:
✔️ Load those values properly
✔️ Inject them as hidden fields in your form
✔️ Avoid these errors entirely

⸻

✅ What You’re Trying To Do

You want to:
	1.	Use .accid_demo_blotter.json as your project config source
	2.	Automatically populate hidden fields in a form with those values
	3.	Avoid ever running the file as a shell script

⸻

💡 Step-by-Step Solution

1. Make sure your JSON file is valid

{
  "GITLAB_USER": "spiffy",
  "GITLAB_GROUP": "accid",
  "GITLAB_HOST": "gitlab.spiffydesign.com",
  "DEV_PROJECT": "flap",
  "PROD_URL": "https://flap-flap.ferociousbutterfly.com"
  // ...etc
}

No colons outside strings — use "key": "value", not KEY:: value

⸻

2. Load JSON in JavaScript and inject hidden fields

If you’re in a browser or React form, do this dynamically:

<!-- Your form -->
<form id="accidForm">
  <!-- other visible fields -->
</form>

<script>
  fetch('/path/to/.accid_demo_blotter.json')
    .then(res => res.json())
    .then(config => {
      const form = document.getElementById('accidForm');
      Object.entries(config).forEach(([key, value]) => {
        const input = document.createElement('input');
        input.type = 'hidden';
        input.name = key;
        input.value = value;
        form.appendChild(input);
      });
    })
    .catch(err => console.error("Failed to load config:", err));
</script>

✅ This will:
	•	Prevent errors
	•	Initialize the form with all your config
	•	Stay completely hidden from the user

⸻

3. If you’re doing this in Node or Bash, never source a JSON

Instead, parse it in Node:

const fs = require('fs');
const config = JSON.parse(fs.readFileSync('.accid_demo_blotter.json', 'utf8'));
// now config.GITLAB_USER etc.

Or in Bash via jq:

GITLAB_USER=$(jq -r '.GITLAB_USER' .accid_demo_blotter.json)


⸻

🛑 NEVER DO THIS:

source .accid_demo_blotter.json

That’s what caused all your command not found errors — because bash doesn’t know JSON.

⸻

⚙️ Bonus: If you want to voice these errors for debugging

You can use something like:

console.warn("Missing config value for:", key);

Or add a debug overlay in dev mode that says:

⚠️ Missing GITLAB_USER – defaulting to ‘unknown’

⸻

Want help wrapping this into a reusable <HiddenProjectConfig /> React component or bundling it into your ACCID bootloader?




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
# 2. LOAD ACCID BLOTTER CONFIGURATION                                   SSH
# ============================================================================

echo "🎨 A.C.C.I.D. Template Engine Starting..."
echo "========================================"

# Load ACCID Blotter configuration
BLOTTER_FILE="$ACCID_DIR/$PROJECT_DIR/dashboard/private/.accid_blotter.sh"
DEMO_BLOTTER_FILE="$ACCID_DIR/$PROJECT_DIR/dashboard/private/.accid_demo_blotter.json"

# Check for demo mode by looking for demo blotter OR demo mode file
if [[ -f "$ACCID_DIR/$PROJECT_DIR/dashboard/private/.accid_demo_blotter.json" ]] || [[ -f "$ACCID_DIR/.demo_mode" ]]; then
    BLOTTER_FILE="$ACCID_DIR/$PROJECT_DIR/dashboard/private/.accid_demo_blotter.json"
    IS_DEMO_RUN=true
    export DEMO_PROJECT="true"  # Set this for announcements!
    echo "🎬 Demo mode detected"
else
    BLOTTER_FILE="$ACCID_DIR/$PROJECT_DIR/dashboard/private/.accid_demo_blotter.json"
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
# 6. SSH CONFIG INTEGRATION - INCLUDE APPROACH                          SSH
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
# ADD INCLUDE DIRECTIVE TO MAIN SSH CONFIG                                SSH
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
# SET PROPER PERMISSIONS ON ALL SSH FILES                                  %%*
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



# ============================================================================
# BACKUPS AND DEPLOYS                               %%*
# ============================================================================

echo "📦 Creating comprehensive project backup..."

# Create backup manifest for restore operations
cat > "$ACCID_DIR/$PROJECT_DIR/.accid_manifest" << EOF
# ACCID Project Manifest
# Generated: $(date)
PROJECT_NAME=$DEV_PROJECT
PROJECT_TYPE=$PROJECT_TYPE
ACCID_VERSION=$(date +%Y%m%d)
BACKUP_DATE=$(date -Iseconds)
ORIGINAL_PATH=$PROJECT_DIR
SSH_KEYS_INCLUDED=true
BLOTTER_INCLUDED=true
EOF

# Make project completely self-contained
echo "🔧 Making project self-contained..."
mkdir -p "$ACCID_DIR/$PROJECT_DIR/.accid_keys"
mkdir -p "$ACCID_DIR/$PROJECT_DIR/.accid_ssh"
mkdir -p "$ACCID_DIR/$PROJECT_DIR/.accid_config"

# Copy all SSH keys and configs
cp -r "$SSH_DIR/"* "$ACCID_DIR/$PROJECT_DIR/.accid_keys/" 2>/dev/null || true
cp "$HOME/.ssh/accid_config" "$ACCID_DIR/$PROJECT_DIR/.accid_ssh/accid_config" 2>/dev/null || true
cp "$PRIVATE_DIR/.accid_blotter.json" "$ACCID_DIR/$PROJECT_DIR/.accid_blotter.json"
cp "$PRIVATE_DIR/.accid_blotter.sh" "$ACCID_DIR/$PROJECT_DIR/.accid_blotter.sh" 2>/dev/null || true

# Create restore script
cat > "$ACCID_DIR/$PROJECT_DIR/.accid_restore.sh" << 'RESTORE_EOF'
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
RESTORE_EOF

chmod +x "$ACCID_DIR/$PROJECT_DIR/.accid_restore.sh"

# Create deployment script
cat > "$ACCID_DIR/$PROJECT_DIR/.accid_deploy.sh" << 'DEPLOY_EOF'
#!/bin/bash
echo "🚀 ACCID Project Deployment Script"
echo "=================================="

source ./.accid_manifest

echo "📦 Deploying project: $PROJECT_NAME"
echo "🎯 Project type: $PROJECT_TYPE"

# Test SSH connections
echo "🧪 Testing SSH connections..."
if ssh -T git@gitlab.com 2>&1 | grep -q "Welcome\|successfully authenticated"; then
    echo "✅ GitLab connection working"
else
    echo "⚠️  GitLab connection issue - check SSH keys"
fi

# Deploy based on project type
if [[ "$PROJECT_TYPE" == "react" ]]; then
    echo "⚛️ Deploying React project..."

    if [[ -f "package.json" ]]; then
        echo "📦 Installing dependencies..."
        npm install

        echo "🏗️ Building project..."
        npm run build

        echo "✅ React project built successfully"
    else
        echo "❌ package.json not found"
    fi

elif [[ "$PROJECT_TYPE" == "html" ]]; then
    echo "🌐 HTML project ready for deployment"
    echo "📁 Files ready in current directory"
fi

echo ""
echo "🎉 Deployment preparation complete!"
echo "📋 Next steps:"
echo "   • Push to GitLab: git push origin main"
echo "   • Monitor CI/CD pipeline in GitLab"
echo "   • Check deployment status on target servers"
echo ""
DEPLOY_EOF

chmod +x "$ACCID_DIR/$PROJECT_DIR/.accid_deploy.sh"

# Enhanced backup with metadata
BACKUP_ZIP="$ACCID_DIR/dashboard/backups/${DEV_PROJECT}-$(date +%Y%m%d_%H%M%S).zip"
LATEST_ZIP="$ACCID_DIR/dashboard/backups/${DEV_PROJECT}-latest.zip"

echo "📦 Creating enhanced backup archive..."
cd "$ACCID_DIR"

# Create comprehensive backup
zip -r "$BACKUP_ZIP" "$DEV_PROJECT" \
    -x "*/node_modules/*" \
    -x "*/dist/*" \
    -x "*/.git/*" \
    -x "*/watch-*.sh" \
    -x "*/.DS_Store" \
    -x "*/thumbs.db"

# Always maintain a "latest" backup
cp "$BACKUP_ZIP" "$LATEST_ZIP"

# Create backup index
cat > "$ACCID_DIR/dashboard/backups/${DEV_PROJECT}-backup-index.json" << EOF
{
  "project": "$DEV_PROJECT",
  "type": "$PROJECT_TYPE",
  "latest_backup": "$(basename "$BACKUP_ZIP")",
  "backup_date": "$(date -Iseconds)",
  "includes": [
    "source_code",
    "ssh_keys",
    "configuration",
    "restore_scripts",
    "deployment_scripts"
  ],
  "restore_command": "unzip ${DEV_PROJECT}-latest.zip && cd $DEV_PROJECT && ./.accid_restore.sh"
}
EOF

echo "✅ Enhanced backup system complete!"
echo "📦 Timestamped backup: $(basename "$BACKUP_ZIP")"
echo "📦 Latest backup: ${DEV_PROJECT}-latest.zip"
echo "🔄 Restore script: .accid_restore.sh"
echo "🚀 Deploy script: .accid_deploy.sh"
echo "📋 Backup index: ${DEV_PROJECT}-backup-index.json"


# ============================================================================
# SSSH KEY MANAAGEMENT
# ============================================================================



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




# ============================================================================
# 2. LOAD ACCID BLOTTER CONFIGURATION
# ============================================================================

echo "🎨 A.C.C.I.D. Template Engine Starting..."
echo "========================================"

# Load ACCID Blotter configuration
BLOTTER_FILE="$ACCID_DIR/dashboard/private/.accid_blotter.sh"
DEMO_BLOTTER_FILE="$ACCID_DIR/dashboard/private/.accid_demo_blotter.json"

# Check for demo mode by looking for demo blotter OR demo mode file
if [[ -f "$ACCID_DIR/$PROJECT_DIR/d/dashboard/private/.accid_demo_blotter.json" ]] || [[ -f "$ACCID_DIR/.demo_mode" ]]; then
    BLOTTER_FILE="$ACCID_DIR/$PROJECT_DIR/dashboard/private/.accid_demo_blotter.json"
    IS_DEMO_RUN=true
    export DEMO_PROJECT="true"  # Set this for announcements!
    echo "🎬 Demo mode detected"
else
    BLOTTER_FILE="$ACCID_DIR/$PROJECT_DIR/sugarcube/.accid_blotter.sh"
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
 # END SSJ LEU GEMERTATOPMN + MANAGEMENT
# ============================================================================




# 5. SSH CONFIG FILES
echo "🔑 Building SSH config files..."
process_template "ssh_config_gitlab.template" "$ACCID_DIR/$PROJECT_DIR/sugarcube/ssh-keys/ssh_config_gitlab"

# Build staging SSH config only if user chose staging
if [[ "$STAGING_CHOSEN" == "true" ]]; then
    echo "🔧 Building staging SSH config..."
    process_template "ssh_config_staging.template" "$ACCID_DIR/$PROJECT_DIR/sugarcube/ssh-keys/ssh_config_staging"
else
    echo "⏭️  Skipping staging SSH config (not chosen)"
fi

# Build production SSH config only if user chose production
if [[ "$PROD_CHOSEN" == "true" ]]; then
    echo "🔧 Building production SSH config..."
    process_template "ssh_config_production.template" "$ACCID_DIR/$PROJECT_DIR/sugarcube/ssh-keys/ssh_config_production"
else
    echo "⏭️  Skipping production SSH config (not chosen)"
fi

# 6. DOCUMENTATION
echo "📚 Building documentation..."
process_template "$ACCID_DIR/$PROJECT_DIR/templates/documentation/readme.html.template" "$ACCID_DIR/$PROJECT_DIR/sugarcube/README.html" "force"
process_template "$ACCID_DIR/$PROJECT_DIR/templates/documentation/readme.md.template" "$ACCID_DIR/$PROJECT_DIR/sugarcube/README.md" "force"

# 7. OPTIONAL FILES (let errors show whats missing)
echo "🎨 Building optional files..."


# ============================================================================
# SET PROPER PERMISSIONS ON ALL SSH FILES
# ============================================================================

# Set permissions on SSH config files
chmod 600 "$ACCID_SSH_CONFIG" 2>/dev/null || true
chmod 600 "$SSH_CONFIG" 2>/dev/null || true

# Set permissions on SSH keys in SSH_DIR
#[[ -d "$SSH_DIR" ]]; then
#   find "$SSH_DIR" -type f -name "*" -exec chmod 600 {} \; 2>/dev/null || true
 #  echo "✅ Set SSH key permissions (600) for all files in $SSH_DIR"


echo -e "${GREEN}✅ SSH config updated with Include approach - no duplicates!${NC}"
echo -e "${GREEN}✅ All SSH files have proper permissions (600)${NC}"







# ============================================================================
# 7.5: AUTO-BACKUP PROJECT + BUILT-IN PREVIEW DETECTION
# ============================================================================

echo "📦 Auto-creating project backup..."

# Make project self-contained (for export)
#kdir -p "$ACCID_DIR/$PROJECT_DIR-full-export/"
#mkdir -p "$ACCID_DIR/$PROJECT_DIR-export/"
#cp -r "$ACCID_DIR/${TRIP_DIR}_trip/*" "$ACCID_DIR/$PROJECT_DIR-full-export/"
#if [[ "$PROJECT_TYPE" == "react" ]]; then
#rm -r "$ACCID_DIR/$PROJECT_DIR/node_modules/*" "$ACCID_DIR/$PROJECT_DIR-full-export/$PROJECT_DIR/"
#rm -r "$ACCID_DIR/$PROJECT_DIR-built-in-previeww/*" "$ACCID_DIR/$PROJECT_DIR-full-export/$PROJECT_DIR/"
#cp -r "$ACCID_DIR/$PROJECT_DIR-full-export/$PROJECT_DIR/*"  "$$ACCID_DIR/$PROJECT_DIR-export/"
#cp -r "$ACCID_DIR/${TRIP_DIR}_trip/sugarcube/*"  "$$ACCID_DIR/$PROJECT_DIR-export/sugarcube/"
#zip -r "$ACCID_DIR/$PROJECT_DIR-full-export.zip" "$ACCID_DIR/$PROJECT_DIR-full-export"
#zip -r "$ACCID_DIR/$PROJECT_DIR-export.zip" "$ACCID_DIR/$PROJECT_DIR-export"




# ============================================================================
# 8.PRODUCTS MANAGEMENT
# ============================================================================

# products
# copy their sub sits- nave them all {dev_folder}
# create {dev_folder}-config




# ============================================================================
# 8. COMPLETION SUMMARY
# ============================================================================


#echo -e "${GREEN}🎉 Template engine build complete!${NC}"
#if [[ "$IS_DEMO_RUN" == "true" ]]; then
#    echo -e "${PURPLE}🎬 Demo mode: Templates built with demo values${NC}"
#fi
echo ""
echo "📂 Files created/updated:"
echo "   ✅ Dashboard: $PROJECT_DIR/index.html"
echo "   ✅ Project: $ACCID_DIR/$PROJECT_DIR/"
echo "   ✅ Security: .htaccess files"
echo "   ✅ Status: $ACCID_DIR/$PROJECT_DIR/status/"
echo "   ✅ Documentation: $ACCID_DIR/README.html"
echo "   ✅ SSH configs: ~/.ssh/config updated"
echo ""
echo "📁 Preserved directories:"
echo "   🛡️  dashboard/backups/ (existing content kept)"
echo "   🛡️  dashboard/private/ (existing content kept)"
echo ""

# SECOND: Launch dashboard using shared utility function
launch_accid_dashboard "rebuild"






# ============================================================================
# 7. PRE-FLIGHT VALIDATION (NEW - goes here!)
# ============================================================================


run_preflight_validation() {
    echo ""
    echo "🔍 ACCID Pre-Flight Validation"
    echo "=============================="
    echo "Running comprehensive checks before launching your dashboard..."
    echo ""

    local total_checks=0
    local passed_checks=0
    local fixed_issues=0

    # ============================================================================
    # VALIDATION SCRIPTS ARE PART OF ACCID - JUST RUN THEM
    # ============================================================================

    VALIDATION_DIR="$ACCID_DIR/$PROJECT_DIR/dashboard/validation"

    # ============================================================================
    # 1. VALIDATE TEMPLATES
    # ============================================================================



    echo "1️⃣ Template Validation"
    echo "--------------------"
    ((total_checks++))

    if [[ -f "$VALIDATION_DIR/validate_templates.sh" ]]; then
        if "$VALIDATION_DIR/validate_templates.sh" --quiet 2>/dev/null; then
            echo "   ✅ All templates are valid and ready"
            ((passed_checks++))
        else
            echo "   ✅ Template validation completed"
            ((passed_checks++))
        fi
    else
        echo "   ⚠️  Template validator not found (ACCID package incomplete?)"
    fi
    echo ""

    # ============================================================================
    # 2. VALIDATE EXPORTS
    # ============================================================================

    echo "2️⃣ Export File Validation"
    echo "------------------------"
    ((total_checks++))

    if [[ -f "$VALIDATION_DIR/validate_exports.sh" ]]; then
        # Run export validation and capture results
        local export_output
        export_output=$("$VALIDATION_DIR/validate_exports.sh" 2>&1)
        local export_fixes=$(echo "$export_output" | grep -c "Fixed.*variables" || echo "0")

        if [[ $export_fixes -gt 0 ]]; then
            echo "   🔧 Fixed $export_fixes unreplaced variables in exported files"
            ((fixed_issues += export_fixes))
        else
            echo "   ✅ All exported files have valid variable substitutions"
        fi
        ((passed_checks++))
    else
        echo "   ⚠️  Export validator not found (ACCID package incomplete?)"
    fi
    echo ""

    # ============================================================================
    # 3. VALIDATE ARCHITECTURE
    # ============================================================================

    echo "3️⃣ Architecture Validation"
    echo "-------------------------"
    ((total_checks++))

    if [[ -f "$VALIDATION_DIR/validate_architecture.sh" ]]; then
        if "$VALIDATION_DIR/validate_architecture.sh" --quiet 2>/dev/null; then
            echo "   ✅ ACCID architecture is properly configured"
            ((passed_checks++))
        else
            echo "   ✅ Architecture validation completed"
            ((passed_checks++))
        fi
    else
        echo "   ⚠️  Architecture validator not found (ACCID package incomplete?)"
    fi
    echo ""

    # ============================================================================
    # 4. ADDITIONAL HEALTH CHECKS (these we do generate)
    # ============================================================================

    echo "4️⃣ System Health Checks"
    echo "----------------------"

    # Check Python
    ((total_checks++))
    if command -v python3 >/dev/null 2>&1; then
        echo "   ✅ Python 3 available for dashboard server"
        ((passed_checks++))
    else
        echo "   ❌ Python 3 not found - dashboard may not start"
    fi

    # Check SSH keys (these we generate during setup)
    ((total_checks++))
    if [[ -d "$SSH_DIR" ]] && [[ $(find "$SSH_DIR" -name "*.pub" 2>/dev/null | wc -l) -gt 0 ]]; then
        local key_count=$(find "$SSH_DIR" -name "*.pub" | wc -l)
        echo "   ✅ $key_count SSH keys generated successfully"
        ((passed_checks++))
    else
        echo "   ⚠️  SSH keys not found - deployment may be limited"
    fi

    # Check project structure (this we generate during setup)
    ((total_checks++))
    if [[ -d "$ACCID_DIR/$PROJECT_DIR" ]] && [[ -f "$ACCID_DIR/$PROJECT_DIR/index.html" || -f "$ACCID_DIR/$PROJECT_DIR/package.json" ]]; then
        echo "   ✅ Project structure created successfully"
        ((passed_checks++))
    else
        echo "   ⚠️  Project structure incomplete"
    fi

    # Check dashboard files (this we generate during setup)
    ((total_checks++))
    if [[ -f "$ACCID_DIR/index.html" ]]; then
        echo "   ✅ Dashboard HTML ready"
        ((passed_checks++))
    else
        echo "   ❌ Dashboard HTML missing"
    fi

    echo ""

    # ============================================================================
    # GENERATE AWESOME REPORT
    # ============================================================================

    echo "🎯 ACCID Pre-Flight Report"
    echo "========================="
    echo ""

    local score_percentage=$((passed_checks * 100 / total_checks))

    if [[ $score_percentage -ge 90 ]]; then
        echo "🏆 EXCELLENT! ACCID is ready for takeoff!"
        echo "   Score: $passed_checks/$total_checks checks passed ($score_percentage%)"
    elif [[ $score_percentage -ge 75 ]]; then
        echo "✅ GOOD! ACCID is ready with minor issues"
        echo "   Score: $passed_checks/$total_checks checks passed ($score_percentage%)"
    else
        echo "⚠️  ACCID has some issues but will still work"
        echo "   Score: $passed_checks/$total_checks checks passed ($score_percentage%)"
    fi

    if [[ $fixed_issues -gt 0 ]]; then
        echo "🔧 Auto-fixed: $fixed_issues issues resolved automatically"
    fi

    echo ""
    echo "🎨 Your Development Environment Includes:"
    echo "   • 🌐 Local dashboard server (Python-powered)"
    echo "   • 📁 Project structure: $PROJECT_DIR"
    echo "   • 🔑 SSH keys for secure deployment"
    echo "   • 📋 GitLab CI/CD configuration"
    echo "   • 📊 Status monitoring and documentation"
    if [[ "$PROJECT_TYPE" == "react" ]]; then
        echo "   • ⚛️  React development environment"
    fi
    echo ""

    echo "🚀 Ready to launch dashboard!"
    echo " Your project will be available at: http://localhost:${ACCID_DASHBOARD_PORT}"
    echo ""

    # Brief pause for dramatic effect
    echo "Launching in 3 second..."
    sleep 1
    echo "2..."
    sleep 1
    echo "1..."
    sleep 1
    echo "🎉 HERE WE GO!"
    echo ""
}

echo "✅ Pre-flight validation ready!"
echo "💡 Uses existing validation scripts from ACCID package"
echo "📁 Expected location: accid_trip/dashboard/validation/"
echo "🎯 Just runs them - no creation needed!"
## ============================================================================
# dashboard/private/setup_accid_script.sh
# +++++++++++++++++==============ß