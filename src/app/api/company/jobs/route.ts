import { currentCompanyProfile } from "@/lib/company-api";
import { unauthorized } from "@/lib/auth";
import { getPrisma } from "@/lib/database";
import { jsonError, numberValue, readJson, text } from "@/lib/api-helpers";
import { normalizeJobStatus } from "@/lib/workflow";

export async function GET() {
  const company = await currentCompanyProfile();
  if (!company) return unauthorized();

  try {
    const jobs = await getPrisma().job.findMany({
      where: { companyId: company.id },
      orderBy: { postedAt: "desc" },
      include: { _count: { select: { applications: true } } },
    });
    return Response.json({
      ok: true,
      jobs: jobs.map((job) => ({
        id: job.id,
        title: job.title,
        category: job.category,
        type: job.type,
        jobType: job.type,
        location: job.location,
        workMode: job.workMode,
        skills: job.skills,
        vacancies: job.vacancies,
        salaryRange: job.salaryRange,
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

export async function POST(request: Request) {
  const company = await currentCompanyProfile();
  if (!company) return unauthorized();

  const body = await readJson(request);
  if (!body) return jsonError(400, "Invalid request body.");
  const title = text(body.title, "title", 200);
  if (!title) return jsonError(400, "Job title is required.");

  try {
    const job = await getPrisma().job.create({
      data: {
        title,
        company: company.companyName,
        companyId: company.id,
        category: text(body?.category, "category", 120),
        type: text(body?.jobType, "jobType", 80) ?? text(body?.type, "type", 80) ?? "Full-time",
        location: text(body?.location, "location", 160) ?? "",
        workMode: text(body?.workMode, "workMode", 40) ?? "On-site",
        skills: Array.isArray(body?.skills)
          ? body.skills.filter((skill): skill is string => typeof skill === "string")
          : typeof body?.skills === "string"
            ? body.skills.split(",").map((skill) => skill.trim()).filter(Boolean)
            : [],
        vacancies: numberValue(body?.vacancies) ?? 1,
        salaryRange: text(body?.salaryRange, "salaryRange", 120),
        deadline: text(body.deadline, "deadline", 40)
          ? new Date(`${body.deadline}T00:00:00Z`)
          : null,
        description: text(body?.description, "description", 10000),
        responsibilities: text(body?.responsibilities, "responsibilities", 10000),
        requirements: text(body?.requirements, "requirements", 10000),
        status: body?.status ? normalizeJobStatus(String(body.status)) : "active",
      },
    });
    return Response.json({ ok: true, job: { id: job.id, status: job.status } }, { status: 201 });
  } catch {
    return jsonError(500, "Could not create the job.");
  }
}

export async function PATCH(request: Request) {
  const company = await currentCompanyProfile();
  if (!company) return unauthorized();

  const body = await readJson(request);
  const id = text(body?.id, "id", 100);
  if (!id) return jsonError(400, "Job id is required.");

  try {
    const job = await getPrisma().job.updateMany({
      where: { id, companyId: company.id },
      data: {
        ...(body?.title ? { title: String(body.title).trim() } : {}),
        ...(body?.status ? { status: normalizeJobStatus(String(body.status)) } : {}),
        ...(body?.deadline ? { deadline: new Date(`${String(body.deadline).slice(0, 10)}T00:00:00Z`) } : {}),
      },
    });
    if (job.count === 0) return jsonError(404, "Job not found.");
    return Response.json({ ok: true });
  } catch {
    return jsonError(500, "Could not update the job.");
  }
}

export async function DELETE(request: Request) {
  const company = await currentCompanyProfile();
  if (!company) return unauthorized();

  const body = await readJson(request);
  const id = text(body?.id, "id", 100);
  if (!id) return jsonError(400, "Job id is required.");

  try {
    const job = await getPrisma().job.deleteMany({ where: { id, companyId: company.id } });
    if (job.count === 0) return jsonError(404, "Job not found.");
    return Response.json({ ok: true });
  } catch {
    return jsonError(500, "Could not delete the job.");
  }
}
