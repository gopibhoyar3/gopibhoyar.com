#!/usr/bin/env bash
# =============================================================================
# setup-dynamodb.sh — Create the DynamoDB subscribers table
#
# Prerequisites:
#   - AWS CLI v2 installed and configured (aws configure)
#   - IAM user/role with dynamodb:CreateTable permission
#
# Usage:
#   bash infrastructure/setup-dynamodb.sh
#   bash infrastructure/setup-dynamodb.sh --region eu-west-1 --table my-subscribers
# =============================================================================

set -euo pipefail

# ── Defaults (override via flags below) ──────────────────────────────────────
AWS_REGION="${AWS_REGION:-us-east-1}"
TABLE_NAME="${DYNAMODB_TABLE_NAME:-subscribers}"

# ── Parse optional flags ──────────────────────────────────────────────────────
while [[ $# -gt 0 ]]; do
  case "$1" in
    --region) AWS_REGION="$2"; shift 2 ;;
    --table)  TABLE_NAME="$2"; shift 2 ;;
    *) echo "Unknown flag: $1" >&2; exit 1 ;;
  esac
done

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  DynamoDB Table Setup"
echo "  Region : $AWS_REGION"
echo "  Table  : $TABLE_NAME"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# ── Check if table already exists ─────────────────────────────────────────────
if aws dynamodb describe-table \
  --table-name "$TABLE_NAME" \
  --region "$AWS_REGION" \
  --output text > /dev/null 2>&1; then
  echo "✓ Table '$TABLE_NAME' already exists — skipping creation."
  exit 0
fi

# ── Create the table ──────────────────────────────────────────────────────────
echo "Creating table '$TABLE_NAME'..."

aws dynamodb create-table \
  --region "$AWS_REGION" \
  --table-name "$TABLE_NAME" \
  --attribute-definitions \
    AttributeName=email,AttributeType=S \
  --key-schema \
    AttributeName=email,KeyType=HASH \
  --billing-mode PAY_PER_REQUEST \
  --tags \
    Key=Project,Value=waitlist \
    Key=ManagedBy,Value=cli \
  --output json

# ── Wait until the table is active ────────────────────────────────────────────
echo "Waiting for table to become ACTIVE..."

aws dynamodb wait table-exists \
  --table-name "$TABLE_NAME" \
  --region "$AWS_REGION"

# ── Enable Point-in-Time Recovery (PITR) ──────────────────────────────────────
echo "Enabling Point-in-Time Recovery..."

aws dynamodb update-continuous-backups \
  --table-name "$TABLE_NAME" \
  --region "$AWS_REGION" \
  --point-in-time-recovery-specification PointInTimeRecoveryEnabled=true \
  --output json > /dev/null

# ── Print summary ──────────────────────────────────────────────────────────────
echo ""
echo "✅ DynamoDB table '$TABLE_NAME' is ready."
echo ""
echo "Table schema:"
echo "  Partition key : email (String)"
echo "  Attributes    : created_at, status, source"
echo "  Billing       : PAY_PER_REQUEST (no capacity planning needed)"
echo "  PITR          : Enabled (30-day rollback window)"
echo ""
echo "Add this to your .env.local:"
echo "  DYNAMODB_TABLE_NAME=$TABLE_NAME"
echo "  AWS_REGION=$AWS_REGION"
