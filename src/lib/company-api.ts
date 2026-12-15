import { requireRole } from "@/lib/auth";
import { getPrisma } from "@/lib/database";

export async function currentCompanyProfile() {
  const user = await requireRole("company");
  if (!user) return null;
  return getPrisma().companyProfile.findUnique({ where: { userId: user.id } });
}
