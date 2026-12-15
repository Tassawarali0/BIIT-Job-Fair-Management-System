import { requireRole, unauthorized } from "@/lib/auth";
import { getPrisma } from "@/lib/database";
import { jsonError, readJson, text } from "@/lib/api-helpers";
import { logAdminActivity } from "@/lib/admin-activity";
import { normalizeInterviewStatus } from "@/lib/workflow";

export async function GET() {
  const admin = await requireRole("admin");
  if (!admin) return unauthorized();

  try {
    const interviews = await getPrisma().interview.findMany({
      orderBy: { scheduledAt: "asc" },
      include: { student: { select: { fullName: true, email: true } } },
    });
    return Response.json({
      ok: true,
      interviews: interviews.map((item) => ({
        id: item.id,
        studentId: item.studentId,
        studentName: item.student.fullName,
        email: item.student.email,
        jobTitle: item.jobTitle,
        company: item.company,
        mode: item.mode,
        location: item.location,
        scheduledAt: item.scheduledAt.toISOString(),
        status: item.status,
      })),
    });
  } catch {
    return jsonError(500, "Could not load interviews.");
  }
}

export async function PATCH(request: Request) {
  const admin = await requireRole("admin");
  if (!admin) return unauthorized();

  const body = await readJson(request);
  const id = text(body?.id, "id", 100);
  const status = text(body?.status, "status", 30);
  const scheduledAtValue = text(body?.scheduledAt, "scheduledAt", 40);
  if (!id || (!status && !scheduledAtValue)) {
    return jsonError(400, "Interview id and at least one field are required.");
  }

  const scheduledAt = scheduledAtValue ? new Date(scheduledAtValue) : null;
  if (scheduledAtValue && Number.isNaN(scheduledAt?.getTime())) {
    return jsonError(400, "Invalid interview date.");
  }

  try {
    const interview = await getPrisma().interview.update({
      where: { id },
      data: {
        ...(status ? { status: normalizeInterviewStatus(status) } : {}),
        ...(scheduledAt ? { scheduledAt } : {}),
      },
    });
    await logAdminActivity({
      adminId: admin.id,
      action: "Interview updated",
      targetType: "interview",
      targetId: id,
    });
    return Response.json({ ok: true, status: interview.status });
  } catch {
    return jsonError(404, "Interview not found.");
  }
}

export async function DELETE(request: Request) {
  const admin = await requireRole("admin");
  if (!admin) return unauthorized();

  const body = await readJson(request);
  const id = text(body?.id, "id", 100);
  if (!id) return jsonError(400, "Interview id is required.");

  try {
    await getPrisma().interview.delete({ where: { id } });
    await logAdminActivity({
      adminId: admin.id,
      action: "Interview deleted",
      targetType: "interview",
      targetId: id,
    });
    return Response.json({ ok: true });
  } catch {
    return jsonError(404, "Interview not found.");
  }
}
