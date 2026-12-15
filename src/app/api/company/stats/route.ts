import { currentCompanyProfile } from "@/lib/company-api";
import { unauthorized } from "@/lib/auth";
import { getPrisma } from "@/lib/database";
import { jsonError } from "@/lib/api-helpers";

export async function GET() {
  const company = await currentCompanyProfile();
  if (!company) return unauthorized();

  try {
    const [jobs, activeJobs, applications, interviews, unread] = await Promise.all([
      getPrisma().job.count({ where: { companyId: company.id } }),
      getPrisma().job.count({ where: { companyId: company.id, status: "active" } }),
      getPrisma().application.count({ where: { job: { companyId: company.id } } }),
      getPrisma().interview.count({ where: { companyId: company.id } }),
      getPrisma().notification.count({ where: { userId: company.userId ?? "", read: false } }),
    ]);
    return Response.json({
      ok: true,
      stats: { jobs, activeJobs, applications, interviews, unreadNotifications: unread },
    });
  } catch {
    return jsonError(500, "Could not load dashboard statistics.");
  }
}
