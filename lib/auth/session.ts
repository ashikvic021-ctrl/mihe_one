import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { one } from "@/lib/db";
import { can, isRole, permissionsFor, ROLES, type Permission, type Role } from "@/lib/auth/permissions";

/**
 * Stage 1 session: an HMAC-signed, HttpOnly cookie naming the signed-in user.
 * Production replaces the demo sign-in with institutional SSO + MFA (Microsoft Entra ID via OIDC);
 * everything downstream (getUser, requirePermission) stays the same. See docs/SECURITY_MODEL.md.
 */
const COOKIE = "mihe_one_session";
const MAX_AGE_SECONDS = 8 * 60 * 60;

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (s && s.length >= 32) return s;
  if (process.env.NODE_ENV === "production") throw new Error("SESSION_SECRET (32+ characters) is required in production");
  return "development-only-session-secret-not-for-production-use";
}

function sign(value: string) {
  return crypto.createHmac("sha256", secret()).update(value).digest("base64url");
}

export function encodeSession(userId: string, now = Date.now()) {
  const body = Buffer.from(JSON.stringify({ u: userId, exp: now + MAX_AGE_SECONDS * 1000 })).toString("base64url");
  return `${body}.${sign(body)}`;
}

export function decodeSession(token: string | undefined, now = Date.now()): string | null {
  if (!token) return null;
  const [body, mac] = token.split(".");
  if (!body || !mac) return null;
  const expected = Buffer.from(sign(body));
  const given = Buffer.from(mac);
  if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, "base64url").toString()) as { u?: string; exp?: number };
    if (!parsed.u || !parsed.exp || parsed.exp < now) return null;
    return parsed.u;
  } catch {
    return null;
  }
}

export function demoSignInEnabled() {
  return process.env.DEMO_SIGN_IN === "true" || process.env.NODE_ENV !== "production";
}

export async function startSession(userId: string) {
  (await cookies()).set(COOKIE, encodeSession(userId), {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: MAX_AGE_SECONDS,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

export type SessionUser = {
  id: string;
  full_name: string;
  email: string;
  role: Role;
  title: string;
  department_id: string | null;
  student_id: string | null;
  roleLabel: string;
  workspace: string;
  permissions: Permission[];
};

export async function getUser(): Promise<SessionUser | null> {
  const id = decodeSession((await cookies()).get(COOKIE)?.value);
  if (!id) return null;
  const u = await one<Omit<SessionUser, "roleLabel" | "workspace" | "permissions"> & { is_active: boolean; role: string }>(
    `select id, full_name, email, role, title, department_id, student_id, is_active from users where id = $1`, [id],
  );
  if (!u || !u.is_active || !isRole(u.role)) return null;
  return { ...u, role: u.role, roleLabel: ROLES[u.role].label, workspace: ROLES[u.role].workspace, permissions: [...permissionsFor(u.role)] };
}

export async function requireUser(): Promise<SessionUser> {
  const u = await getUser();
  if (!u) redirect("/login");
  return u;
}

export async function requirePermission(permission: Permission): Promise<SessionUser> {
  const u = await requireUser();
  if (!can(u.role, permission)) redirect(`/denied?need=${encodeURIComponent(permission)}`);
  return u;
}

export function has(u: SessionUser, permission: Permission) {
  return u.permissions.includes(permission);
}

export class NotPermittedError extends Error {
  constructor(permission: Permission) {
    super(`You do not have permission to do this (${permission}).`);
  }
}

/** For server actions: throws instead of redirecting. */
export async function assertPermission(permission: Permission): Promise<SessionUser> {
  const u = await getUser();
  if (!u) throw new Error("Your session has ended. Sign in again.");
  if (!can(u.role, permission)) throw new NotPermittedError(permission);
  return u;
}

/** The public MIHE website. Staff reach MIHE ONE from its Staff access section and can return to it from sign-in. */
export function websiteUrl(): string {
  return (process.env.MIHE_WEBSITE_URL || "https://mihe-next.vercel.app").replace(/\/+$/, "");
}
