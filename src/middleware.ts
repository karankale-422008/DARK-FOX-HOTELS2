import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const OWNER_COOKIE_NAME = "darkfox_owner_session";
const ADMIN_COOKIE_NAME = "darkfox_admin_session";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Protect Restaurant Owner Dashboard routes
  if (pathname.startsWith("/dashboard")) {
    const ownerCookie = request.cookies.get(OWNER_COOKIE_NAME)?.value;
    if (!ownerCookie) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  // Protect Company Super Admin routes (except /platform-admin/login)
  if (
    pathname.startsWith("/platform-admin") &&
    !pathname.startsWith("/platform-admin/login")
  ) {
    const adminCookie = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
    if (!adminCookie) {
      const adminLoginUrl = new URL("/platform-admin/login", request.url);
      return NextResponse.redirect(adminLoginUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/platform-admin/:path*"],
};
