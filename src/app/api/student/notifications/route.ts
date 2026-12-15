import { requireRole, unauthorized } from "@/lib/auth";
import { getPrisma } from "@/lib/database";
import { jsonError, readJson, text } from "@/lib/api-helpers";

export async function GET() {
  const user = await requireRole("student");
  if (!user) return unauthorized();

  try {
    const notifications = await getPrisma().notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return Response.json({
      ok: true,
      notifications: notifications.map((item) => ({
        id: item.id,
        title: item.title,
        message: item.message,
        icon: item.icon,
        read: item.read,
        createdAt: item.createdAt.toISOString(),
      })),
    });
  } catch {
    return jsonError(500, "Could not load notifications.");
  }
}

export async function PATCH(request: Request) {
  const user = await requireRole("student");
  if (!user) return unauthorized();

  const body = await readJson(request);
  const id = text(body?.id, "id", 100);
  if (!id) return jsonError(400, "Notification id is required.");

  try {
    await getPrisma().notification.updateMany({
      where: { id, userId: user.id },
      data: { read: true },
    });
    return Response.json({ ok: true });
  } catch {
    return jsonError(500, "Could not update the notification.");
  }
}
