import "server-only";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { TOKEN_COOKIE } from "@/lib/token";
import type { CurrentUser, MeView } from "@/lib/view-types";

/** Where the Express API lives. Server-side calls go straight there (no hop through /api rewrites). */
export function apiUrl(path: string): string {
  const base = process.env.API_URL ?? "http://localhost:4000";
  return new URL(path, base).toString();
}

export class ServerApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/**
 * GET from the API as the signed-in user (forwards the token cookie). Pages call this.
 * 401 → sign-in, 404 → the page's not-found. Other errors throw ServerApiError.
 */
export async function serverApi<T>(path: string): Promise<T> {
  const token = (await cookies()).get(TOKEN_COOKIE)?.value;
  const res = await fetch(apiUrl(path), {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    cache: "no-store",
  });
  // Clears the rejected cookie first, otherwise the proxy would bounce sign-in back here.
  if (res.status === 401) redirect("/auth/sign-out");
  if (res.status === 404) notFound();
  const json = (await res.json().catch(() => null)) as { data?: T; error?: { message?: string } } | null;
  if (!res.ok || !json) throw new ServerApiError(res.status, json?.error?.message ?? `API request failed (${res.status})`);
  return json.data as T;
}

/** The signed-in user and their notification summary. Deduplicated per request. */
export const getMe = cache(() => serverApi<MeView>("/api/me"));

export async function requirePageUser(): Promise<CurrentUser> {
  return (await getMe()).user;
}

/** Admin pages 404 for everyone else (the API enforces it too). */
export async function requirePageAdmin(): Promise<CurrentUser> {
  const user = await requirePageUser();
  if (user.role !== "ADMIN") notFound();
  return user;
}
