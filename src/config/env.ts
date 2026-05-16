/**
 * Centralized environment variable management.
 *
 * Public variables (NEXT_PUBLIC_*) are also available client-side via Next.js.
 *
 * Never import this file from client components — it is server-only.
 *
 * Validation is intentionally deferred: assertServerEnv() must be called
 * explicitly inside request handlers, not at module-import time. Calling it
 * at import time causes `next build` to crash whenever the AWS env vars are
 * absent from the build environment (they are only needed at runtime).
 */

// Variables required for the API to function at request time
const SERVER_REQUIRED = [
  "AWS_REGION",
  "DYNAMODB_TABLE_NAME",
  "SES_FROM_EMAIL",
] as const;

/**
 * Assert that all required server-side env vars are present.
 * Call this at the top of each API route handler — never at module load time.
 * Throws with a clear message listing every missing variable.
 */
export function assertServerEnv(): void {
  const missing = SERVER_REQUIRED.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(
      `[config] Missing required environment variables: ${missing.join(", ")}\n` +
        `Check your .env.local file or Lambda environment settings.`
    );
  }
}

export const config = {
  aws: {
    region: process.env.AWS_REGION ?? "us-east-1",
    // In Lambda, credentials come from the execution role (no keys needed).
    // Locally, supply them via .env.local or ~/.aws/credentials.
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },

  dynamodb: {
    tableName:       process.env.DYNAMODB_TABLE_NAME  ?? "subscribers",
    issuesTableName: process.env.ISSUES_TABLE_NAME    ?? "careerspage-issues",
    otpTableName:    process.env.OTP_TABLE_NAME       ?? "careerspage-otps",
  },

  ses: {
    fromEmail: process.env.SES_FROM_EMAIL ?? "",
    fromName: process.env.SES_FROM_NAME ?? "Waitlist",
  },

  app: {
    // NEXT_PUBLIC_* vars are safe to use in the browser
    name: process.env.NEXT_PUBLIC_APP_NAME ?? "MyProduct",
    tagline:
      process.env.NEXT_PUBLIC_APP_TAGLINE ??
      "The next big thing is almost here.",
    url: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
    pdfUrl: process.env.PDF_URL ?? "",
  },

  resend: {
    apiKey: process.env.RESEND_API_KEY ?? "",
  },
} as const;

export type AppConfig = typeof config;
