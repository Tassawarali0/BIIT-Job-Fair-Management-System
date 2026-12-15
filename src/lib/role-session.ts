import { cookies } from "next/headers";
import type { AppRole } from "@/lib/role-types";
import {
  ROLE_COOKIE,
  signRoleToken,
  verifyRoleToken,
  type AuthSession,
} from "@/lib/role-token";
export type { AppRole } from "@/lib/role-types";
export { ROLES } from "@/lib/role-types";
export { ROLE_COOKIE, verifyRoleToken } from "@/lib/role-token";
export type { AuthSession } from "@/lib/role-token";

export async function getAuthSession(): Promise<AuthSession | null> {
  const store = await cookies();
  return verifyRoleToken(store.get(ROLE_COOKIE)?.value);
}

export async function getAuthenticatedRole(): Promise<AppRole | null> {
  return (await getAuthSession())?.role ?? null;
}

export async function setAuthSession(session: AuthSession) {
  const store = await cookies();
  store.set(ROLE_COOKIE, signRoleToken(session), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearRoleSession() {
  const store = await cookies();
  store.delete(ROLE_COOKIE);
}
