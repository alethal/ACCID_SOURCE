# ============================================================================
# AWS PERMISSION CREATOR & COST SIMULATOR
# Generate exact IAM policies + real cost estimates for your use case
# ============================================================================

# Add to .accid_master_config.sh:

# ============================================================================
# SECTION 10: AWS PERMISSION CREATOR CONFIGURATION
# ============================================================================

# What the user actually wants to do (drives permissions)
USER_WANTS_STATIC_WEBSITE="true"
USER_WANTS_API_BACKEND="false"
USER_WANTS_DATABASE="false"
USER_WANTS_LAMBDA="false"
USER_WANTS_MONITORING="true"
USER_WANTS_CUSTOM_DOMAIN="true"

# Traffic expectations (drives costs)
EXPECTED_MONTHLY_VISITORS="1000"
EXPECTED_PAGE_VIEWS="10000"
EXPECTED_FILE_SIZE_MB="2"
EXPECTED_STORAGE_GB="1"

# Geographic distribution
PRIMARY_REGION="us-east-1"
GLOBAL_CDN_NEEDED="true"

# ============================================================================
# PERMISSION CREATOR FUNCTIONS
# ============================================================================

create_aws_permissions() {
    echo ""
    echo "🔐 AWS PERMISSION CREATOR"
    echo "========================="
    echo "🎯 Project: $DEV_PROJECT"
    echo "📋 Generating exact IAM policies for your specific needs..."
    echo ""

    # Ask user what they actually want to do
    collect_user_requirements

    # Generate precise IAM policies
    generate_iam_policies

    # Calculate real costs
    calculate_real_costs

    # Create permission test commands
    create_permission_tests

    # Generate deployment checklist
    generate_deployment_checklist

    echo "✅ Permission Creator Complete!"
    echo "📄 Check: ./aws_permissions_report.md"
}

collect_user_requirements() {
    echo "🤔 What do you want to do with AWS?"
    echo "=================================="
    echo ""
    echo "Select all that apply:"
    echo ""

    read -p "📄 Host a static website (React/HTML)? (y/n): " STATIC_SITE
    read -p "🌐 Use a custom domain name? (y/n): " CUSTOM_DOMAIN
    read -p "🔍 Want monitoring and logs? (y/n): " MONITORING
    read -p "🚀 Need global CDN for speed? (y/n): " CDN_NEEDED
    read -p "💾 Need file uploads from users? (y/n): " FILE_UPLOADS

    echo ""
    echo "📊 Traffic Expectations:"
    read -p "👥 Expected monthly visitors: " MONTHLY_VISITORS
    read -p "📄 Expected page views per month: " PAGE_VIEWS
    read -p "📦 Average page size (MB): " PAGE_SIZE

    # Set flags based on responses
    USER_WANTS_STATIC_WEBSITE=$([ "$STATIC_SITE" = "y" ] && echo "true" || echo "false")
    USER_WANTS_CUSTOM_DOMAIN=$([ "$CUSTOM_DOMAIN" = "y" ] && echo "true" || echo "false")
    USER_WANTS_MONITORING=$([ "$MONITORING" = "y" ] && echo "true" || echo "false")
    GLOBAL_CDN_NEEDED=$([ "$CDN_NEEDED" = "y" ] && echo "true" || echo "false")
    USER_WANTS_FILE_UPLOADS=$([ "$FILE_UPLOADS" = "y" ] && echo "true" || echo "false")

    echo ""
    echo "✅ Requirements collected!"
}

generate_iam_policies() {
    echo "🔧 Generating precise IAM policies..."

    # Base policy for static website
    if [[ "$USER_WANTS_STATIC_WEBSITE" == "true" ]]; then
        create_static_website_policy
    fi

    # Add file upload permissions if needed
    if [[ "$USER_WANTS_FILE_UPLOADS" == "true" ]]; then
        add_file_upload_permissions
    fi

    # Add monitoring permissions if needed
    if [[ "$USER_WANTS_MONITORING" == "true" ]]; then
        add_monitoring_permissions
    fi

    # Add Route53 permissions for custom domain
    if [[ "$USER_WANTS_CUSTOM_DOMAIN" == "true" ]]; then
        add_route53_permissions
    fi

    echo "✅ IAM policies generated!"
}

