import { unauthorized } from "@/lib/auth";
import { currentStudentProfile } from "@/lib/student-api";
import { getPrisma } from "@/lib/database";
import { jsonError, readJson, text } from "@/lib/api-helpers";
import { notifyCompany } from "@/lib/notifications";
import { formatDate } from "@/lib/workflow";

export async function GET() {
  const profile = await currentStudentProfile();
  if (!profile) return unauthorized();

  try {
    const applications = await getPrisma().application.findMany({
      where: { studentId: profile.id },
      orderBy: { appliedAt: "desc" },
      include: { job: true },
    });
    return Response.json({
      ok: true,
      applications: applications.map((item) => ({
        id: item.id,
        jobId: item.jobId,
        jobTitle: item.job.title,
        company: item.job.company,
        status: item.status,
        appliedAt: item.appliedAt.toISOString(),
        appliedDate: formatDate(item.appliedAt),
      })),
    });
  } catch {
    return jsonError(500, "Could not load applications.");
  }
}

export async function POST(request: Request) {
  const student = await currentStudentProfile();
  if (!student) return unauthorized();

  const body = await readJson(request);
  const jobId = text(body?.jobId, "jobId", 100);
  if (!jobId) return jsonError(400, "Job id is required.");

  try {
    const prisma = getPrisma();
    const job = await prisma.job.findUnique({ where: { id: jobId } });
    if (!job || job.status.toLowerCase() !== "active") {
      return jsonError(404, "This job is not accepting applications.");
    }

    const application = await prisma.application.create({
      data: { studentId: student.id, jobId, status: "Under Review" },
    });

    if (job.companyId) {
      await notifyCompany(job.companyId, {
        title: "New job application received",
        message: `${student.fullName} applied for ${job.title}.`,
        icon: "person_add",
        relatedId: application.id,
      });
    }

    return Response.json({ ok: true, application: { id: application.id, status: application.status } });
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") {
      return jsonError(409, "You have already applied to this job.");
    }
    return jsonError(500, "Could not submit the application.");
  }
}
