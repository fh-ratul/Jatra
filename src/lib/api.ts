/** Error thrown by `api()` with the server's message and status. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    /** Per-field problems from validation errors (`{ path, message }`, Zod-shaped). */
    readonly issues: { path: (string | number)[]; message: string }[] = [],
  ) {
    super(message);
  }
}

/**
 * Typed fetch for our REST API from client components. Sends/receives JSON and unwraps
 * `{ data }`; throws ApiError with the server's message for `{ error }` responses.
 */
export async function api<T = unknown>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const res = await fetch(path, {
    method: init.method ?? (init.body === undefined ? "GET" : "POST"),
    headers: init.body === undefined ? undefined : { "Content-Type": "application/json" },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  const json: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const error = (json as { error?: { code?: string; message?: string; issues?: unknown } } | null)?.error;
    const issues = Array.isArray(error?.issues) ? (error.issues as ApiError["issues"]) : [];
    throw new ApiError(res.status, error?.code ?? "ERROR", error?.message ?? `Request failed (${res.status})`, issues);
  }
  return (json as { data: T }).data;
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong";
}

/** First message per top-level field from an ApiError's issues, e.g. `{ price: "…" }`. */
export function fieldErrors(error: unknown): Record<string, string> {
  if (!(error instanceof ApiError)) return {};
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const field = issue.path[0];
    if (typeof field === "string" && !(field in out)) out[field] = issue.message;
  }
  return out;
}
