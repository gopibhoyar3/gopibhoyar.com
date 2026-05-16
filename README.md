# Waitlist MVP

A production-ready one-page waitlist website built with Next.js 15, AWS DynamoDB, and AWS SES. Deployed serverlessly on AWS via OpenNext (S3 + CloudFront for assets, Lambda + API Gateway for the API).

---

## Table of Contents

1. [Architecture](#architecture)
2. [Tech Stack](#tech-stack)
3. [Project Structure](#project-structure)
4. [Prerequisites](#prerequisites)
5. [Local Development Setup](#local-development-setup)
6. [AWS: DynamoDB Setup](#aws-dynamodb-setup)
7. [AWS: SES Setup](#aws-ses-setup)
8. [Environment Variables](#environment-variables)
9. [Running Locally](#running-locally)
10. [Testing the API](#testing-the-api)
11. [Deployment to AWS](#deployment-to-aws)
12. [Production Best Practices](#production-best-practices)
13. [Troubleshooting](#troubleshooting)

---

## Architecture

```
User Browser
    │
    ├── Static Assets (HTML/CSS/JS)
    │       └── CloudFront → S3 Bucket
    │
    └── API Calls  POST /api/subscribe
            └── CloudFront → API Gateway → Lambda (OpenNext)
                    ├── DynamoDB  (store email, prevent duplicates)
                    └── SES       (send confirmation email)
```

**Key design decisions:**
- Single Next.js 15 App Router app — no separate backend service to manage
- OpenNext converts the app into Lambda-compatible functions at build time
- DynamoDB `ConditionExpression` provides atomic duplicate prevention (no extra read needed)
- SES confirmation email is fire-and-forget — a SES failure does NOT fail the user's request
- All logs are structured JSON for CloudWatch Logs Insights queries
- API responses target < 200ms (DynamoDB + fire-and-forget SES)

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 15 (App Router), TypeScript, TailwindCSS |
| API | Next.js API Routes (Edge-compatible) |
| Database | AWS DynamoDB (on-demand / PAY_PER_REQUEST) |
| Email | AWS SES v2 |
| Deployment | OpenNext → Lambda + API Gateway + S3 + CloudFront |
| AWS SDK | v3 (`@aws-sdk/client-dynamodb`, `@aws-sdk/client-ses`) |

---

## Project Structure

```
.
├── src/
│   ├── app/
│   │   ├── page.tsx              # Landing page (hero, form, features)
│   │   ├── layout.tsx            # Root layout, SEO metadata, fonts
│   │   ├── globals.css           # TailwindCSS base + custom utilities
│   │   └── api/
│   │       └── subscribe/
│   │           └── route.ts      # POST /api/subscribe handler
│   ├── components/
│   │   ├── WaitlistForm.tsx      # Email capture form (all states)
│   │   └── Toast.tsx             # Floating notification component
│   ├── lib/
│   │   ├── dynamodb.ts           # DynamoDB client + data access
│   │   ├── ses.ts                # SES client + email templates
│   │   ├── validation.ts         # Email validation (shared client/server)
│   │   └── logger.ts             # CloudWatch-friendly structured logger
│   └── config/
│       └── env.ts                # Centralized env var management
├── infrastructure/
│   ├── setup-dynamodb.sh         # Create DynamoDB table
│   ├── setup-ses.sh              # Verify SES sender email
│   └── deploy.sh                 # Full AWS deployment script
├── .env.example                  # Environment variable template
├── open-next.config.ts           # OpenNext deployment config
├── next.config.ts                # Next.js config (security headers, externals)
├── tailwind.config.ts            # TailwindCSS theme + custom utilities
├── tsconfig.json
└── package.json
```

---

## Prerequisites

Install these before starting:

```bash
# Node.js 20+ (check: node --version)
# Recommended: use nvm
nvm install 20 && nvm use 20

# AWS CLI v2
# macOS:
brew install awscli
# Linux:
curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip"
unzip awscliv2.zip && sudo ./aws/install

# Verify
aws --version   # should print: aws-cli/2.x.x
```

---

## Local Development Setup

### 1. Clone / navigate to the project

```bash
cd waitlist-app   # or wherever you placed this project
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

```bash
cp .env.example .env.local
# Now edit .env.local with your actual values (see Environment Variables section)
```

### 4. Create an IAM user for local development

In the AWS Console → IAM → Users → Create user.

Attach these managed policies (or create a least-privilege custom policy):

```
AmazonDynamoDBFullAccess
AmazonSESFullAccess
```

> For production Lambda, use an **IAM Role** instead — no access keys needed.

Generate access keys and add them to `.env.local`:

```
AWS_ACCESS_KEY_ID=AKIA...
AWS_SECRET_ACCESS_KEY=...
AWS_REGION=us-east-1
```

---

## AWS: DynamoDB Setup

Run the setup script (one-time):

```bash
bash infrastructure/setup-dynamodb.sh
```

To use a custom table name or region:

```bash
bash infrastructure/setup-dynamodb.sh --table my-waitlist --region eu-west-1
```

**What the script does:**
- Creates the `subscribers` table with `email` as the partition key (String)
- Sets billing mode to `PAY_PER_REQUEST` (pay only for reads/writes — ideal for a waitlist)
- Enables Point-in-Time Recovery (PITR) for 35-day rollback window
- Is idempotent — safe to run multiple times

**Manual creation (alternative):**

```bash
aws dynamodb create-table \
  --table-name subscribers \
  --attribute-definitions AttributeName=email,AttributeType=S \
  --key-schema AttributeName=email,KeyType=HASH \
  --billing-mode PAY_PER_REQUEST \
  --region us-east-1
```

**Table schema:**

| Field | Type | Description |
|---|---|---|
| `email` | String (PK) | Subscriber's email address |
| `created_at` | String | ISO-8601 signup timestamp |
| `status` | String | `active` or `unsubscribed` |
| `source` | String | Traffic source (e.g. `website`, `twitter`) |

---

## AWS: SES Setup

### Step 1 — Verify your sender email

```bash
bash infrastructure/setup-ses.sh --email hello@yourdomain.com
```

Check your inbox and click the AWS verification link.

### Step 2 — Verify the status

```bash
aws ses get-identity-verification-attributes \
  --identities hello@yourdomain.com \
  --region us-east-1
```

You should see `"VerificationStatus": "Success"`.

### Step 3 — Sandbox vs. Production

By default, AWS SES puts new accounts in **Sandbox mode**:
- Only verified sender addresses can send
- Only verified recipient addresses can receive

**To test locally in sandbox mode**, verify your own email as a recipient:

```bash
aws ses verify-email-identity --email-address you@gmail.com --region us-east-1
```

**To move out of sandbox (required for real users):**

1. AWS Console → SES → Account Dashboard
2. Click **Request production access**
3. Fill in use case (waitlist confirmation emails, ~1 email per signup, opt-in)
4. AWS typically approves within 24 hours

---

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `AWS_REGION` | Yes | AWS region for DynamoDB + SES |
| `AWS_ACCESS_KEY_ID` | Local only | IAM access key (not needed in Lambda) |
| `AWS_SECRET_ACCESS_KEY` | Local only | IAM secret key (not needed in Lambda) |
| `DYNAMODB_TABLE_NAME` | Yes | DynamoDB table name (default: `subscribers`) |
| `SES_FROM_EMAIL` | Yes | Verified SES sender address |
| `SES_FROM_NAME` | No | Display name for sender (default: `Waitlist`) |
| `NEXT_PUBLIC_APP_NAME` | No | App name shown in UI + emails |
| `NEXT_PUBLIC_APP_TAGLINE` | No | Hero subtitle text |
| `NEXT_PUBLIC_APP_URL` | No | Public URL (used in emails + CORS) |
| `CORS_ALLOWED_ORIGIN` | No | Restrict CORS to this origin in production |

---

## Running Locally

```bash
# Start the dev server with Turbopack (fast HMR)
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

```bash
# Type-check without building
npm run type-check

# Lint
npm run lint
```

---

## Testing the API

### With curl

**Successful signup:**
```bash
curl -X POST http://localhost:3000/api/subscribe \
  -H "Content-Type: application/json" \
  -d '{"email": "test@example.com", "source": "curl-test"}' \
  | jq
```

Expected response (201):
```json
{
  "success": true,
  "message": "You're on the list! Check your inbox for a confirmation email. 🎉"
}
```

**Duplicate email (409):**
```bash
curl -X POST http://localhost:3000/api/subscribe \
  -H "Content-Type: application/json" \
  -d '{"email": "test@example.com"}' \
  -w "\nHTTP %{http_code}\n"
```

Expected response (409):
```json
{
  "success": false,
  "error": "This email is already on our waitlist!"
}
```

**Invalid email (400):**
```bash
curl -X POST http://localhost:3000/api/subscribe \
  -H "Content-Type: application/json" \
  -d '{"email": "not-an-email"}'
```

Expected response (400):
```json
{
  "success": false,
  "error": "Please enter a valid email address."
}
```

### Verify data in DynamoDB

```bash
# List all subscribers
aws dynamodb scan \
  --table-name subscribers \
  --region us-east-1 \
  | jq '.Items'

# Get a specific subscriber
aws dynamodb get-item \
  --table-name subscribers \
  --key '{"email": {"S": "test@example.com"}}' \
  --region us-east-1
```

---

## Deployment to AWS

### Quick deploy

```bash
# 1. Create a .env.production with your production values
cp .env.example .env.production
# Edit .env.production with real values

# 2. Create an IAM Role for Lambda (one-time setup):
#    - Go to IAM → Roles → Create role → AWS service → Lambda
#    - Attach: AmazonDynamoDBFullAccess, AmazonSESFullAccess, AWSLambdaBasicExecutionRole
#    - Copy the Role ARN

# 3. Set deployment variables
export AWS_REGION=us-east-1
export S3_BUCKET_NAME=waitlist-assets-YOUR_ACCOUNT_ID
export LAMBDA_FUNCTION_NAME=waitlist-server
export LAMBDA_ROLE_ARN=arn:aws:iam::123456789012:role/waitlist-lambda-role

# 4. Deploy
bash infrastructure/deploy.sh
```

### Manual step-by-step deployment

#### Step 1 — Build with OpenNext

```bash
npx open-next@latest build
```

This creates `.open-next/`:
- `assets/` — static files for S3
- `server-functions/default/` — Lambda package

#### Step 2 — Create S3 bucket

```bash
aws s3api create-bucket \
  --bucket waitlist-assets-123456 \
  --region us-east-1

# Block all public access (CloudFront will access via OAC)
aws s3api put-public-access-block \
  --bucket waitlist-assets-123456 \
  --public-access-block-configuration \
    "BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true"
```

#### Step 3 — Upload static assets

```bash
# Hashed assets (immutable — cache 1 year)
aws s3 sync .open-next/assets/ s3://waitlist-assets-123456/ \
  --cache-control "public, max-age=31536000, immutable" \
  --exclude "*.html"

# HTML files (no long-term cache)
aws s3 sync .open-next/assets/ s3://waitlist-assets-123456/ \
  --cache-control "public, max-age=0, must-revalidate" \
  --include "*.html"
```

#### Step 4 — Create Lambda function

```bash
# Zip the server function
cd .open-next/server-functions/default && zip -r ../default.zip . && cd -

# Create function
aws lambda create-function \
  --function-name waitlist-server \
  --runtime nodejs20.x \
  --role arn:aws:iam::123456789012:role/waitlist-lambda-role \
  --handler index.handler \
  --zip-file fileb://.open-next/server-functions/default.zip \
  --timeout 30 \
  --memory-size 512 \
  --environment Variables="{ \
    NODE_ENV=production, \
    AWS_REGION=us-east-1, \
    DYNAMODB_TABLE_NAME=subscribers, \
    SES_FROM_EMAIL=hello@yourdomain.com, \
    SES_FROM_NAME=MyProduct, \
    NEXT_PUBLIC_APP_NAME=MyProduct, \
    NEXT_PUBLIC_APP_URL=https://yourdomain.com \
  }" \
  --region us-east-1
```

#### Step 5 — Create API Gateway (HTTP API)

```bash
# Create HTTP API
API_ID=$(aws apigatewayv2 create-api \
  --name waitlist-api \
  --protocol-type HTTP \
  --region us-east-1 \
  --query 'ApiId' --output text)

# Create Lambda integration
INTEGRATION_ID=$(aws apigatewayv2 create-integration \
  --api-id $API_ID \
  --integration-type AWS_PROXY \
  --integration-uri arn:aws:lambda:us-east-1:123456789012:function:waitlist-server \
  --payload-format-version 2.0 \
  --region us-east-1 \
  --query 'IntegrationId' --output text)

# Create catch-all route
aws apigatewayv2 create-route \
  --api-id $API_ID \
  --route-key "ANY /{proxy+}" \
  --target "integrations/$INTEGRATION_ID" \
  --region us-east-1

# Auto-deploy stage
aws apigatewayv2 create-stage \
  --api-id $API_ID \
  --stage-name '$default' \
  --auto-deploy \
  --region us-east-1

# Grant API Gateway permission to invoke Lambda
aws lambda add-permission \
  --function-name waitlist-server \
  --statement-id apigateway-invoke \
  --action lambda:InvokeFunction \
  --principal apigateway.amazonaws.com \
  --source-arn "arn:aws:execute-api:us-east-1:123456789012:$API_ID/*/*" \
  --region us-east-1

echo "API Gateway URL: https://$API_ID.execute-api.us-east-1.amazonaws.com"
```

#### Step 6 — Create CloudFront distribution

Create a CloudFront distribution in the AWS Console or via CLI:

1. **Origins:**
   - S3 origin → your assets bucket (use Origin Access Control)
   - API Gateway origin → your API Gateway URL (for `/api/*` path)

2. **Behaviors:**
   - `/api/*` → API Gateway (no caching, forward all headers)
   - `/_next/static/*` → S3 (cache 1 year)
   - `*` (default) → S3

3. **Enable HTTPS** (free ACM certificate)

4. **Set custom domain** (optional, CNAME your domain to the CloudFront URL)

---

## Production Best Practices

### Security
- [ ] Remove `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` from Lambda — use IAM roles instead
- [ ] Set `CORS_ALLOWED_ORIGIN` to your exact CloudFront domain (not `*`)
- [ ] Enable AWS WAF on the CloudFront distribution to block bots/abuse
- [ ] Set Lambda reserved concurrency to limit blast radius
- [ ] Use AWS Secrets Manager for sensitive config (SES credentials, etc.)

### Performance
- [ ] Lambda memory: 512MB is a good baseline; test 256MB vs 1024MB with AWS Lambda Power Tuning
- [ ] Enable Lambda SnapStart (Java only) or use provisioned concurrency to eliminate cold starts
- [ ] DynamoDB is single-digit ms — the API should easily hit < 50ms p99 after warm

### Cost (estimated for a 10k-subscriber waitlist)
- DynamoDB: ~$0.00 (PAY_PER_REQUEST, tiny traffic)
- Lambda: ~$0.00 (1M free requests/month)
- SES: $0.10 per 1,000 emails
- S3 + CloudFront: ~$0.01–$0.50/month depending on traffic

### Observability
- CloudWatch Logs: All Lambda invocations are logged automatically
- Query structured logs:
  ```
  fields @timestamp, level, message, email, duration_ms
  | filter level = "ERROR"
  | sort @timestamp desc
  ```
- Set a CloudWatch Alarm on Lambda error rate > 1%
- Use Lambda Powertools for Python/TypeScript for tracing (optional upgrade)

### Reliability
- DynamoDB Point-in-Time Recovery (PITR) is enabled by the setup script
- For SES delivery failures, consider adding an SQS dead-letter queue and retry Lambda
- Enable CloudFront access logs for traffic analysis

---

## Troubleshooting

**`Missing required environment variables: AWS_REGION`**
→ Ensure `.env.local` exists and has `AWS_REGION` set. Restart `npm run dev` after editing env files.

**`ConditionalCheckFailedException` in local test but not duplicate**
→ Check you're connecting to the right AWS region and table name.

**SES: `MessageRejected: Email address is not verified`**
→ You're in SES Sandbox mode. Verify the recipient email or request production access.

**SES: `InvalidClientTokenId`**
→ Your `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` are invalid or expired. Regenerate in IAM.

**Lambda cold start > 1s**
→ Reduce Lambda package size (check `node_modules` bloat), increase memory, or use provisioned concurrency.

**CloudFront returns stale HTML**
→ Create a CloudFront invalidation: `aws cloudfront create-invalidation --distribution-id XXXXX --paths "/*"`
