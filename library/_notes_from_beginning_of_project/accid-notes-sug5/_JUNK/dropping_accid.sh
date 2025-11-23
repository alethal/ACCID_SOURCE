#!/bin/bash
# dropping-acid.sh - Pop the React project out of ACCID, clean and free

PROJECT_NAME="$1"

if [ -z "$PROJECT_NAME" ]; then
    echo "Usage: ./dropping-acid.sh <project-name>"
    echo "Example: ./dropping-acid.sh flap-dev"
    exit 1
fi

if [ ! -d "$PROJECT_NAME" ]; then
    echo "❌ Project '$PROJECT_NAME' not found"
    exit 1
fi

EXPORT_DIR="${PROJECT_NAME}-standalone"

echo "🍋 DROPPING ACID - Popping out $PROJECT_NAME..."
echo "🎯 Goal: Clean React project, zero ACCID subfolder baggage"

# 1. Copy the React project (just the project folder)
echo "📦 Copying React project..."
if [ -d "$EXPORT_DIR" ]; then
    rm -rf "$EXPORT_DIR"
fi
cp -r "$PROJECT_NAME" "$EXPORT_DIR"

# 2. Remove ACCID artifacts from the React project
echo "🧹 Cleaning ACCID artifacts..."
rm -f "$EXPORT_DIR/.accid_blotter.json"
rm -rf "$EXPORT_DIR/dist"

# 3. Create vanilla React vite.config.js (no subfolder base)
echo "⚙️  Creating vanilla vite.config.js..."
cat > "$EXPORT_DIR/vite.config.js" << 'EOF'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Clean React config - no ACCID subfolder dependencies
export default defineConfig({
  plugins: [react()],
  base: '/',
  server: {
    port: 3000,
    host: '0.0.0.0'
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets'
  }
})
EOF

# 4. Clean package.json - remove ACCID scripts
echo "📝 Cleaning package.json..."
node -e "
const fs = require('fs');
const pkg = JSON.parse(fs.readFileSync('$EXPORT_DIR/package.json', 'utf8'));

// Remove ACCID-specific scripts
delete pkg.scripts['built-in-preview'];

// Clean the name
pkg.name = pkg.name.replace(/^accid-/, '');

fs.writeFileSync('$EXPORT_DIR/package.json', JSON.stringify(pkg, null, 2));
"

# 5. Create standard .htaccess (no subfolder routing)
echo "🔒 Creating standard .htaccess..."
cat > "$EXPORT_DIR/.htaccess" << 'EOF'
# Standard React SPA .htaccess
RewriteEngine On

# React Router SPA handling
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteCond %{REQUEST_FILENAME} !\.(css|js|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$
RewriteRule ^(.*)$ index.html [QSA,L]

# Security headers
Header always set X-Content-Type-Options nosniff
Header always set X-Frame-Options DENY
EOF

# 6. Create deployment README
echo "📚 Creating README..."
cat > "$EXPORT_DIR/README.md" << EOF
# $(node -e "console.log(JSON.parse(require('fs').readFileSync('$EXPORT_DIR/package.json', 'utf8')).name)")

A React application exported from ACCID.

## Quick Start

\`\`\`bash
npm install
npm run dev
\`\`\`

## Build for Production

\`\`\`bash
npm run build
\`\`\`

Deploy the \`dist/\` folder to any web server.

---
*Exported from ACCID - your code, your rules.*
EOF

echo ""
echo "🎉 PROJECT POPPED OUT SUCCESSFULLY!"
echo ""
echo "📁 Clean React project: $EXPORT_DIR/"
echo "🚀 Ready to deploy anywhere"
echo "🔓 Zero ACCID dependencies"
echo ""
echo "Next steps:"
echo "  cd $EXPORT_DIR"
echo "  npm install"
echo "  npm run dev"
echo ""
echo "The original ACCID project stays untouched in $PROJECT_NAME/"
echo "You can always come back to ACCID development! 🔄"