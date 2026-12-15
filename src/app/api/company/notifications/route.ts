import {
  deleteNotification,
  listNotifications,
  markAllNotificationsRead,
  setNotificationRead,
} from "@/lib/company-store";
import { requireRole, unauthorized } from "@/lib/auth";
import { jsonError, readJson, text, booleanValue } from "@/lib/api-helpers";

export async function GET() {
  if (!(await requireRole("company"))) return unauthorized();
  return Response.json({ ok: true, notifications: await listNotifications() });
}

export async function PATCH(request: Request) {
  if (!(await requireRole("company"))) return unauthorized();

  const body = await readJson(request);
  if (body?.all === true) {
    await markAllNotificationsRead();
    return Response.json({ ok: true });
  }

  const id = text(body?.id, "id", 100);
  if (!id) return jsonError(400, "Notification id is required.");
  const updated = await setNotificationRead(id, booleanValue(body?.read));
  if (!updated) return jsonError(404, "Notification not found.");
  return Response.json({ ok: true });
}

export async function DELETE(request: Request) {
  if (!(await requireRole("company"))) return unauthorized();

  const body = await readJson(request);
  const id = text(body?.id, "id", 100);
  if (!id) return jsonError(400, "Notification id is required.");
  const deleted = await deleteNotification(id);
  if (!deleted) return jsonError(404, "Notification not found.");
  return Response.json({ ok: true });
}
