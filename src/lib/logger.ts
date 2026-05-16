/**
 * CloudWatch-friendly structured logger.
 *
 * Outputs JSON to stdout/stderr so CloudWatch Logs Insights can
 * query log entries by field (level, message, email, duration_ms, etc.).
 *
 * Usage:
 *   logger.info("Subscription completed", { email, duration_ms: 45 });
 *   logger.error("DynamoDB write failed", error, { email });
 */

type LogData = Record<string, unknown>;

function serialize(
  level: string,
  message: string,
  data?: LogData,
  error?: unknown
): string {
  const entry: Record<string, unknown> = {
    level,
    message,
    timestamp: new Date().toISOString(),
    ...data,
  };

  if (error !== undefined) {
    if (error instanceof Error) {
      entry.error = {
        name: error.name,
        message: error.message,
        // Include stack in non-production so local debugging is easy
        ...(process.env.NODE_ENV !== "production" && { stack: error.stack }),
      };
    } else {
      entry.error = error;
    }
  }

  return JSON.stringify(entry);
}

export const logger = {
  info(message: string, data?: LogData): void {
    console.log(serialize("INFO", message, data));
  },

  warn(message: string, data?: LogData): void {
    console.warn(serialize("WARN", message, data));
  },

  error(message: string, error?: unknown, data?: LogData): void {
    console.error(serialize("ERROR", message, data, error));
  },

  debug(message: string, data?: LogData): void {
    // Suppress debug logs in production to reduce CloudWatch costs
    if (process.env.NODE_ENV !== "production") {
      console.debug(serialize("DEBUG", message, data));
    }
  },
};
