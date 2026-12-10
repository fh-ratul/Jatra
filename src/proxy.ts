import { NextResponse, type NextRequest } from "next/server";
import { TOKEN_COOKIE, tokenLooksValid } from "@/lib/token";

/**
 * Optimistic route protection: checks the token cookie exists and hasn't expired, so it stays
 * fast. The API verifies the signature (and roles) on every request.
 */
export function proxy(request: NextRequest) {
  const token = request.cookies.get(TOKEN_COOKIE)?.value;
  const hasSession = tokenLooksValid(token);
  const { pathname, search } = request.nextUrl;
  const isAuthPage = pathname === "/sign-in" || pathname === "/sign-up";

  if (!hasSession && !isAuthPage) {
    const url = new URL("/sign-in", request.url);
    url.searchParams.set("next", pathname + search);
    const response = NextResponse.redirect(url);
    if (token) response.cookies.delete(TOKEN_COOKIE);
    return response;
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
    "/operator/:path*",
    "/sign-in",
    "/sign-up",
  ],
};
