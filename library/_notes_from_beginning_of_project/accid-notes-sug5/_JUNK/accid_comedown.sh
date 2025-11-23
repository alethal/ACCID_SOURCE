#!/bin/bash
# accid-comedown.sh - Bring a clean React project back into ACCID subfolder world

PROJECT_NAME="$1"
CLEAN_PROJECT_DIR="$2"

if [ -z "$PROJECT_NAME" ] || [ -z "$CLEAN_PROJECT_DIR" ]; then
    echo "Usage: ./accid-comedown.sh <new-project-name> <clean-react-folder>"
    echo "Example: ./accid-comedown.sh my-project ./my-project-standalone"
    exit 1
fi

if [ ! -d "$CLEAN_PROJECT_DIR" ]; then
    echo "❌ Clean project directory '$CLEAN_PROJECT_DIR' not found"
    exit 1
fi

if [ -d "$PROJECT_NAME" ]; then
    echo "❌ Project '$PROJECT_NAME' already exists in ACCID"
    exit 1
fi

echo "🧪 ACCID COMEDOWN - Bringing clean React into ACCID subfolder world..."
echo "🎯 Goal: Add ACCID subfolder magic to clean React project"

# 1. Copy the clean project
echo "📦 Importing clean React project..."
cp -r "$CLEAN_PROJECT_DIR" "$PROJECT_NAME"

# 2. Read ACCID configuration for variable substitution
source dashboard/private/.accid_config.sh 2>/dev/null || {
    echo "⚠️  Using default ports (run ACCID setup to configure)"
    ACCID_DASHBOARD_PORT=8000
    PROJECT_DEV_SERVER_PORT=3001
    LHRUN_CUSTOM_DOMAIN="localhost"
    LHRUN_SUB_DOMAIN="dev"
}

# 3. Create ACCID-optimized vite.config.js
echo "⚙️  Creating ACCID-optimized vite.config.js..."
cat > "$PROJECT_NAME/vite.config.js" << EOF
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// ACCID-optimized config - assumes subfolder deployment
export default defineConfig({
  plugins: [react()],

  // Always use ACCID subfolder base
  base: '/$PROJECT_NAME/',

  server: {
    port: $PROJECT_DEV_SERVER_PORT,
    host: '0.0.0.0',
    hmr: {
      clientPort: $PROJECT_DEV_SERVER_PORT
    }
  },

  build: {
    outDir: 'dist',
    assetsDir: 'assets'
  },

  // ACCID environment variables
  define: {
    __ACCID_DASHBOARD_PORT__: '"$ACCID_DASHBOARD_PORT"',
    __PROJECT_DEV_SERVER_PORT__: '"$PROJECT_DEV_SERVER_PORT"',
    __LHRUN_CUSTOM_DOMAIN__: '"$LHRUN_CUSTOM_DOMAIN"',
    __LHRUN_SUB_DOMAIN__: '"$LHRUN_SUB_DOMAIN"',
    __PROJECT_URL__: '"https://$LHRUN_SUB_DOMAIN.$LHRUN_CUSTOM_DOMAIN"',
    __DASHBOARD_URL__: '"https://$LHRUN_CUSTOM_DOMAIN"'
  }
})
EOF

# 4. Add ACCID scripts to package.json
echo "📝 Adding ACCID scripts to package.json..."
node -e "
const fs = require('fs');
const pkg = JSON.parse(fs.readFileSync('$PROJECT_NAME/package.json', 'utf8'));

// Ensure ACCID project name
pkg.name = '$PROJECT_NAME';

// Add ACCID built-in-preview script
pkg.scripts['built-in-preview'] = \"vite build --base='/$PROJECT_NAME-built-in-preview/' && rm -rf ../$PROJECT_NAME-built-in-preview && mkdir -p ../$PROJECT_NAME-built-in-preview && cp -r dist/* ../$PROJECT_NAME-built-in-preview/ && echo '✅ ACCID Preview: http://localhost:$ACCID_DASHBOARD_PORT/$PROJECT_NAME-built-in-preview/'\";

fs.writeFileSync('$PROJECT_NAME/package.json', JSON.stringify(pkg, null, 2));
"

# 5. Create ACCID-optimized .htaccess
echo "🔒 Creating ACCID-optimized .htaccess..."
cat > "$PROJECT_NAME/.htaccess" << 'EOF'
# React Project .htaccess for ACCID subfolder deployment
RewriteEngine On

# Block sensitive directories
RewriteRule ^(node_modules|\.git|\.env)/ - [R=404,L]

# SPA Routing - serve index.html for all non-file requests
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteCond %{REQUEST_FILENAME} !\.(css|js|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$
RewriteRule ^(.*)$ index.html [QSA,L]

# Security headers
Header always set X-Content-Type-Options nosniff

# CORS headers for development
Header always set Access-Control-Allow-Origin "*"
EOF

# 6. Create ACCID project blotter
echo "📋 Creating ACCID project registration..."
cat > "$PROJECT_NAME/.accid_blotter.json" << EOF
{
  "project_name": "$PROJECT_NAME",
  "project_type": "react",
  "created_date": "$(date -u +"%Y-%m-%dT%H:%M:%SZ")",
  "dev_server_port": $PROJECT_DEV_SERVER_PORT,
  "import_source": "clean_react_project",
  "accid_version": "1.0"
}
EOF

# 7. Copy demo to ACCID level (if starter demo exists)
if [ -d "dashboard/private/accid_react_starter_source/public/demo" ]; then
    echo "🎭 Setting up built-in-preview demo..."
    cp -r "dashboard/private/accid_react_starter_source/public/demo" "$PROJECT_NAME-built-in-preview"
fi

echo ""
echo "🎉 ACCID COMEDOWN COMPLETE!"
echo ""
echo "📁 Project imported: $PROJECT_NAME/"
echo "🔧 ACCID subfolder magic applied"
echo "🎯 Ready for ACCID development"
echo ""
echo "Next steps:"
echo "  cd $PROJECT_NAME"
echo "  npm install"
echo "  npm run dev"
echo ""
echo "ACCID URLs:"
echo "  Development: http://localhost:$ACCID_DASHBOARD_PORT/$PROJECT_NAME/"
echo "  Preview: http://localhost:$ACCID_DASHBOARD_PORT/$PROJECT_NAME-built-in-preview/"
echo ""
echo "Ready to drop acid anytime with: ./dropping-acid.sh $PROJECT_NAME 🍋"