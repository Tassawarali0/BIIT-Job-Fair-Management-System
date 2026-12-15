import { Prisma } from "@prisma/client";
import { getPrisma } from "@/lib/database";

export async function logAdminActivity(input: {
  adminId: string;
  action: string;
  targetType?: string | null;
  targetId?: string | null;
  details?: Record<string, unknown> | null;
}) {
  return getPrisma().adminActivityLog.create({
    data: {
      adminId: input.adminId,
      action: input.action,
      targetType: input.targetType ?? null,
      targetId: input.targetId ?? null,
      details: input.details
        ? (input.details as Prisma.InputJsonValue)
        : undefined,
    },
  });
}
