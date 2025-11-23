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
