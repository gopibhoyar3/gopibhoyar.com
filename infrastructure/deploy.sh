#!/usr/bin/env bash
# =============================================================================
# deploy.sh — Deploy the careerspage app to AWS
#
# Architecture deployed:
#   Static assets (JS/CSS/images) → S3 bucket → CloudFront distribution
#   Server functions (API routes) → Lambda (via OpenNext) → API Gateway
#
# Prerequisites:
#   - Node.js 20+
#   - AWS CLI v2 configured (aws configure)
#   - Required IAM permissions:
#       s3:*, cloudfront:*, lambda:*, apigateway:*, iam:PassRole
#
# Usage:
#   bash infrastructure/deploy.sh
#
# Environment variables (can also be set in .env.production):
#   AWS_REGION, S3_BUCKET_NAME, CLOUDFRONT_DISTRIBUTION_ID,
#   LAMBDA_FUNCTION_NAME, LAMBDA_ROLE_ARN
# =============================================================================

set -euo pipefail

# ── Load .env.production if present ──────────────────────────────────────────
if [[ -f ".env.production" ]]; then
  echo "Loading .env.production..."
  # Export only non-comment, non-empty lines
  set -a
  # shellcheck disable=SC1091
  source <(grep -v '^\s*#' .env.production | grep -v '^\s*$')
  set +a
fi

# ── Configuration (required) ──────────────────────────────────────────────────
AWS_REGION="${AWS_REGION:?AWS_REGION is not set}"
S3_BUCKET_NAME="${S3_BUCKET_NAME:?S3_BUCKET_NAME is not set}"
LAMBDA_FUNCTION_NAME="${LAMBDA_FUNCTION_NAME:-careerspage-server}"
LAMBDA_ROLE_ARN="${LAMBDA_ROLE_ARN:?LAMBDA_ROLE_ARN is not set}"

# Optional: set CLOUDFRONT_DISTRIBUTION_ID to trigger a cache invalidation
CLOUDFRONT_DISTRIBUTION_ID="${CLOUDFRONT_DISTRIBUTION_ID:-}"

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  Careerspage Deployment"
echo "  Region   : $AWS_REGION"
echo "  S3 Bucket: $S3_BUCKET_NAME"
echo "  Lambda   : $LAMBDA_FUNCTION_NAME"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# ── Step 1: Install dependencies ──────────────────────────────────────────────
echo ""
echo "[1/6] Installing dependencies..."
npm ci --prefer-offline

# ── Step 2: Build with OpenNext ───────────────────────────────────────────────
echo ""
echo "[2/6] Building with OpenNext..."
npx open-next@latest build

# Output structure after open-next build:
#   .open-next/
#     assets/          → static files for S3
#     server-functions/
#       default/       → Lambda zip for server/API routes

# ── Step 3: Create S3 bucket (idempotent) ─────────────────────────────────────
echo ""
echo "[3/6] Ensuring S3 bucket exists..."

if aws s3api head-bucket --bucket "$S3_BUCKET_NAME" --region "$AWS_REGION" 2>/dev/null; then
  echo "  Bucket already exists."
else
  echo "  Creating bucket $S3_BUCKET_NAME..."
  if [[ "$AWS_REGION" == "us-east-1" ]]; then
    aws s3api create-bucket \
      --bucket "$S3_BUCKET_NAME" \
      --region "$AWS_REGION"
  else
    aws s3api create-bucket \
      --bucket "$S3_BUCKET_NAME" \
      --region "$AWS_REGION" \
      --create-bucket-configuration LocationConstraint="$AWS_REGION"
  fi

  # Block all public access (CloudFront uses OAC to access the bucket)
  aws s3api put-public-access-block \
    --bucket "$S3_BUCKET_NAME" \
    --public-access-block-configuration \
      "BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true"
fi

# ── Step 4: Upload static assets to S3 ───────────────────────────────────────
echo ""
echo "[4/6] Uploading static assets to S3..."

# No --delete on hashed assets: old content-hashed files are harmless and keeping them
# prevents 404s while CloudFront invalidation is still propagating.
aws s3 sync .open-next/assets/ "s3://$S3_BUCKET_NAME/" \
  --region "$AWS_REGION" \
  --cache-control "public, max-age=31536000, immutable" \
  --exclude "*.html" \
  --exclude "pdfs/*"

# HTML: short TTL
aws s3 sync .open-next/assets/ "s3://$S3_BUCKET_NAME/" \
  --region "$AWS_REGION" \
  --cache-control "public, max-age=0, must-revalidate" \
  --include "*.html" \
  --exclude "pdfs/*"

# favicon.svg: short TTL + explicit SVG content-type so browsers treat it as an icon
aws s3 cp .open-next/assets/favicon.svg "s3://$S3_BUCKET_NAME/favicon.svg" \
  --region "$AWS_REGION" \
  --content-type "image/svg+xml" \
  --cache-control "public, max-age=0, must-revalidate"

