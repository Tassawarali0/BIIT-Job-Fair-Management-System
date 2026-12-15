import { clearRoleSession } from "@/lib/role-session";

export async function POST() {
  await clearRoleSession();
  return Response.json({ ok: true });
}
