import { NextRequest, NextResponse } from "next/server";
import { saveOtp, getSubscriber } from "@/lib/dynamodb";
import { sendOtpEmail } from "@/lib/resend-client";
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

export async function OPTIONS(): Promise<NextResponse> {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}

function generateOtp(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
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

  let body: { email?: unknown };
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

  // If already subscribed, skip OTP and return PDF URL directly
  const existing = await getSubscriber(validation.email);
  if (existing?.status === "active") {
    logger.info("Already subscribed, returning PDF directly", { requestId, email: validation.email });
    return NextResponse.json(
      { success: true, alreadySubscribed: true, pdfUrl: config.app.pdfUrl },
      { status: 200, headers: corsHeaders }
    );
  }

  const otp = generateOtp();
  const expiresAt = Math.floor(Date.now() / 1000) + 600; // 10 minutes

  try {
    await saveOtp({ email: validation.email, otp, expires_at: expiresAt, attempts: 0 });
    await sendOtpEmail(validation.email, otp);
    logger.info("OTP sent", { requestId, email: validation.email });
    return NextResponse.json({ success: true }, { status: 200, headers: corsHeaders });
  } catch (error) {
    logger.error("Failed to send OTP", error, { requestId });
    return NextResponse.json(
      { success: false, error: "Failed to send verification code. Please try again." },
      { status: 500, headers: corsHeaders }
    );
  }
}
