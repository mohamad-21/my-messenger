import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

const authRoutes = ["/auth"];

export default async function proxy(req: NextRequest) {
  const sess = req.cookies.has("session") && req.cookies.has("session.sig");
  // for now email verification disabled for simple sign up
  // const isVerifyEmail = req.nextUrl.pathname.startsWith("/auth/verify-email");

  if (
    authRoutes.some(route => req.nextUrl.pathname.startsWith(route)) &&
    sess
  ) {
    if (req.nextUrl.searchParams.get("status") === "signedout") {
      const cookieList = await cookies();
      cookieList.delete("session");
      cookieList.delete("session.sig");
    }
    return NextResponse.redirect(new URL("/", req.url));
  }
  if (
    !authRoutes.some(route => req.nextUrl.pathname.startsWith(route)) &&
    !sess
  ) {
    return NextResponse.redirect(new URL("/auth/signin", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
