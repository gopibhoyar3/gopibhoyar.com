/**
 * Input validation utilities — shared between the API route and frontend.
 *
 * The API route performs its own independent validation so that clients
 * which bypass the frontend (e.g. curl) are still protected.
 */

// RFC 5322–inspired regex (covers the vast majority of real addresses)
const EMAIL_REGEX =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}$/;

// RFC 5321 maximum email length
const MAX_EMAIL_LENGTH = 254;

export type ValidationResult =
  | { valid: true; email: string } // normalized, safe to store
  | { valid: false; error: string };

/**
 * Normalize an email address: trim whitespace, lowercase.
 * Does not validate format — call validateEmail for that.
 */
export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase().slice(0, MAX_EMAIL_LENGTH + 1);
}

/**
 * Validate and normalize an email address.
 *
 * Returns either { valid: true, email } with the sanitized address
 * or { valid: false, error } with a user-friendly message.
 */
export function validateEmail(raw: unknown): ValidationResult {
  if (typeof raw !== "string" || raw.trim().length === 0) {
    return { valid: false, error: "Email address is required." };
  }

  const email = normalizeEmail(raw);

  if (email.length > MAX_EMAIL_LENGTH) {
    return { valid: false, error: "Email address is too long." };
  }

  if (!EMAIL_REGEX.test(email)) {
    return { valid: false, error: "Please enter a valid email address." };
  }

  return { valid: true, email };
}

/**
 * Quick boolean check — useful for live client-side feedback.
 */
export function isValidEmail(raw: string): boolean {
  const result = validateEmail(raw);
  return result.valid;
}
