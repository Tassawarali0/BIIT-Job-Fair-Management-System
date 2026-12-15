import { requireRole, unauthorized } from "@/lib/auth";
import { getPrisma } from "@/lib/database";
import { jsonError } from "@/lib/api-helpers";

type Count = Record<string, number>;

function tally(values: string[]): Count {
  return values.reduce<Count>((acc, value) => {
    acc[value] = (acc[value] ?? 0) + 1;
    return acc;
  }, {});
}

export async function GET(request: Request) {
  const admin = await requireRole("admin");
  if (!admin) return unauthorized();

  try {
    const prisma = getPrisma();

    // Get query params for date filtering and category filtering
    const url = new URL(request.url);
    const dateFrom = url.searchParams.get("dateFrom") || "";
    const dateTo = url.searchParams.get("dateTo") || "";
    const deptFilter = url.searchParams.get("deptFilter") || "all";
    const companyFilter = url.searchParams.get("companyFilter") || "all";

    // Build Prisma where conditions for company filter
    var companyWhere: any = {};
    if (companyFilter && companyFilter !== "all") {
      companyWhere = { companyName: companyFilter };
    }

    // Build Prisma where conditions for department filter
    var deptWhere: any = {};
    if (deptFilter && deptFilter !== "all") {
      deptWhere = { degreeProgram: deptFilter };
    }

    // Build Prisma where conditions for date filters
    var appDateWhere: any = {};
    var interviewDateWhere: any = {};
    function parseFrom(value: string) {
      return new Date(value);
    }
    function parseTo(value: string) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        const end = new Date(value);
        end.setUTCHours(23, 59, 59, 999);
        return end;
      }
      return new Date(value);
    }
    if (dateFrom || dateTo) {
      appDateWhere = {};
      interviewDateWhere = {};
      if (dateFrom) {
        appDateWhere.appliedAt = { gte: parseFrom(dateFrom) };
        interviewDateWhere.scheduledAt = { gte: parseFrom(dateFrom) };
      }
      if (dateTo) {
        if (Object.keys(appDateWhere).length === 0) {
          appDateWhere.appliedAt = {};
        }
        ;(appDateWhere.appliedAt as any).lte = parseTo(dateTo);
        if (Object.keys(interviewDateWhere).length === 0) {
          interviewDateWhere.scheduledAt = {};
        }
        ;(interviewDateWhere.scheduledAt as any).lte = parseTo(dateTo);
      }
    }

    // Fetch all records with filters applied
    var students = await prisma.user.count({ where: { role: "student" } });
    var companies = await prisma.user.count({ where: { role: "company" } });
    var jobWhere: any = {};
    if (companyFilter && companyFilter !== "all") {
      jobWhere.company = companyFilter;
    }
    var jobs = await prisma.job.count({ where: Object.keys(jobWhere).length ? jobWhere : undefined });
    var activeJobs = await prisma.job.count({
      where: Object.keys(jobWhere).length ? { ...jobWhere, status: "active" } : { status: "active" },
    });
    var appCountWhere: any = {};
    if (dateFrom || dateTo) {
      appCountWhere = { ...appDateWhere };
    }
    if (deptFilter && deptFilter !== "all") {
      appCountWhere.student = { degreeProgram: deptFilter };
    }
    var applications = await prisma.application.count({
      where: Object.keys(appCountWhere).length ? appCountWhere : undefined,
    });
    var interviewsCount = await prisma.interview.count({
      where: dateFrom || dateTo ? interviewDateWhere : undefined,
    });

    // Fetch application rows with filters
    var applicationRows = await prisma.application.findMany({
      where: dateFrom || dateTo ? appDateWhere : undefined,
      orderBy: { appliedAt: "desc" },
      take: 500,
      include: {
        student: { select: { fullName: true, degreeProgram: true } },
        job: { select: { title: true, company: true, category: true } },
      },
    });

    // Apply department filter to application rows after fetching
    if (deptFilter && deptFilter !== "all") {
      applicationRows = applicationRows.filter(
        (a: any) => a.student.degreeProgram === deptFilter
      );
    }

    var interviewRows: any[] = [];
    if (dateFrom || dateTo) {
      interviewRows = await prisma.interview.findMany({
        where: interviewDateWhere,
        select: { status: true },
      });
    } else {
      interviewRows = await prisma.interview.findMany({
        select: { status: true },
      });
    }

    var jobRows: any[] = await prisma.job.findMany({
      where: companyFilter && companyFilter !== "all" ? { company: companyFilter } : undefined,
      select: { category: true, type: true, status: true, postedAt: true },
    });

    var studentRows: any[] = await prisma.studentProfile.findMany({
      where: deptFilter && deptFilter !== "all" ? { degreeProgram: deptFilter } : undefined,
      select: { createdAt: true },
    });

    var companyRows: any[] = await prisma.companyProfile.findMany({
      where: companyFilter && companyFilter !== "all" ? { companyName: companyFilter } : undefined,
      select: {
        id: true,
        companyName: true,
        _count: { select: { jobs: true } },
      },
    });

    const applicationsByStatus = tally(applicationRows.map((row: any) => row.status));
    const interviewsByStatus = tally(interviewRows.map((row: any) => row.status));
    const jobsByCategory = tally(jobRows.map((row: any) => row.category ?? "General"));
    const jobsByType = tally(jobRows.map((row: any) => row.type));

    // Calculate applications by department from fetched rows
    const applicationsByDepartment: Record<string, number> = {};
    for (const row of applicationRows) {
      const prog = row.student?.degreeProgram;
      if (prog) {
        applicationsByDepartment[prog] = (applicationsByDepartment[prog] ?? 0) + 1;
      }
    }

    // Calculate successful placements (accepted applications) and offer rate
    const acceptedApplications = applicationsByStatus.Accepted || 0;
    const applicationDenominator =
      deptFilter && deptFilter !== "all" ? applicationRows.length : applications;
    const offerRate =
      applicationDenominator > 0
        ? Math.round((acceptedApplications / applicationDenominator) * 100)
        : 0;

    // Recalculate appPerCompany after filtering (keyed by company name, matching job.company)
    const appPerCompany: Count = {};
    const placedPerCompany: Count = {};
    for (const row of applicationRows) {
      const key = row.job?.company ?? "unknown";
      if (key) {
        appPerCompany[key] = (appPerCompany[key] ?? 0) + 1;
        if (row.status === "Accepted") {
          placedPerCompany[key] = (placedPerCompany[key] ?? 0) + 1;
        }
      }
    }

    // Group applications by month (YYYY-MM) from the filtered rows
    const monthlyMap: Count = {};
    for (const row of applicationRows) {
      const month = row.appliedAt.toISOString().slice(0, 7);
      monthlyMap[month] = (monthlyMap[month] ?? 0) + 1;
    }
    const monthlyApplications = Object.keys(monthlyMap)
      .sort()
      .map((month) => ({ month, applications: monthlyMap[month] }));

    // Group student registrations and job postings by month
    const monthlyStudentsMap: Count = {};
    for (const row of studentRows) {
      const month = row.createdAt.toISOString().slice(0, 7);
      monthlyStudentsMap[month] = (monthlyStudentsMap[month] ?? 0) + 1;
    }
    const monthlyStudents = Object.keys(monthlyStudentsMap)
      .sort()
      .map((month) => ({ month, students: monthlyStudentsMap[month] }));

    const monthlyJobsMap: Count = {};
    for (const row of jobRows) {
      if (!row.postedAt) continue;
      const month = row.postedAt.toISOString().slice(0, 7);
      monthlyJobsMap[month] = (monthlyJobsMap[month] ?? 0) + 1;
    }
    const monthlyJobs = Object.keys(monthlyJobsMap)
      .sort()
      .map((month) => ({ month, jobs: monthlyJobsMap[month] }));

    // Recalculate top companies
    var companyRowsProcessed = companyRows.map((company: any) => ({
      id: company.id,
      name: company.companyName,
      jobs: company._count.jobs,
      applications: appPerCompany[company.companyName] ?? 0,
      placed: placedPerCompany[company.companyName] ?? 0,
    })).sort((a: any, b: any) => b.applications - a.applications || b.jobs - a.jobs);

    return Response.json({
      ok: true,
      stats: { students, companies, jobs, activeJobs, applications, interviews: interviewsCount, successfulPlacements: acceptedApplications, offerRate: offerRate },
      breakdowns: {
        applicationsByStatus,
        interviewsByStatus,
        jobsByCategory,
        jobsByType,
        applicationsByDepartment,
      },
      monthlyApplications,
      monthlyStudents,
      monthlyJobs,
      topCompanies: companyRowsProcessed,
    });
  } catch (error) {
    return jsonError(500, "Could not load dashboard statistics.");
  }
}