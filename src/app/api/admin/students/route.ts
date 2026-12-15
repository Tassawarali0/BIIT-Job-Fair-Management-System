import { requireRole, unauthorized, forbidden } from "@/lib/auth";
import { getPrisma } from "@/lib/database";
import { jsonError, readJson, text } from "@/lib/api-helpers";
import { logAdminActivity } from "@/lib/admin-activity";

export async function GET() {
  const admin = await requireRole("admin");
  if (!admin) return unauthorized();

  try {
    const records = await getPrisma().studentProfile.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { email: true, status: true, createdAt: true } },
        _count: { select: { applications: true } },
      },
    });
    return Response.json({
      ok: true,
      students: records.map((record) => ({
        id: record.id,
        userId: record.userId,
        email: record.email,
        fullName: record.fullName,
        phone: record.phone,
        university: record.university,
        degreeProgram: record.degreeProgram,
        currentSemester: record.currentSemester,
        graduationYear: record.graduationYear,
        city: record.city,
        registrationNo: record.registrationNo,
        cgpa: record.cgpa,
        photoUrl: record.photoUrl,
        skills: record.skills,
        status: record.user?.status ?? "active",
        applications: record._count.applications,
        createdAt: record.createdAt.toISOString(),
      })),
    });
  } catch {
    return jsonError(500, "Could not load students.");
  }
}

export async function PATCH(request: Request) {
  const admin = await requireRole("admin");
  if (!admin) return unauthorized();

  const body = await readJson(request);
  const id = text(body?.id, "id", 100);
  const status = text(body?.status, "status", 20);
  if (!id || !status || !["active", "suspended"].includes(status)) {
    return jsonError(400, "A valid student id and status are required.");
  }

  try {
    const student = await getPrisma().studentProfile.findUnique({ where: { id } });
    if (!student?.userId) return jsonError(404, "Student not found.");
    await getPrisma().user.update({
      where: { id: student.userId },
      data: { status },
    });
    await logAdminActivity({
      adminId: admin.id,
      action: `Student status changed to ${status}`,
      targetType: "student",
      targetId: id,
    });
    return Response.json({ ok: true });
  } catch {
    return jsonError(500, "Could not update the student.");
  }
}

export async function DELETE(request: Request) {
  const admin = await requireRole("admin");
  if (!admin) return unauthorized();

  const body = await readJson(request);
  const id = text(body?.id, "id", 100);
  if (!id) return jsonError(400, "Student id is required.");

  try {
    const student = await getPrisma().studentProfile.findUnique({ where: { id } });
    if (!student) return jsonError(404, "Student not found.");
    if (student.userId === admin.id) return forbidden();
    await getPrisma().$transaction([
      getPrisma().studentProfile.delete({ where: { id } }),
      ...(student.userId
        ? [getPrisma().user.delete({ where: { id: student.userId } })]
        : []),
    ]);
    await logAdminActivity({
      adminId: admin.id,
      action: "Student deleted",
      targetType: "student",
      targetId: id,
    });
    return Response.json({ ok: true });
  } catch {
    return jsonError(500, "Could not delete the student.");
  }
}
