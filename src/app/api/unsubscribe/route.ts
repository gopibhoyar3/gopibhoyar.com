import { NextRequest, NextResponse } from "next/server";
import { updateSubscriberStatus } from "@/lib/dynamodb";
import { logger } from "@/lib/logger";
import { assertServerEnv } from "@/config/env";

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    assertServerEnv();
  } catch (error) {
    logger.error("Server misconfiguration on unsubscribe", error, {});
    return new NextResponse("Server configuration error.", { status: 500 });
  }

  const email = request.nextUrl.searchParams.get("email");

  if (!email) {
    return new NextResponse("Missing email parameter.", { status: 400 });
  }

  try {
    await updateSubscriberStatus(email, "unsub");
    logger.info("Subscriber unsubscribed", { email });
  } catch (error) {
    logger.error("Failed to unsubscribe", error, { email });
    return new NextResponse(unsubscribePage("Something went wrong. Please try again."), {
      status: 500,
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  }

  return new NextResponse(unsubscribePage(), {
    status: 200,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

function unsubscribePage(errorMsg?: string): string {
  const message = errorMsg
    ? `<p style="color:#ef4444;">${errorMsg}</p>`
    : `<p>You've been unsubscribed. We're sad seeing you go — we'll work harder to earn you back. 🙏</p>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1"/>
  <title>Unsubscribed</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background:#070711; color:#fff; display:flex; align-items:center; justify-content:center; min-height:100vh; margin:0; }
    .card { max-width:420px; text-align:center; padding:40px 32px; background:#0f0f1a; border:1px solid #1e1e2e; border-radius:16px; }
    h1 { font-size:22px; margin-bottom:12px; }
    p { color:#9ca3af; font-size:15px; line-height:1.6; margin:0; }
  </style>
</head>
<body>
  <div class="card">
    <h1>We're sad to see you go 💔</h1>
    ${message}
  </div>
</body>
</html>`;
}
