/**
 * POST /api/subscribe
 *
 * Functional flow:
 *  1. Validate runtime environment (assertServerEnv — deferred from module load)
 *  2. Parse & validate request body
 *  3. Normalize email
 *  4. Save to DynamoDB (ConditionExpression prevents duplicates atomically)
 *  5. Await confirmation email via SES
 *  6. Return 201 with a success message that reflects actual outcome
 *
 * Error codes:
 *  400 — invalid / missing email
 *  409 — email already exists
 *  500 — unexpected server error
 *
 * SES policy: the SES call is awaited so the Lambda runtime cannot freeze
 * before it completes. If SES fails the subscriber is still saved; the
 * success message is downgraded to reflect that no email was sent.
 */

import { NextRequest, NextResponse } from "next/server";
import { ConditionalCheckFailedException } from "@/lib/dynamodb";
import { saveSubscriber } from "@/lib/dynamodb";
import { sendConfirmationEmail } from "@/lib/ses";
import { validateEmail } from "@/lib/validation";
import { logger } from "@/lib/logger";
import { assertServerEnv } from "@/config/env";

// ─── CORS ────────────────────────────────────────────────────────────────────
// Needed when the CloudFront frontend domain differs from the API Gateway domain.
// Restrict to your actual frontend origin in production.

const ALLOWED_ORIGIN =
  process.env.NEXT_PUBLIC_APP_URL ?? process.env.CORS_ALLOWED_ORIGIN ?? "*";

const corsHeaders: HeadersInit = {
  "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400",
};

// Handle preflight requests sent by browsers before cross-origin POSTs
export async function OPTIONS(): Promise<NextResponse> {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function parseDeviceType(ua: string): "mobile" | "tablet" | "desktop" | "unknown" {
  if (!ua) return "unknown";
  const lower = ua.toLowerCase();
  if (/tablet|ipad/.test(lower)) return "tablet";
  if (/mobile|android|iphone|ipod/.test(lower)) return "mobile";
  return "desktop";
}

// ─── POST handler ─────────────────────────────────────────────────────────────

export async function POST(request: NextRequest): Promise<NextResponse> {
  const requestId = crypto.randomUUID();
  const startTime = Date.now();

  logger.info("Subscribe request received", { requestId });

  // 0. Validate runtime environment ───────────────────────────────────────────
  // Called here (inside the handler) not at module-import time, so `next build`
  // succeeds without AWS env vars being present in the build environment.
  try {
    assertServerEnv();
  } catch (error) {
    logger.error("Server misconfiguration", error, { requestId });
    return NextResponse.json(
      { success: false, error: "Server configuration error. Please contact support." },
      { status: 500, headers: corsHeaders }
    );
  }

  // 1. Parse body ─────────────────────────────────────────────────────────────
  let body: { email?: unknown; source?: unknown };

  try {
    body = await request.json();
  } catch {
    logger.warn("Malformed JSON body", { requestId });
    return NextResponse.json(
      { success: false, error: "Invalid request body." },
      { status: 400, headers: corsHeaders }
    );
  }

  // 2. Validate email (server-side — never trust the client) ──────────────────
  const validation = validateEmail(body.email);

  if (!validation.valid) {
    logger.warn("Validation failed", { requestId, error: validation.error });
    return NextResponse.json(
      { success: false, error: validation.error },
      { status: 400, headers: corsHeaders }
    );
  }

  const { email } = validation; // normalized, safe to persist
  const source =
    typeof body.source === "string" ? body.source.slice(0, 64) : "website";

  const userAgent   = request.headers.get("user-agent") ?? undefined;
  const deviceType  = parseDeviceType(userAgent ?? "");
  const referrer    = request.headers.get("referer") ?? undefined;
  const country     = request.headers.get("cloudfront-viewer-country") ?? undefined;

  logger.info("Saving subscriber", { requestId, email, source, deviceType, country });

  // 3. Save to DynamoDB ────────────────────────────────────────────────────────
  try {
    await saveSubscriber({
      email,
      created_at: new Date().toISOString(),
      status: "active",
      source,
      user_agent: userAgent,
      device_type: deviceType,
      referrer,
      country,
    });
  } catch (error) {
    // DynamoDB ConditionExpression failed → duplicate email
    if (error instanceof ConditionalCheckFailedException) {
      logger.warn("Duplicate subscription attempt", { requestId, email });
      return NextResponse.json(
        { success: false, error: "You've already requested the PDF — check your inbox!" },
        { status: 409, headers: corsHeaders }
      );
    }

    // Any other DynamoDB error — log and surface a generic 500
    logger.error("DynamoDB write failed", error, { requestId, email });
    return NextResponse.json(
      { success: false, error: "Something went wrong. Please try again." },
      { status: 500, headers: corsHeaders }
    );
  }

  logger.info("Subscriber saved", { requestId, email });

  // 4. Send confirmation email — awaited ──────────────────────────────────────
  // Must be awaited. In Lambda, the runtime freezes as soon as the response is
  // returned, so a fire-and-forget Promise is not guaranteed to complete.
  // If SES fails the subscriber is still saved; we downgrade the success message
  // rather than rolling back or failing the request.
  let emailSent = false;
  try {
    await sendConfirmationEmail(email);
    emailSent = true;
    logger.info("Confirmation email sent", { requestId, email });
  } catch (sesError) {
    // Non-fatal: subscriber is persisted. Log for CloudWatch alerting.
    logger.error("SES confirmation email failed", sesError, {
      requestId,
      email,
    });
  }

  // 5. Success ─────────────────────────────────────────────────────────────────
  const durationMs = Date.now() - startTime;
  logger.info("Subscribe request completed", {
    requestId,
    email,
    email_sent: emailSent,
    duration_ms: durationMs,
  });

  const message = emailSent
    ? "Check your inbox — your download link is on its way! 📬"
    : "You're registered. We'll send your download link shortly.";

  return NextResponse.json(
    { success: true, message },
    { status: 201, headers: corsHeaders }
  );
}
