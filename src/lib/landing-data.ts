import { getPrisma, isDatabaseConfigured } from "@/lib/database";
import { initials } from "@/lib/workflow";
import type { Company, Job, Stat } from "@/data/landing";

export type LandingData = {
  stats: Stat[];
  companies: Company[];
  jobs: Job[];
  source: "database" | "fallback";
};

const tones: Company["tone"][] = [
  "primary",
  "primary-container",
  "secondary-container",
];

function formatCount(value: number) {
  return value.toLocaleString("en-US");
}

function normalizeJobType(type: string): Job["type"] {
  return type.toLowerCase().includes("intern") ? "Internship" : "Full-time";
}

function summarize(text: string, max = 150) {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean;
}

export async function getLandingData(): Promise<LandingData> {
  if (!isDatabaseConfigured()) {
    return {
      stats: [
        { label: "Students", value: "0", icon: "groups" },
        { label: "Companies", value: "0", icon: "apartment" },
        { label: "Active Jobs", value: "0", icon: "work_outline" },
        { label: "Successful Applications", value: "0", icon: "task_alt" },
      ],
      companies: [],
      jobs: [],
      source: "fallback",
    };
  }

  try {
    const prisma = getPrisma();
    const [students, companiesCount, jobsCount, accepted, companyRecords, jobRecords] =
      await Promise.all([
        prisma.user.count({ where: { role: "student" } }),
        prisma.user.count({ where: { role: "company" } }),
        prisma.job.count({ where: { status: "active" } }),
        prisma.application.count({ where: { status: "Accepted" } }),
        prisma.companyProfile.findMany({
          orderBy: { createdAt: "desc" },
          take: 6,
          include: { _count: { select: { jobs: true } } },
        }),
        prisma.job.findMany({
          where: { status: "active" },
          orderBy: { postedAt: "desc" },
          take: 6,
          include: { companyProfile: { select: { companyName: true, location: true } } },
        }),
      ]);

    const stats: Stat[] = [
      { label: "Students", value: formatCount(students), icon: "groups" },
      { label: "Companies", value: formatCount(companiesCount), icon: "apartment" },
      { label: "Active Jobs", value: formatCount(jobsCount), icon: "work_outline" },
      { label: "Successful Applications", value: formatCount(accepted), icon: "task_alt" },
    ];

    const companies: Company[] = companyRecords.map((company, index) => ({
      initials: initials(company.companyName),
      name: company.companyName,
      category: company.industry || "Technology",
      location: company.location || "Pakistan",
      roles: `${company._count.jobs} open role${company._count.jobs === 1 ? "" : "s"}`,
      tone: tones[index % tones.length],
    }));

    const jobs: Job[] = jobRecords.map((job) => ({
      id: job.id,
      title: job.title,
      company: job.companyProfile?.companyName || job.company,
      location: job.location,
      type: normalizeJobType(job.type),
      description: summarize(job.description || job.skills.join(", ")),
      salary: job.salaryRange || "Competitive",
    }));

    return { stats, companies, jobs, source: "database" };
  } catch {
    return {
      stats: [
        { label: "Students", value: "0", icon: "groups" },
        { label: "Companies", value: "0", icon: "apartment" },
        { label: "Active Jobs", value: "0", icon: "work_outline" },
        { label: "Successful Applications", value: "0", icon: "task_alt" },
      ],
      companies: [],
      jobs: [],
      source: "fallback",
    };
  }
}
