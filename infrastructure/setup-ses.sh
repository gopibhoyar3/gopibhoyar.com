#!/usr/bin/env bash
# =============================================================================
# setup-ses.sh — Verify a sender email address in AWS SES
#
# By default your AWS account is in SES Sandbox mode, which means:
#   - Only verified sender addresses can send email
#   - Only verified recipient addresses can RECEIVE email
#
# For production use, request production access:
#   AWS Console → SES → Account Dashboard → Request production access
#
# Prerequisites:
#   - AWS CLI v2 installed and configured
#   - IAM user/role with ses:VerifyEmailIdentity + ses:GetAccountSendingEnabled
#
# Usage:
#   bash infrastructure/setup-ses.sh --email hello@yourdomain.com
#   bash infrastructure/setup-ses.sh --email hello@yourdomain.com --region us-east-1
# =============================================================================

set -euo pipefail

# ── Defaults ──────────────────────────────────────────────────────────────────
AWS_REGION="${AWS_REGION:-us-east-1}"
FROM_EMAIL=""

# ── Parse flags ───────────────────────────────────────────────────────────────
while [[ $# -gt 0 ]]; do
  case "$1" in
    --email)  FROM_EMAIL="$2"; shift 2 ;;
    --region) AWS_REGION="$2"; shift 2 ;;
    *) echo "Unknown flag: $1" >&2; exit 1 ;;
  esac
done

if [[ -z "$FROM_EMAIL" ]]; then
  echo "Error: --email flag is required." >&2
  echo "Usage: bash setup-ses.sh --email hello@yourdomain.com" >&2
  exit 1
fi

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  SES Email Verification"
echo "  Region : $AWS_REGION"
echo "  Email  : $FROM_EMAIL"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# ── Check SES sending status ──────────────────────────────────────────────────
echo "Checking SES account status..."

SENDING_ENABLED=$(aws ses get-account-sending-enabled \
  --region "$AWS_REGION" \
  --query 'Enabled' \
  --output text 2>/dev/null || echo "true")

if [[ "$SENDING_ENABLED" == "False" ]]; then
  echo "⚠️  WARNING: SES email sending is currently DISABLED on this account."
  echo "   Enable it at: AWS Console → SES → Account Dashboard"
fi

# ── Verify the sender email ───────────────────────────────────────────────────
echo ""
echo "Sending verification email to $FROM_EMAIL..."

aws ses verify-email-identity \
  --email-address "$FROM_EMAIL" \
  --region "$AWS_REGION"

echo ""
echo "✅ Verification email sent to: $FROM_EMAIL"
echo ""
echo "Next steps:"
echo "  1. Open the email from 'Amazon Web Services' and click the verify link."
echo "  2. Once verified, check status with:"
echo "       aws ses list-identities --region $AWS_REGION"
echo "       aws ses get-identity-verification-attributes --identities $FROM_EMAIL --region $AWS_REGION"
echo ""
echo "  3. For production use (remove sandbox restrictions):"
echo "       AWS Console → SES → Account Dashboard → Request production access"
echo ""
echo "Add this to your .env.local:"
echo "  SES_FROM_EMAIL=$FROM_EMAIL"
echo "  SES_FROM_NAME=Waitlist"
echo "  AWS_REGION=$AWS_REGION"
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  SANDBOX MODE REMINDER"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  In sandbox mode, recipient emails must ALSO be verified."
echo "  Verify a test recipient:"
echo "    aws ses verify-email-identity --email-address recipient@example.com --region $AWS_REGION"
