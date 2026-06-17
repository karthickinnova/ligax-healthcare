import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifySessionToken, COOKIE_NAME } from "@/lib/auth";

// Public paths that never require authentication
const PUBLIC_PATHS = ["/login", "/signup"];

// Paths exempt from middleware entirely (static assets, API routes)
// Handled by the `config.matcher` below, but listed here for clarity.

export async function middleware(request: NextRequest): Promise<NextResponse> {
  const { pathname } = request.nextUrl;

  const isPublic = PUBLIC_PATHS.some((p) => pathname.startsWith(p));

  if (isPublic) {
    // If an already-authenticated user hits /login or /signup, send them
    // straight to /dashboard instead of showing the auth form again.
    const token = request.cookies.get(COOKIE_NAME)?.value;
    if (token) {
      const session = await verifySessionToken(token);
      if (session) {
        return NextResponse.redirect(new URL("/dashboard", request.url));
      }
    }
    return NextResponse.next();
  }

  // ── All other routes require a valid session ─────────────────────────────
  const token = request.cookies.get(COOKIE_NAME)?.value;

  if (!token) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const session = await verifySessionToken(token);
  if (!session) {
    // Token exists but is invalid or expired — clear it and redirect to login
    const response = NextResponse.redirect(new URL("/login", request.url));
    response.cookies.set(COOKIE_NAME, "", { maxAge: 0, path: "/" });
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all paths EXCEPT:
     *  - _next/static  (Next.js build assets)
     *  - _next/image   (Next.js image optimisation)
     *  - favicon.ico
     *  - public assets (health-icons, stars.svg)
     *  - API routes (/api/...)
     */
    "/((?!_next/static|_next/image|favicon\\.ico|health-icons|stars\\.svg|api/).*)",
  ],
};
