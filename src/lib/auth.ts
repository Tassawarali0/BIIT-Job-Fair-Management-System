import type { User } from "@prisma/client";
import { getPrisma } from "@/lib/database";
import { getAuthSession, type AppRole } from "@/lib/role-session";

export type AuthenticatedUser = Pick<
  User,
  "id" | "email" | "role" | "status"
>;

export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  const session = await getAuthSession();
  if (!session) return null;

  const user = await getPrisma().user.findUnique({
    where: { id: session.userId },
    select: { id: true, email: true, role: true, status: true },
  });

  if (
    !user ||
    user.status !== "active" ||
    user.role !== session.role
  ) {
    return null;
  }
  return user;
}

export async function requireRole(
  roles: AppRole | AppRole[],
): Promise<AuthenticatedUser | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  const allowed = Array.isArray(roles) ? roles : [roles];
  return allowed.includes(user.role as AppRole) ? user : null;
}

export function unauthorized() {
  return Response.json({ ok: false, message: "Please sign in first." }, { status: 401 });
}

export function forbidden() {
  return Response.json(
    { ok: false, message: "You do not have access to this resource." },
    { status: 403 },
  );
}
