import { NextResponse, type NextRequest } from "next/server";

/**
 * Private demo gate. When DEMO_ACCESS_CODE is set (hosted demo), every request needs HTTP Basic
 * auth with that code as the password (any user name), so the demo stays private even though it
 * has a public address. Unset locally and in tests, where it does nothing. This sits in front of,
 * and never replaces, MIHE ONE's own sign-in and permission checks.
 */
export function proxy(request: NextRequest) {
  const code = process.env.DEMO_ACCESS_CODE;
  if (!code) return NextResponse.next();
  if (passwordFrom(request.headers.get("authorization")) === code) return NextResponse.next();
  return new NextResponse("MIHE ONE demo: access code required.", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="MIHE ONE demo", charset="UTF-8"', "Cache-Control": "no-store" },
  });
}

export function passwordFrom(header: string | null): string | null {
  if (!header?.startsWith("Basic ")) return null;
  try {
    const decoded = atob(header.slice(6).trim());
    const i = decoded.indexOf(":");
    return i < 0 ? null : decoded.slice(i + 1);
  } catch {
    return null;
  }
}

export const config = {
  // Health checks from the host and Next's static assets skip the gate.
  matcher: ["/((?!healthz|_next/static|_next/image|favicon.ico).*)"],
};
