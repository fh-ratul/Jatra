/** Set by the API (httpOnly) on the proxied sign-in/sign-up responses. */
export const TOKEN_COOKIE = "jatra_token";

/**
 * Whether a token *looks* usable: three parts and an `exp` in the future. The signature is not
 * checked here (the API verifies every request); this only keeps the proxy from treating an
 * expired or garbled cookie as a session.
 */
export function tokenLooksValid(token: string | undefined, now = Date.now()): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 3 || !parts[1]) return false;
  try {
    const payload: unknown = JSON.parse(atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")));
    const exp = (payload as { exp?: unknown }).exp;
    return typeof exp === "number" && exp * 1000 > now;
  } catch {
    return false;
  }
}
