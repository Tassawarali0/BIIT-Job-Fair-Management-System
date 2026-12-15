import { requireRole } from "@/lib/auth";
import { getPrisma } from "@/lib/database";

export async function currentStudentProfile() {
  const user = await requireRole("student");
  if (!user) return null;
  return getPrisma().studentProfile.findUnique({ where: { userId: user.id } });
}
