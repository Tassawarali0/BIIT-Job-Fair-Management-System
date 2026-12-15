import { currentCompanyProfile } from "@/lib/company-api";
import { unauthorized } from "@/lib/auth";
import { getPrisma } from "@/lib/database";
import { jsonError, readJson, text } from "@/lib/api-helpers";
import { notifyStudent } from "@/lib/notifications";
import { formatDate, initials, normalizeApplicationStatus } from "@/lib/workflow";

export async function GET() {
  const company = await currentCompanyProfile();
  if (!company) return unauthorized();

  try {
    const applications = await getPrisma().application.findMany({
      where: { job: { companyId: company.id } },
      orderBy: { appliedAt: "desc" },
      include: {
        student: true,
        job: { select: { id: true, title: true } },
      },
    });
    return Response.json({
      ok: true,
      applications: applications.map((item) => ({
        id: item.id,
        studentId: item.studentId,
        name: item.student.fullName,
        initials: initials(item.student.fullName),
        email: item.student.email,
        phone: item.student.phone,
        jobId: item.jobId,
        jobTitle: item.job.title,
        university: item.student.university,
        program: `${item.student.degreeProgram} (${item.student.currentSemester})`,
        skills: item.student.skills.split(",").map((skill) => skill.trim()).filter(Boolean),
        registrationNo: item.student.registrationNo ?? "",
        cgpa: item.student.cgpa,
        cvFile: item.student.cvName,
        cvDataUrl: item.student.cvDataUrl ?? null,
        photoUrl: item.student.photoUrl ?? null,
        status: item.status,
        appliedAt: item.appliedAt.toISOString(),
        appliedDate: formatDate(item.appliedAt),
      })),
    });
  } catch {
    return jsonError(500, "Could not load applications.");
  }
}

export async function PATCH(request: Request) {
  const company = await currentCompanyProfile();
  if (!company) return unauthorized();

  const body = await readJson(request);
  const id = text(body?.id, "id", 100);
  const status = text(body?.status, "status", 40);
  if (!id || !status) return jsonError(400, "Application id and status are required.");

  try {
    const application = await getPrisma().application.findFirst({
      where: { id, job: { companyId: company.id } },
      include: {
        student: { select: { id: true, fullName: true } },
        job: { select: { title: true } },
      },
    });
    if (!application) return jsonError(404, "Application not found.");

    const updated = await getPrisma().application.update({
      where: { id },
      data: { status: normalizeApplicationStatus(status) },
    });
    await notifyStudent(application.student.id, {
      title: "Application status updated",
      message: `Your application for ${application.job.title} is now ${updated.status.toLowerCase()}.`,
      icon: "fact_check",
      relatedId: id,
    });
    return Response.json({ ok: true, status: updated.status });
  } catch {
    return jsonError(500, "Could not update the application.");
  }
}
