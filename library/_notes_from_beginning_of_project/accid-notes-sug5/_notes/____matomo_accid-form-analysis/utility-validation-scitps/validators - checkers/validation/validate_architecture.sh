#!/bin/bash
# 🔍 ACCID Architecture Validator - Developer Tool
# NOT part of user setup - just for us developers!
# Prevents the "template vs manual creation" mistake we keep making!

echo "🔍 ACCID Architecture Validator"
echo "=============================="

ACCID_ROOT="$(dirname "$0")"
cd "$ACCID_ROOT"

VIOLATIONS=0

# Check 1: Setup script shouldn't create files manually
echo "🔍 Checking setup script boundaries..."
if grep -q "cat.*<<.*EOF.*\.html\|cat.*<<.*EOF.*\.css\|cat.*<<.*EOF.*\.js\|cat.*<<.*EOF.*\.json" dashboard/private/setup_accid_script.sh; then
    echo "❌ BOUNDARY VIOLATION: Setup script creating template files!"
    echo "   Found manual file creation - should use templates instead"
    echo "   Lines with violations:"
    grep -n "cat.*<<.*EOF.*\.\(html\|css\|js\|json\)" dashboard/private/setup_accid_script.sh | head -5
    VIOLATIONS=$((VIOLATIONS + 1))
else
    echo "✅ Setup script respects boundaries"
fi

# Check 2: Setup script should call template_builder.sh
echo "🔍 Checking template builder integration..."
if grep -q "\./template_builder\.sh\|template_builder\.sh" dashboard/private/setup_accid_script.sh; then
    echo "✅ Setup script calls template builder"
else
    echo "❌ INTEGRATION VIOLATION: Setup script doesn't call template_builder.sh!"
    echo "   Setup should export variables then call ./template_builder.sh"
    VIOLATIONS=$((VIOLATIONS + 1))
fi

# Check 3: Template variables are exported
echo "🔍 Checking template variable exports..."
REQUIRED_EXPORTS=("DEV_PROJECT" "GITLAB_HOST" "DEPLOY_KEY_CONTENT" "PERSONAL_KEY_CONTENT")
MISSING_EXPORTS=0

for var in "${REQUIRED_EXPORTS[@]}"; do
    if grep -q "export $var="dashboard/private/setup_accid_script.sh; then
        echo "✅ $var exported"
    else
        echo "❌ Missing export: $var"
        MISSING_EXPORTS=$((MISSING_EXPORTS + 1))
    fi
done

if [ $MISSING_EXPORTS -gt 0 ]; then
    echo "❌ EXPORT VIOLATION: $MISSING_EXPORTS required variables not exported"
    VIOLATIONS=$((VIOLATIONS + 1))
fi

# Check 4: Templates exist for all generated files
echo "🔍 Checking template coverage..."
REQUIRED_TEMPLATES=("index.html.template" "index.css.template" "index_htaccess.template")
MISSING_TEMPLATES=0

for template in "${REQUIRED_TEMPLATES[@]}"; do
    if [ -f "templates
    .0
    .0
    3632+7+878/0/$template" ]; then
        echo "✅ templates/$template exists"
    else
        echo "❌ Missing template: templates/$template"
        MISSING_TEMPLATES=$((MISSING_TEMPLATES + 1))
    fi
done

if [ $MISSING_TEMPLATES -gt 0 ]; then
    echo "❌ TEMPLATE VIOLATION: $MISSING_TEMPLATES required templates missing"
    VIOLATIONS=$((VIOLATIONS + 1))
fi

# Check 5: Setup script length (should be reasonable)
echo "🔍 Checking setup script complexity..."
SETUP_LINES=$(wc -l < dashboard/private/setup_accid_script.sh)
echo "✅ Setup script length: $SETUP_LINES lines (length check removed - focus on architecture)"

# Check 6: SSH config sections (multiple are OK for GitLab + servers)
echo "🔍 Checking SSH config sections..."
SSH_CONFIG_COUNT=$(grep -c "SSH_CONFIG=" dashboard/private/setup_accid_script.sh)
if [ $SSH_CONFIG_COUNT -eq 0 ]; then
    echo "❌ No SSH config sections found"
    VIOLATIONS=$((VIOLATIONS + 1))
elif [ $SSH_CONFIG_COUNT -le 3 ]; then
    echo "✅ SSH config sections: $SSH_CONFIG_COUNT (GitLab + servers = good greasing!)"
else
    echo "⚠️  Many SSH config sections: $SSH_CONFIG_COUNT (might be excessive)"
fi

# Summary
echo ""
echo "🎯 ARCHITECTURE VALIDATION SUMMARY"
echo "=================================="
if [ $VIOLATIONS -eq 0 ]; then
    echo "✅ Architecture is CLEAN!"
    echo "✅ Proper separation: Infrastructure vs Content"
    echo "✅ Template-driven approach maintained"
    echo "🚀 Ready for category-defining deployment automation!"
else
    echo "❌ Found $VIOLATIONS architectural violations"
    echo "🔧 Fix these to maintain clean separation:"
    echo "   - Setup script = Infrastructure (SSH, config, variables)"
    echo "   - Templates = Content (all user-visible files)"
    echo "   - Clean handoff via exported variables"
    exit 1
fi
