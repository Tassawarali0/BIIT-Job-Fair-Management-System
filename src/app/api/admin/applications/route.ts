import { requireRole, unauthorized } from "@/lib/auth";
import { getPrisma } from "@/lib/database";
import { jsonError, readJson, text } from "@/lib/api-helpers";
import { logAdminActivity } from "@/lib/admin-activity";
import { normalizeApplicationStatus } from "@/lib/workflow";

export async function GET() {
  const admin = await requireRole("admin");
  if (!admin) return unauthorized();

  try {
    const applications = await getPrisma().application.findMany({
      orderBy: { appliedAt: "desc" },
      include: {
        student: {
          select: {
            fullName: true,
            email: true,
            registrationNo: true,
            cgpa: true,
            degreeProgram: true,
            currentSemester: true,
            careerObjective: true,
          },
        },
        job: { select: { title: true, company: true, type: true, location: true, workMode: true } },
      },
    });
    return Response.json({
      ok: true,
      applications: applications.map((item) => ({
        id: item.id,
        studentId: item.studentId,
        studentName: item.student.fullName,
        email: item.student.email,
        registrationNo: item.student.registrationNo,
        cgpa: item.student.cgpa,
        degreeProgram: item.student.degreeProgram,
        currentSemester: item.student.currentSemester,
        careerObjective: item.student.careerObjective,
        jobId: item.jobId,
        jobTitle: item.job.title,
        company: item.job.company,
        jobType: item.job.type,
        jobLocation: item.job.location,
        workMode: item.job.workMode,
        status: item.status,
        appliedAt: item.appliedAt.toISOString(),
      })),
    });
  } catch {
    return jsonError(500, "Could not load applications.");
  }
}

export async function PATCH(request: Request) {
  const admin = await requireRole("admin");
  if (!admin) return unauthorized();

  const body = await readJson(request);
  const id = text(body?.id, "id", 100);
  const status = text(body?.status, "status", 40);
  if (!id || !status) return jsonError(400, "Application id and status are required.");

  try {
    const application = await getPrisma().application.update({
      where: { id },
      data: { status: normalizeApplicationStatus(status) },
    });
    await logAdminActivity({
      adminId: admin.id,
      action: `Application status changed to ${application.status}`,
      targetType: "application",
      targetId: id,
    });
    return Response.json({ ok: true, status: application.status });
  } catch {
    return jsonError(404, "Application not found.");
  }
}

export async function DELETE(request: Request) {
  const admin = await requireRole("admin");
  if (!admin) return unauthorized();

  const body = await readJson(request);
  const id = text(body?.id, "id", 100);
  if (!id) return jsonError(400, "Application id is required.");

  try {
    await getPrisma().application.delete({ where: { id } });
    await logAdminActivity({
      adminId: admin.id,
      action: "Application deleted",
      targetType: "application",
      targetId: id,
    });
    return Response.json({ ok: true });
  } catch {
    return jsonError(404, "Application not found.");
  }
}
