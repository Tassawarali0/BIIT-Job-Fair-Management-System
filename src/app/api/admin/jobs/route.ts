import { requireRole, unauthorized } from "@/lib/auth";
import { getPrisma } from "@/lib/database";
import { jsonError, readJson, text } from "@/lib/api-helpers";
import { logAdminActivity } from "@/lib/admin-activity";
import { normalizeJobStatus } from "@/lib/workflow";

export async function GET() {
  const admin = await requireRole("admin");
  if (!admin) return unauthorized();

  try {
    const jobs = await getPrisma().job.findMany({
      orderBy: { postedAt: "desc" },
      include: {
        companyProfile: { select: { companyName: true } },
        _count: { select: { applications: true } },
      },
    });
    return Response.json({
      ok: true,
      jobs: jobs.map((job) => ({
        id: job.id,
        title: job.title,
        company: job.company,
        companyName: job.companyProfile?.companyName ?? job.company,
        category: job.category,
        type: job.type,
        location: job.location,
        workMode: job.workMode,
        skills: job.skills,
        salaryRange: job.salaryRange,
        description: job.description,
        vacancies: job.vacancies,
        deadline: job.deadline?.toISOString() ?? null,
        status: job.status,
        applications: job._count.applications,
        postedAt: job.postedAt.toISOString(),
      })),
    });
  } catch {
    return jsonError(500, "Could not load jobs.");
  }
}

export async function PATCH(request: Request) {
  const admin = await requireRole("admin");
  if (!admin) return unauthorized();

  const body = await readJson(request);
  const id = text(body?.id, "id", 100);
  const statusValue = text(body?.status, "status", 20);
  const title = body?.title === undefined ? null : text(body.title, "title", 200);
  if (!id || (!statusValue && title === null)) {
    return jsonError(400, "Job id and at least one field are required.");
  }
  if (body?.title !== undefined && title === null) return jsonError(400, "Invalid job title.");

  try {
    const job = await getPrisma().job.update({
      where: { id },
      data: {
        ...(statusValue ? { status: normalizeJobStatus(statusValue) } : {}),
        ...(title ? { title } : {}),
      },
    });
    await logAdminActivity({
      adminId: admin.id,
      action: "Job updated",
      targetType: "job",
      targetId: id,
      details: { status: statusValue ?? null },
    });
    return Response.json({ ok: true, job: { id: job.id, status: job.status } });
  } catch {
    return jsonError(404, "Job not found.");
  }
}

export async function DELETE(request: Request) {
  const admin = await requireRole("admin");
  if (!admin) return unauthorized();

  const body = await readJson(request);
  const id = text(body?.id, "id", 100);
  if (!id) return jsonError(400, "Job id is required.");

  try {
    await getPrisma().job.delete({ where: { id } });
    await logAdminActivity({
      adminId: admin.id,
      action: "Job deleted",
      targetType: "job",
      targetId: id,
    });
    return Response.json({ ok: true });
  } catch {
    return jsonError(404, "Job not found.");
  }
}
