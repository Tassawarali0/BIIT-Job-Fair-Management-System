import { NextResponse, type NextRequest } from "next/server";
import { ROLE_COOKIE, verifyRoleToken } from "@/lib/role-token";

const PUBLIC_PATHS: Record<string, string[]> = {
  admin: ["/admin/login"],
  company: ["/company/login", "/company/register"],
  student: ["/student/login", "/student/register"],
};

function roleForPath(pathname: string): "admin" | "company" | "student" | null {
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return "admin";
  if (pathname === "/company" || pathname.startsWith("/company/")) return "company";
  if (pathname === "/student" || pathname.startsWith("/student/")) return "student";
  return null;
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const required = roleForPath(pathname);
  if (!required) return NextResponse.next();

  if (PUBLIC_PATHS[required].includes(pathname)) {
    return NextResponse.next();
  }

  const session = verifyRoleToken(request.cookies.get(ROLE_COOKIE)?.value);
  if (session?.role === required) {
    return NextResponse.next();
  }

  const loginUrl = new URL(`/${required}/login`, request.url);
  const response = NextResponse.redirect(loginUrl);
  if (session && session.role !== required) {
    response.cookies.delete(ROLE_COOKIE);
  }
  return response;
}

export const config = {
  matcher: ["/admin/:path*", "/company/:path*", "/student/:path*"],
};
