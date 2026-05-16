#!/usr/bin/env bash
# =============================================================================
# setup-ses-domain-dkim.sh — Verify a sending domain in SES with Easy DKIM
#
# Registers the domain with SES v2 and prints the three CNAME records you
# need to add to your DNS provider (Squarespace, Cloudflare, etc.).
#
# Usage:
#   bash infrastructure/setup-ses-domain-dkim.sh --domain gopibhoyar.com
#   bash infrastructure/setup-ses-domain-dkim.sh --domain gopibhoyar.com --region us-east-1
# =============================================================================

set -euo pipefail

AWS_REGION="${AWS_REGION:-us-east-1}"
DOMAIN=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --domain)  DOMAIN="$2"; shift 2 ;;
    --region)  AWS_REGION="$2"; shift 2 ;;
    *) echo "Unknown flag: $1" >&2; exit 1 ;;
  esac
done

if [[ -z "$DOMAIN" ]]; then
  echo "Error: --domain flag is required." >&2
  echo "Usage: bash infrastructure/setup-ses-domain-dkim.sh --domain gopibhoyar.com" >&2
  exit 1
fi

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  SES Domain DKIM Setup"
echo "  Region : $AWS_REGION"
echo "  Domain : $DOMAIN"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# ── Create or re-use the SES domain identity ──────────────────────────────────
if aws sesv2 get-email-identity \
     --email-identity "$DOMAIN" \
     --region "$AWS_REGION" >/dev/null 2>&1; then
  echo "Domain identity already exists in SES. Reading DKIM tokens..."
else
  echo "Creating SES domain identity with Easy DKIM..."
  aws sesv2 create-email-identity \
    --email-identity "$DOMAIN" \
    --region "$AWS_REGION" \
    --output json >/dev/null
fi

# ── Fetch DKIM tokens ─────────────────────────────────────────────────────────
TOKENS_RAW=$(aws sesv2 get-email-identity \
  --email-identity "$DOMAIN" \
  --region "$AWS_REGION" \
  --query 'DkimAttributes.Tokens' \
  --output text)

DKIM_STATUS=$(aws sesv2 get-email-identity \
  --email-identity "$DOMAIN" \
  --region "$AWS_REGION" \
  --query 'DkimAttributes.Status' \
  --output text)

VERIFY_STATUS=$(aws sesv2 get-email-identity \
  --email-identity "$DOMAIN" \
  --region "$AWS_REGION" \
  --query 'VerificationStatus' \
  --output text)

if [[ -z "$TOKENS_RAW" || "$TOKENS_RAW" == "None" ]]; then
  echo "Error: SES returned no DKIM tokens for $DOMAIN." >&2
  echo "Open the SES console → Verified identities → $DOMAIN and confirm Easy DKIM is enabled." >&2
  exit 1
fi

read -r -a TOKENS <<< "$TOKENS_RAW"

# ── Print DNS records ─────────────────────────────────────────────────────────
echo ""
echo "Current SES status:"
echo "  Domain verification : $VERIFY_STATUS"
echo "  DKIM status         : $DKIM_STATUS"
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  Add these 3 CNAME records to your DNS"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

for token in "${TOKENS[@]}"; do
  echo "  Type  : CNAME"
  echo "  Host  : ${token}._domainkey"
  echo "  Data  : ${token}.dkim.amazonses.com"
  echo ""
done

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  How to add these in Squarespace"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "  1. Log in to Squarespace → Domains → $DOMAIN"
echo "  2. Click 'DNS Settings' (or 'Advanced Settings')"
echo "  3. Scroll to 'Custom Records' and click 'Add Record'"
echo "  4. For each of the 3 records above:"
echo "       Type  → CNAME"
echo "       Host  → paste the Host value above (no domain suffix needed)"
echo "       Data  → paste the Data value above"
echo "  5. Save each record."
echo ""
echo "  NOTE: Squarespace shows the Host field without the domain."
echo "  Enter only the prefix, e.g. 'abc123._domainkey', not"
echo "  'abc123._domainkey.$DOMAIN'."
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  After adding the records"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "  Check DKIM status (run this after a few minutes):"
echo ""
echo "    aws sesv2 get-email-identity \\"
echo "      --email-identity $DOMAIN \\"
echo "      --region $AWS_REGION \\"
echo "      --query '{verification:VerificationStatus,dkim:DkimAttributes.Status}'"
echo ""
echo "  You want both values to be SUCCESS."
echo "  SES checks DNS continuously — it can take a few minutes up to 72 hours."
echo ""