create_static_website_policy() {
    echo "📝 Creating static website IAM policy..."

    cat > "./aws_static_website_policy.json" << EOF
{
    "Version": "2012-10-17",
    "Statement": [
        {
            "Sid": "AllowS3StaticWebsiteDeployment",
            "Effect": "Allow",
            "Action": [
                "s3:PutObject",
                "s3:PutObjectAcl",
                "s3:GetObject",
                "s3:DeleteObject"
            ],
            "Resource": [
                "arn:aws:s3:::${DEV_PROJECT}-staging-*/*",
                "arn:aws:s3:::${DEV_PROJECT}-prod-*/*"
            ]
        },
        {
            "Sid": "AllowS3BucketOperations",
            "Effect": "Allow",
            "Action": [
                "s3:ListBucket",
                "s3:GetBucketLocation",
                "s3:GetBucketWebsite"
            ],
            "Resource": [
                "arn:aws:s3:::${DEV_PROJECT}-staging-*",
                "arn:aws:s3:::${DEV_PROJECT}-prod-*"
            ]
        },
        {
            "Sid": "AllowCloudFrontInvalidation",
            "Effect": "Allow",
            "Action": [
                "cloudfront:CreateInvalidation"
            ],
            "Resource": "*"
        }
    ]
}
EOF

    echo "✅ Static website policy: ./aws_static_website_policy.json"
}

add_file_upload_permissions() {
    echo "📤 Adding file upload permissions..."

    cat > "./aws_file_upload_policy.json" << EOF
{
    "Version": "2012-10-17",
    "Statement": [
        {
            "Sid": "AllowUserFileUploads",
            "Effect": "Allow",
            "Action": [
                "s3:PutObject",
                "s3:PutObjectAcl"
            ],
            "Resource": [
                "arn:aws:s3:::${DEV_PROJECT}-uploads-*/*"
            ],
            "Condition": {
                "StringEquals": {
                    "s3:x-amz-acl": "private"
                },
                "NumericLessThan": {
                    "s3:max-content-length": "10485760"
                }
            }
        },
        {
            "Sid": "AllowListUploadsFolder",
            "Effect": "Allow",
            "Action": [
                "s3:ListBucket"
            ],
            "Resource": [
                "arn:aws:s3:::${DEV_PROJECT}-uploads-*"
            ],
            "Condition": {
                "StringLike": {
                    "s3:prefix": "uploads/*"
                }
            }
        }
    ]
}
EOF

    echo "✅ File upload policy: ./aws_file_upload_policy.json"
    echo "⚠️  Max file size: 10MB, Private uploads only"
}

