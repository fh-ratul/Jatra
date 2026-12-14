// Mirrors the API's sign-up and sign-in schemas (identity/validation.ts) so people hear about a
// problem by the field, before a round trip. The API stays the source of truth.

export type AuthMode = "sign-in" | "sign-up";
export type AuthField = "name" | "email" | "password";
export type AuthValues = { name: string; email: string; password: string };

export const PASSWORD_MIN = 8;
const PASSWORD_MAX = 128;
const NAME_MAX = 80;
const EMAIL_MAX = 254;

/** Same shape the API's z.email() accepts for everyday addresses: something@domain.tld. */
const EMAIL = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;

export function fieldProblem(mode: AuthMode, field: AuthField, values: AuthValues): string | null {
  const signUp = mode === "sign-up";
  if (field === "name") {
    if (!signUp) return null;
    const name = values.name.trim();
    if (!name) return "Add your name so your group knows who's who";
    if (name.length > NAME_MAX) return `Keep it to ${NAME_MAX} characters`;
    return null;
  }
  if (field === "email") {
    const email = values.email.trim();
    if (!email) return signUp ? "Add your email, it's how you'll sign in" : "Enter the email you signed up with";
    if (email.length > EMAIL_MAX || !EMAIL.test(email)) return "That doesn't look like an email yet, try name@example.com";
    return null;
  }
  const { password } = values;
  if (!password) return signUp ? `Choose a password of at least ${PASSWORD_MIN} characters` : "Enter your password";
  if (password.length > PASSWORD_MAX) return `Keep it to ${PASSWORD_MAX} characters`;
  if (signUp && password.length < PASSWORD_MIN) return `${passwordShortfall(password)} more to go`;
  return null;
}

/** Characters still needed for a sign-up password, 0 once it's long enough. */
export function passwordShortfall(password: string): number {
  return Math.max(0, PASSWORD_MIN - password.length);
}

/** Every field's problem, in form order (the first one gets focus). */
export function authProblems(mode: AuthMode, values: AuthValues): Partial<Record<AuthField, string>> {
  const fields: AuthField[] = mode === "sign-up" ? ["name", "email", "password"] : ["email", "password"];
  const problems: Partial<Record<AuthField, string>> = {};
  for (const field of fields) {
    const problem = fieldProblem(mode, field, values);
    if (problem) problems[field] = problem;
  }
  return problems;
}