echo "  Assets uploaded."

# ── Step 5: Deploy Lambda function ────────────────────────────────────────────
echo ""
echo "[5/6] Deploying Lambda function..."

# Package the server function
LAMBDA_ZIP=".open-next/server-functions/default.zip"

if [[ ! -f "$LAMBDA_ZIP" ]]; then
  echo "  Zipping server function..."
  (cd .open-next/server-functions/default && zip -r "../default.zip" . -q)
fi

# Shared env vars block used for both create and update (JSON format supports spaces in values)
LAMBDA_ENV_VARS=$(cat <<EOF
{
  "Variables": {
    "NODE_ENV": "production",
    "DYNAMODB_TABLE_NAME": "${DYNAMODB_TABLE_NAME:-careerspage-subscribers}",
    "SES_FROM_EMAIL": "${SES_FROM_EMAIL:-}",
    "SES_FROM_NAME": "${SES_FROM_NAME:-Gopi Bhoyar}",
    "NEXT_PUBLIC_APP_NAME": "${NEXT_PUBLIC_APP_NAME:-gopibhoyar.com}",
    "NEXT_PUBLIC_APP_URL": "${NEXT_PUBLIC_APP_URL:-}",
    "CORS_ALLOWED_ORIGIN": "${CORS_ALLOWED_ORIGIN:-}",
    "ISSUES_TABLE_NAME": "${ISSUES_TABLE_NAME:-careerspage-issues}",
    "PDF_URL": "${PDF_URL:-}",
    "RESEND_API_KEY": "${RESEND_API_KEY:-}",
    "OTP_TABLE_NAME": "${OTP_TABLE_NAME:-careerspage-otps}",
    "CACHE_BUCKET_NAME": "${S3_BUCKET_NAME}",
    "CACHE_BUCKET_KEY_PREFIX": "cache",
    "CACHE_BUCKET_REGION": "${AWS_REGION}"
  }
}
EOF
)

# Check if function exists
if aws lambda get-function \
  --function-name "$LAMBDA_FUNCTION_NAME" \
  --region "$AWS_REGION" \
  --output text > /dev/null 2>&1; then

  echo "  Updating existing Lambda function code..."
  aws lambda update-function-code \
    --function-name "$LAMBDA_FUNCTION_NAME" \
    --zip-file "fileb://$LAMBDA_ZIP" \
    --region "$AWS_REGION" \
    --output json > /dev/null

  aws lambda wait function-updated \
    --function-name "$LAMBDA_FUNCTION_NAME" \
    --region "$AWS_REGION"

  echo "  Updating Lambda environment variables..."
  aws lambda update-function-configuration \
    --function-name "$LAMBDA_FUNCTION_NAME" \
    --environment "$LAMBDA_ENV_VARS" \
    --region "$AWS_REGION" \
    --output json > /dev/null

  aws lambda wait function-updated \
    --function-name "$LAMBDA_FUNCTION_NAME" \
    --region "$AWS_REGION"

else
  echo "  Creating new Lambda function..."
  aws lambda create-function \
    --function-name "$LAMBDA_FUNCTION_NAME" \
    --runtime "nodejs20.x" \
    --role "$LAMBDA_ROLE_ARN" \
    --handler "index.handler" \
    --zip-file "fileb://$LAMBDA_ZIP" \
    --timeout 30 \
    --memory-size 512 \
    --environment "$LAMBDA_ENV_VARS" \
    --region "$AWS_REGION" \
    --output json > /dev/null

  aws lambda wait function-active \
    --function-name "$LAMBDA_FUNCTION_NAME" \
    --region "$AWS_REGION"
fi

echo "  Lambda deployed."

# ── Step 6: Invalidate CloudFront cache ───────────────────────────────────────
if [[ -n "$CLOUDFRONT_DISTRIBUTION_ID" ]]; then
  echo ""
  echo "[6/6] Invalidating CloudFront cache..."
  INVALIDATION_ID=$(aws cloudfront create-invalidation \
    --distribution-id "$CLOUDFRONT_DISTRIBUTION_ID" \
    --paths "/*" \
    --query 'Invalidation.Id' \
    --output text)
  echo "  Invalidation created: $INVALIDATION_ID"
  echo "  (Takes ~1-2 minutes to propagate globally)"
else
  echo ""
  echo "[6/6] Skipping CloudFront invalidation (CLOUDFRONT_DISTRIBUTION_ID not set)"
fi

# ── Done ──────────────────────────────────────────────────────────────────────
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "✅ Deployment complete!"
echo ""
echo "  S3 bucket  : s3://$S3_BUCKET_NAME"
echo "  Lambda     : $LAMBDA_FUNCTION_NAME"
if [[ -n "$CLOUDFRONT_DISTRIBUTION_ID" ]]; then
  echo "  CloudFront : $CLOUDFRONT_DISTRIBUTION_ID (invalidating...)"
fi
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
