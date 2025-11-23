#!/bin/bash
# ACCID Build Proxy - can build ANY React project

PROJECT_NAME="$1"
PROJECT_DIR="$ACCID_DIR/$PROJECT_NAME"

if [[ ! -d "$PROJECT_DIR/dist" ]]; then
    echo "❌ No /dist folder found. Run 'npm run build' in $PROJECT_NAME first"
    exit 1
fi

echo "🔄 Proxy building: $PROJECT_NAME"
echo "📁 Source: $PROJECT_DIR/dist"
echo "📁 Output: $ACCID_DIR/$PROJECT_NAME-built-in-preview"

# Ensure target directory exists
mkdir -p "$ACCID_DIR/$PROJECT_NAME-built-in-preview"

# Copy dist and rewrite paths from /project-name/ to /
cp -r "$PROJECT_DIR/dist/"* "$ACCID_DIR/$PROJECT_NAME-built-in-preview/"

# PATH REWRITING MAGIC - Fix React's absolute linking problem!
echo "🔧 Rewriting paths for standalone preview..."

# Fix index.html - change /project-name/ to /
if [[ -f "$ACCID_DIR/$PROJECT_NAME-built-in-preview/index.html" ]]; then
    sed -i.bak "s|/$PROJECT_NAME/|/|g" "$ACCID_DIR/$PROJECT_NAME-built-in-preview/index.html"
    rm -f "$ACCID_DIR/$PROJECT_NAME-built-in-preview/index.html.bak"
    echo "✅ Fixed index.html paths"
fi

# Fix any CSS files that might have absolute paths
find "$ACCID_DIR/$PROJECT_NAME-built-in-preview" -name "*.css" -exec sed -i.bak "s|/$PROJECT_NAME/|/|g" {} \; 2>/dev/null
find "$ACCID_DIR/$PROJECT_NAME-built-in-preview" -name "*.css.bak" -delete 2>/dev/null

# Fix any JS files that might have absolute paths
find "$ACCID_DIR/$PROJECT_NAME-built-in-preview" -name "*.js" -exec sed -i.bak "s|/$PROJECT_NAME/|/|g" {} \; 2>/dev/null
find "$ACCID_DIR/$PROJECT_NAME-built-in-preview" -name "*.js.bak" -delete 2>/dev/null

echo "✅ Demo ready: http://localhost:$ACCID_DASHBOARD_PORT/$PROJECT_NAME-built-in-preview/"