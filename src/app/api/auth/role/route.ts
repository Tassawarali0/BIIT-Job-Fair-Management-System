import { clearRoleSession, getAuthSession } from "@/lib/role-session";
import { readJson } from "@/lib/api-helpers";

export async function GET() {
  const session = await getAuthSession();
  return Response.json({ ok: true, role: session?.role ?? null, session });
}

export async function POST(request: Request) {
  const body = await readJson(request);
  if (body?.action === "logout") {
    await clearRoleSession();
    return Response.json({ ok: true });
  }
  const session = await getAuthSession();
  return Response.json({ ok: true, role: session?.role ?? null, session });
}
