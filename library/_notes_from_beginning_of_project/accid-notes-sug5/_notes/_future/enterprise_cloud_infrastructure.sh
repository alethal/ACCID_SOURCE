# ============================================================================
# ENTERPRISE CLOUD INFRASTRUCTURE AUTOMATION
# One config → Full cloud infrastructure with proper permissions
# ============================================================================

# Add to .accid_master_config.sh:

# ============================================================================
# SECTION 9: CLOUD INFRASTRUCTURE CONFIGURATION
# ============================================================================

# Cloud Provider Selection
SETUP_AWS_INFRASTRUCTURE="false"
SETUP_GCP_INFRASTRUCTURE="false"
SETUP_AZURE_INFRASTRUCTURE="false"

# AWS Configuration
AWS_PROFILE="accid-deploy"
AWS_REGION="us-east-1"
AWS_ACCESS_KEY_ID=""
AWS_SECRET_ACCESS_KEY=""
AWS_ACCOUNT_ID=""

# AWS Resources to Create
AWS_CREATE_S3_BUCKETS="true"
AWS_CREATE_CLOUDFRONT="true"
AWS_CREATE_ROUTE53="true"
AWS_CREATE_CLOUDWATCH="true"
AWS_CREATE_IAM_ROLES="true"
AWS_CREATE_LAMBDA="false"
AWS_CREATE_RDS="false"
AWS_CREATE_ECS="false"

# GCP Configuration
GCP_PROJECT_ID=""
GCP_SERVICE_ACCOUNT_KEY=""
GCP_REGION="us-central1"

# GCP Resources to Create
GCP_CREATE_STORAGE_BUCKETS="true"
GCP_CREATE_CDN="true"
GCP_CREATE_CLOUD_BUILD="true"
GCP_CREATE_IAM_ROLES="true"
GCP_CREATE_CLOUD_RUN="false"
GCP_CREATE_CLOUD_SQL="false"

# Azure Configuration
AZURE_SUBSCRIPTION_ID=""
AZURE_TENANT_ID=""
AZURE_CLIENT_ID=""
AZURE_CLIENT_SECRET=""
AZURE_RESOURCE_GROUP=""

# Domain Configuration
DOMAIN_NAME=""                    # e.g., "myapp.com"
STAGING_SUBDOMAIN="staging"       # staging.myapp.com
PROD_SUBDOMAIN=""                 # myapp.com (empty = root)
DEV_SUBDOMAIN="dev"              # dev.myapp.com

# ============================================================================
# AWS INFRASTRUCTURE AUTOMATION
# ============================================================================

setup_aws_infrastructure() {
    echo "☁️ Setting up AWS infrastructure for $DEV_PROJECT..."

    # Test AWS credentials first
    if ! test_aws_credentials; then
        echo "❌ AWS credentials not working. Please configure AWS CLI first."
        return 1
    fi

    echo "🏗️ Creating AWS infrastructure..."

    # Create S3 buckets with proper permissions
    create_aws_s3_buckets

    # Create CloudFront distributions
    if [[ "$AWS_CREATE_CLOUDFRONT" == "true" ]]; then
        create_aws_cloudfront_distributions
    fi

    # Set up Route53 DNS
    if [[ "$AWS_CREATE_ROUTE53" == "true" && -n "$DOMAIN_NAME" ]]; then
        setup_aws_route53_dns
    fi

    # Create IAM roles and policies
    if [[ "$AWS_CREATE_IAM_ROLES" == "true" ]]; then
        create_aws_iam_roles
    fi

    # Set up CloudWatch monitoring
    if [[ "$AWS_CREATE_CLOUDWATCH" == "true" ]]; then
        setup_aws_cloudwatch
    fi

    echo "✅ AWS infrastructure setup complete!"
}

create_aws_s3_buckets() {
    echo "🪣 Creating S3 buckets with proper permissions..."

    # Define bucket names
    local staging_bucket="${DEV_PROJECT}-staging-${RANDOM}"
    local prod_bucket="${DEV_PROJECT}-prod-${RANDOM}"
    local assets_bucket="${DEV_PROJECT}-assets-${RANDOM}"

    # Create staging bucket
    aws s3 mb "s3://$staging_bucket" --region "$AWS_REGION"

    # Create production bucket
    aws s3 mb "s3://$prod_bucket" --region "$AWS_REGION"

    # Create assets bucket
    aws s3 mb "s3://$assets_bucket" --region "$AWS_REGION"

    # Configure buckets for static website hosting
    configure_s3_static_hosting "$staging_bucket"
    configure_s3_static_hosting "$prod_bucket"

    # Set up CORS for assets bucket
    setup_s3_cors "$assets_bucket"

    # Save bucket names to config
    echo "AWS_S3_BUCKET_STAGING=\"$staging_bucket\"" >> "$MASTER_CONFIG"
    echo "AWS_S3_BUCKET_PROD=\"$prod_bucket\"" >> "$MASTER_CONFIG"
    echo "AWS_S3_BUCKET_ASSETS=\"$assets_bucket\"" >> "$MASTER_CONFIG"

    echo "✅ S3 buckets created:"
    echo "   📦 Staging: $staging_bucket"
    echo "   📦 Production: $prod_bucket"
    echo "   📦 Assets: $assets_bucket"
}

configure_s3_static_hosting() {
    local bucket_name="$1"

    # Enable static website hosting
    aws s3 website "s3://$bucket_name" \
        --index-document index.html \
        --error-document error.html

    # Set bucket policy for public read access
    cat > "/tmp/${bucket_name}-policy.json" << EOF
{
    "Version": "2012-10-17",
    "Statement": [
        {
            "Sid": "PublicReadGetObject",
            "Effect": "Allow",
            "Principal": "*",
            "Action": "s3:GetObject",
            "Resource": "arn:aws:s3:::${bucket_name}/*"
        }
    ]
}
EOF

    aws s3api put-bucket-policy \
        --bucket "$bucket_name" \
        --policy "file:///tmp/${bucket_name}-policy.json"

    # Enable versioning
    aws s3api put-bucket-versioning \
        --bucket "$bucket_name" \
        --versioning-configuration Status=Enabled

    #