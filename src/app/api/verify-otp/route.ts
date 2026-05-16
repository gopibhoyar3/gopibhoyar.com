import { NextRequest, NextResponse } from "next/server";
import {
  getOtp,
  deleteOtp,
  incrementOtpAttempts,
  saveSubscriber,
  ConditionalCheckFailedException,
} from "@/lib/dynamodb";
import { validateEmail } from "@/lib/validation";
import { logger } from "@/lib/logger";
import { assertServerEnv, config } from "@/config/env";

const ALLOWED_ORIGIN =
  process.env.NEXT_PUBLIC_APP_URL ?? process.env.CORS_ALLOWED_ORIGIN ?? "*";

const corsHeaders: HeadersInit = {
  "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

const MAX_ATTEMPTS = 3;

export async function OPTIONS(): Promise<NextResponse> {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const requestId = crypto.randomUUID();

  try {
    assertServerEnv();
  } catch (error) {
    logger.error("Server misconfiguration", error, { requestId });
    return NextResponse.json(
      { success: false, error: "Server configuration error." },
      { status: 500, headers: corsHeaders }
    );
  }

  let body: { email?: unknown; otp?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid request body." },
      { status: 400, headers: corsHeaders }
    );
  }

  const validation = validateEmail(body.email);
  if (!validation.valid) {
    return NextResponse.json(
      { success: false, error: validation.error },
      { status: 400, headers: corsHeaders }
    );
  }

  const otpInput = typeof body.otp === "string" ? body.otp.trim() : "";
  if (!/^\d{6}$/.test(otpInput)) {
    return NextResponse.json(
      { success: false, error: "Invalid verification code." },
      { status: 400, headers: corsHeaders }
    );
  }

  const record = await getOtp(validation.email);

  if (!record) {
    return NextResponse.json(
      { success: false, error: "No verification code found. Please request a new one." },
      { status: 400, headers: corsHeaders }
    );
  }

  if (Math.floor(Date.now() / 1000) > record.expires_at) {
    await deleteOtp(validation.email);
    return NextResponse.json(
      { success: false, error: "Code expired. Please request a new one." },
      { status: 400, headers: corsHeaders }
    );
  }

  if (record.attempts >= MAX_ATTEMPTS) {
    await deleteOtp(validation.email);
    return NextResponse.json(
      { success: false, error: "Too many attempts. Please request a new code." },
      { status: 400, headers: corsHeaders }
    );
  }

  if (record.otp !== otpInput) {
    await incrementOtpAttempts(validation.email);
    const remaining = MAX_ATTEMPTS - record.attempts - 1;
    const msg =
      remaining > 0
        ? `Incorrect code. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`
        : "Too many attempts. Please request a new code.";
    return NextResponse.json({ success: false, error: msg }, { status: 400, headers: corsHeaders });
  }

  // OTP valid
  await deleteOtp(validation.email);

  // Save subscriber — non-fatal if already exists
  try {
    await saveSubscriber({
      email: validation.email,
      created_at: new Date().toISOString(),
      status: "active",
      source: "website",
      user_agent: request.headers.get("user-agent") ?? undefined,
      device_type: undefined,
      country: request.headers.get("cloudfront-viewer-country") ?? undefined,
    });
  } catch (error) {
    if (!(error instanceof ConditionalCheckFailedException)) {
      logger.error("Failed to save subscriber", error, { requestId });
    }
  }

  logger.info("OTP verified", { requestId, email: validation.email });

  return NextResponse.json(
    { success: true, pdfUrl: config.app.pdfUrl },
    { status: 200, headers: corsHeaders }
  );
}
