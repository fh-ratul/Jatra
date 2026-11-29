import { NextResponse, type NextRequest } from "next/server";
import { TOKEN_COOKIE } from "@/lib/token";

/** Where pages send a request whose token the API rejected: drop the cookie, then sign in again. */
export function GET(request: NextRequest) {
  const response = NextResponse.redirect(new URL("/sign-in", request.url));
  response.cookies.delete(TOKEN_COOKIE);
  return response;
}
