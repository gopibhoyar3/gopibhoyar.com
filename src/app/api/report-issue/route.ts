import { NextRequest, NextResponse } from "next/server";
import { saveIssue } from "@/lib/dynamodb";
import { sendIssueNotificationEmail } from "@/lib/ses";
import { validateEmail } from "@/lib/validation";
import { logger } from "@/lib/logger";
import { assertServerEnv } from "@/config/env";

const ALLOWED_ORIGIN =
  process.env.NEXT_PUBLIC_APP_URL ?? process.env.CORS_ALLOWED_ORIGIN ?? "*";

const corsHeaders: HeadersInit = {
  "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400",
};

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

  let body: { email?: unknown; message?: unknown };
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

  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message) {
    return NextResponse.json(
      { success: false, error: "Message is required." },
      { status: 400, headers: corsHeaders }
    );
  }

  try {
    await saveIssue({
      id:         crypto.randomUUID(),
      email:      validation.email,
      message,
      created_at: new Date().toISOString(),
      country:    request.headers.get("cloudfront-viewer-country") ?? undefined,
      user_agent: request.headers.get("user-agent") ?? undefined,
    });

    logger.info("Issue saved", { requestId, email: validation.email });

    try {
      await sendIssueNotificationEmail(validation.email, message);
      logger.info("Issue notification email sent", { requestId });
    } catch (emailError) {
      logger.error("Failed to send issue notification email", emailError, { requestId });
    }

    return NextResponse.json(
      { success: true, message: "Issue reported successfully." },
      { status: 201, headers: corsHeaders }
    );
  } catch (error) {
    logger.error("Failed to save issue", error, { requestId });
    return NextResponse.json(
      { success: false, error: "Something went wrong. Please try again." },
      { status: 500, headers: corsHeaders }
    );
  }
}
