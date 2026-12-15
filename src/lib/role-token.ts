import { createHmac, timingSafeEqual } from "node:crypto";
import type { AppRole } from "@/lib/role-types";

export const ROLE_COOKIE = "bjf_role";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7;

export type AuthSession = {
  role: AppRole;
  userId: string;
};

type SessionPayload = AuthSession & {
  exp: number;
};

function secret() {
  return process.env.APP_SECRET || "biit-job-fair-dev-secret-change-me";
}

function signature(payload: string) {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

export function signRoleToken(session: AuthSession) {
  const payload: SessionPayload = {
    ...session,
    exp: Date.now() + SESSION_MAX_AGE * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${encoded}.${signature(encoded)}`;
}

export function isValidRole(value: unknown): value is AppRole {
  return value === "admin" || value === "student" || value === "company";
}

export function verifyRoleToken(
  token: string | undefined | null,
): AuthSession | null {
  if (!token) return null;
  const separator = token.lastIndexOf(".");
  if (separator < 1) return null;

  const encoded = token.slice(0, separator);
  const received = token.slice(separator + 1);
  const expected = signature(encoded);
  if (received.length !== expected.length) return null;
  if (!timingSafeEqual(Buffer.from(received), Buffer.from(expected))) return null;

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8"),
    ) as Partial<SessionPayload>;
    if (
      !isValidRole(payload.role) ||
      typeof payload.userId !== "string" ||
      !payload.userId ||
      typeof payload.exp !== "number" ||
      payload.exp < Date.now()
    ) {
      return null;
    }
    return { role: payload.role, userId: payload.userId };
  } catch {
    return null;
  }
}
