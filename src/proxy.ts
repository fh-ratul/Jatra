import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Optimistic route protection: only checks that a session cookie exists, so it stays fast.
 * Pages and API routes still verify the session (and roles) themselves.
 */
export function proxy(request: NextRequest) {
  const hasSession = Boolean(getSessionCookie(request));
  const { pathname, search } = request.nextUrl;
  const isAuthPage = pathname === "/sign-in" || pathname === "/sign-up";

  if (!hasSession && !isAuthPage) {
    const url = new URL("/sign-in", request.url);
    url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }
  if (hasSession && isAuthPage) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/trips/:path*",
    "/join/:path*",
    "/prices/:path*",
    "/notifications/:path*",
    "/admin/:path*",
    "/sign-in",
    "/sign-up",
  ],
};
