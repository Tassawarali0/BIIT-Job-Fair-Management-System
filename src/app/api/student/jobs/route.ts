import { requireRole, unauthorized } from "@/lib/auth";
import { getPrisma } from "@/lib/database";
import { jsonError } from "@/lib/api-helpers";
import { initials } from "@/lib/workflow";

export async function GET(request: Request) {
  const user = await requireRole("student");
  if (!user) return unauthorized();

  const params = new URL(request.url).searchParams;
  const search = (params.get("search") ?? "").trim();
  const type = (params.get("type") ?? "").trim();

  try {
    const jobs = await getPrisma().job.findMany({
      where: {
        AND: [
          { OR: [{ status: "active" }, { status: "Active" }] },
          ...(search
            ? [
                {
                  OR: [
                    { title: { contains: search, mode: "insensitive" as const } },
                    { company: { contains: search, mode: "insensitive" as const } },
                    { skills: { has: search } },
                  ],
                },
              ]
            : []),
          ...(type
            ? [{ type: { equals: type, mode: "insensitive" as const } }]
            : []),
        ],
      },
      orderBy: { postedAt: "desc" },
      include: {
        companyProfile: {
          select: { companyName: true, logoUrl: true, location: true },
        },
      },
    });

    const student = await getPrisma().studentProfile.findUnique({
      where: { userId: user.id },
      select: { id: true },
    });
    const appliedIds = new Set<string>();
    if (student) {
      const applications = await getPrisma().application.findMany({
        where: { studentId: student.id },
        select: { jobId: true },
      });
      applications.forEach((application) => appliedIds.add(application.jobId));
    }

    return Response.json({
      ok: true,
      jobs: jobs.map((job) => ({
        id: job.id,
        title: job.title,
        company: job.company || job.companyProfile?.companyName || "",
        companyName: job.companyProfile?.companyName ?? job.company,
        logoUrl: job.companyProfile?.logoUrl ?? null,
        type: job.type,
        location: job.location,
        workMode: job.workMode,
        skills: job.skills,
        vacancies: job.vacancies,
        salaryRange: job.salaryRange,
        deadline: job.deadline?.toISOString() ?? null,
        description: job.description,
        postedAt: job.postedAt.toISOString(),
        initials: initials(job.company || job.companyProfile?.companyName || ""),
        applied: appliedIds.has(job.id),
      })),
    });
  } catch {
    return jsonError(500, "Could not load jobs.");
  }
}
