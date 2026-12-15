import { requireRole, unauthorized } from "@/lib/auth";
import { getPrisma } from "@/lib/database";
import { jsonError } from "@/lib/api-helpers";

export async function GET(request: Request) {
  const admin = await requireRole("admin");
  if (!admin) return unauthorized();

  const limit = Number(new URL(request.url).searchParams.get("limit") ?? 50);
  const take = Number.isInteger(limit) && limit > 0 ? Math.min(limit, 200) : 50;

  try {
    const logs = await getPrisma().adminActivityLog.findMany({
      orderBy: { createdAt: "desc" },
      take,
      include: { admin: { select: { email: true } } },
    });
    return Response.json({
      ok: true,
      activity: logs.map((log) => ({
        id: log.id,
        adminId: log.adminId,
        adminEmail: log.admin.email,
        action: log.action,
        targetType: log.targetType,
        targetId: log.targetId,
        details: log.details,
        createdAt: log.createdAt.toISOString(),
      })),
    });
  } catch {
    return jsonError(500, "Could not load activity logs.");
  }
}