calculate_real_costs() {
    echo "💰 Calculating real AWS costs..."

    # Convert user inputs to numbers
    VISITORS=${MONTHLY_VISITORS:-1000}
    VIEWS=${PAGE_VIEWS:-10000}
    SIZE=${PAGE_SIZE:-2}

    # Calculate data transfer (most expensive surprise)
    MONTHLY_TRANSFER_GB=$(echo "scale=2; $VIEWS * $SIZE / 1000" | bc -l)

    # S3 costs
    S3_STORAGE_COST=$(echo "scale=2; $EXPECTED_STORAGE_GB * 0.023" | bc -l)
    S3_REQUESTS_COST=$(echo "scale=2; $VIEWS / 1000 * 0.0004" | bc -l)

    # CloudFront costs (if CDN enabled)
    if [[ "$GLOBAL_CDN_NEEDED" == "true" ]]; then
        CF_TRANSFER_COST=$(echo "scale=2; $MONTHLY_TRANSFER_GB * 0.085" | bc -l)
    else
        CF_TRANSFER_COST="0.00"
    fi

    # Route53 costs (if custom domain)
    if [[ "$USER_WANTS_CUSTOM_DOMAIN" == "true" ]]; then
        ROUTE53_COST="0.50"
    else
        ROUTE53_COST="0.00"
    fi

    # Calculate total
    TOTAL_COST=$(echo "scale=2; $S3_STORAGE_COST + $S3_REQUESTS_COST + $CF_TRANSFER_COST + $ROUTE53_COST" | bc -l)

    # Generate cost report
    cat > "./aws_cost_estimate.md" << EOF
# 💰 AWS Cost Estimate for $DEV_PROJECT

**Generated:** $(date)
**Traffic Assumption:** $VISITORS visitors, $VIEWS page views/month

## Monthly Cost Breakdown

| Service | Usage | Unit Cost | Monthly Cost |
|---------|-------|-----------|--------------|
| **S3 Storage** | ${EXPECTED_STORAGE_GB}GB | \$0.023/GB | **\$${S3_STORAGE_COST}** |
| **S3 Requests** | ${VIEWS} requests | \$0.0004/1K | **\$${S3_REQUESTS_COST}** |
| **CloudFront CDN** | ${MONTHLY_TRANSFER_GB}GB transfer | \$0.085/GB | **\$${CF_TRANSFER_COST}** |
| **Route53 DNS** | 1 hosted zone | \$0.50/zone | **\$${ROUTE53_COST}** |
| | | **Total:** | **\$${TOTAL_COST}** |

## 🚨 Cost Warnings

### Data Transfer is the Killer
- **Your biggest cost:** CloudFront data transfer (\$${CF_TRANSFER_COST}/month)
- **If traffic 10x:** Your bill becomes \$$(echo "scale=0; $TOTAL_COST * 10" | bc)/month
- **Protection:** Set up billing alerts at \$10, \$50, \$100

### Common Cost Disasters
- ❌ **Large images without compression** → 10x transfer costs
- ❌ **No CloudFront caching** → Every page load hits S3
- ❌ **Recursive API calls** → Infinite billing loop
- ❌ **No request limits** → DDoS = huge bill

## 🛡️ Cost Protection Commands

\`\`\`bash
# Set up billing alerts
aws budgets create-budget --account-id \$(aws sts get-caller-identity --query Account --output text) --budget '{
    "BudgetName": "ACCID-${DEV_PROJECT}-Monthly",
    "BudgetLimit": {
        "Amount": "50.00",
        "Unit": "USD"
    },
    "TimeUnit": "MONTHLY",
    "BudgetType": "COST"
}'

# Set up cost anomaly detection
aws ce create-anomaly-detector --anomaly-detector '{
    "AnomalyDetectorName": "ACCID-${DEV_PROJECT}-Anomaly",
    "MonitorType": "DIMENSIONAL"
}'
\`\`\`

## 📊 Traffic Scaling Costs

| Monthly Visitors | Monthly Cost | Annual Cost |
|------------------|--------------|-------------|
| 1,000 | \$${TOTAL_COST} | \$$(echo "scale=0; $TOTAL_COST * 12" | bc) |
| 10,000 | \$$(echo "scale=2; $TOTAL_COST * 10" | bc) | \$$(echo "scale=0; $TOTAL_COST * 10 * 12" | bc) |
| 100,000 | \$$(echo "scale=2; $TOTAL_COST * 100" | bc) | \$$(echo "scale=0; $TOTAL_COST * 100 * 12" | bc) |

**🎯 Sweet Spot:** Under 10K visitors/month = under \$20/month
EOF

    echo "✅ Cost estimate: ./aws_cost_estimate.md"
    echo "💰 Estimated monthly cost: \$${TOTAL_COST}"

    # Warn about potential cost issues
    if (( $(echo "$TOTAL_COST > 20" | bc -l) )); then
        echo "⚠️  HIGH COST WARNING: Over \$20/month!"
        echo "🔍 Review your traffic expectations"
    fi
}

create_permission_tests() {
    echo "🧪 Creating permission test commands..."

    cat > "./test_aws_permissions.sh" << 'EOF'
#!/bin/bash
# AWS Permission Test Script
# Run this to verify your IAM setup works BEFORE deploying

echo "🧪 Testing AWS Permissions for ACCID Deployment"
echo "================================================"

# Test 1: Basic AWS CLI access
echo "🔍 Test 1: AWS CLI Access"
if aws sts get-caller-identity >/dev/null 2>&1; then
    echo "✅ AWS CLI configured and working"
    AWS_ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
    echo "   Account: $AWS_ACCOUNT"
else
    echo "❌ AWS CLI not configured or credentials invalid"
    echo "🔧 Fix: aws configure"
    exit 1
fi

# Test 2: S3 bucket creation permissions
echo ""
echo "🔍 Test 2: S3 Bucket Creation"
TEST_BUCKET="accid-test-$(date +%s)"
if aws s3 mb "s3://$TEST_BUCKET" --region us-east-1 >/dev/null 2>&1; then
    echo "✅ Can create S3 buckets"
    # Clean up test bucket
    aws s3 rb "s3://$TEST_BUCKET" >/dev/null 2>&1
else
    echo "❌ Cannot create S3 buckets"
    echo "🔧 Fix: Add s3:CreateBucket permission"
fi

# Test 3: S3 object upload permissions
echo ""
echo "🔍 Test 3: S3 Object Upload"
echo "test content" > /tmp/accid-test.txt
if aws s3 cp /tmp/accid-test.txt "s3://${DEV_PROJECT}-test-bucket/test.txt" >/dev/null 2>&1; then
    echo "✅ Can upload to S3"
else
    echo "❌ Cannot upload to S3"
    echo "🔧 Fix: Add s3:PutObject permission"
fi

# Test 4: CloudFront permissions
echo ""
echo "🔍 Test 4: CloudFront Access"
if aws cloudfront list-distributions >/dev/null 2>&1; then
    echo "✅ Can access CloudFront"
else
    echo "❌ Cannot access CloudFront"
    echo "🔧 Fix: Add cloudfront:ListDistributions permission"
fi

# Test 5: IAM permissions (read-only test)
echo ""
echo "🔍 Test 5: IAM Read Access"
if aws iam get-user >/dev/null 2>&1; then
    echo "✅ Can read IAM information"
else
    echo "❌ Cannot read IAM information"
    echo "💡 This is often normal for deployment-only users"
fi

echo ""
echo "🎉 Permission Test Complete!"
echo "📋 If any tests failed, check the generated IAM policies"
rm -f /tmp/accid-test.txt
EOF

    chmod +x "./test_aws_permissions.sh"
    echo "✅ Permission tests: ./test_aws_permissions.sh"
}

generate_deployment_checklist() {
    echo "📋 Generating deployment checklist..."

    cat > "./aws_deployment_checklist.md" << EOF
# ✅ AWS Deployment Checklist for $DEV_PROJECT

## Pre-Deployment (Do This First!)

### 1. 🔐 IAM Setup
- [ ] Create IAM user: \`accid-${DEV_PROJECT}-deploy\`
- [ ] Attach policy: \`./aws_static_website_policy.json\`
- [ ] Generate access keys
- [ ] Test permissions: \`./test_aws_permissions.sh\`

### 2. 💰 Cost Protection
- [ ] Set up billing alerts (\$10, \$50, \$100)
- [ ] Review cost estimate: \`./aws_cost_estimate.md\`
- [ ] Enable cost anomaly detection
- [ ] Set up daily cost monitoring

### 3. 🪣 Resource Naming
- [ ] Staging bucket: \`${DEV_PROJECT}-staging-\$(date +%s)\`
- [ ] Production bucket: \`${DEV_PROJECT}-prod-\$(date +%s)\`
- [ ] CloudFront distributions: Create after buckets

## Deployment Steps

### 4. 🚀 Create Infrastructure
\`\`\`bash
# Create buckets
aws s3 mb s3://${DEV_PROJECT}-staging-\$(date +%s) --region ${PRIMARY_REGION}
aws s3 mb s3://${DEV_PROJECT}-prod-\$(date +%s) --region ${PRIMARY_REGION}

# Enable website hosting
aws s3 website s3://${DEV_PROJECT}-staging-* --index-document index.html
aws s3 website s3://${DEV_PROJECT}-prod-* --index-document index.html
\`\`\`

### 5. 🌐 Configure CDN (if selected)
\`\`\`bash
# Create CloudFront distribution
aws cloudfront create-distribution --distribution-config file://cloudfront-config.json
\`\`\`

### 6. 🔍 Verify Everything
- [ ] Upload test file to staging
- [ ] Check website loads correctly
- [ ] Verify CloudFront distribution (if used)
- [ ] Test custom domain (if configured)

## Post-Deployment Monitoring

### 7. 📊 Set Up Monitoring
- [ ] Check AWS billing dashboard daily for first week
- [ ] Monitor CloudWatch metrics
- [ ] Set up error alerting
- [ ] Test backup/restore procedures

## 🚨 Emergency Procedures

### If Costs Spike Unexpectedly:
1. Check CloudWatch metrics for unusual traffic
2. Review CloudFront cache hit ratio
3. Check for large file transfers
4. Temporarily disable public access if needed

### If Deployment Fails:
1. Run \`./test_aws_permissions.sh\`
2. Check IAM policy attachments
3. Verify bucket names and regions
4. Check AWS CLI configuration

## ✅ Success Criteria
- [ ] Website loads from staging URL
- [ ] Website loads from production URL
- [ ] Daily costs under \$2 for first month
- [ ] No permission errors in logs
- [ ] Custom domain working (if configured)

**Generated by ACCID Permission Creator** 🔐
EOF

    echo "✅ Deployment checklist: ./aws_deployment_checklist.md"
}

# ============================================================================
# MAIN PERMISSION CREATOR ENTRY POINT
# ============================================================================

if [[ "$1" == "--create-permissions" ]]; then
    create_aws_permissions

    echo ""
    echo "🎉 AWS PERMISSION CREATOR COMPLETE!"
    echo "=================================="
    echo "📄 IAM Policies: ./aws_*_policy.json"
    echo "💰 Cost Estimate: ./aws_cost_estimate.md"
    echo "🧪 Permission Tests: ./test_aws_permissions.sh"
    echo "📋 Deployment Guide: ./aws_deployment_checklist.md"
    echo ""
    echo "🚀 Next: Run ./test_aws_permissions.sh to verify setup"
fi