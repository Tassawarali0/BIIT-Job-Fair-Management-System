import { getPrisma } from "@/lib/database";

export async function createNotification(input: {
  userId: string;
  title: string;
  message: string;
  icon?: string;
  relatedId?: string | null;
}) {
  return getPrisma().notification.create({
    data: {
      userId: input.userId,
      title: input.title,
      message: input.message,
      icon: input.icon ?? "notifications",
      relatedId: input.relatedId ?? null,
    },
  });
}

export async function notifyCompany(
  companyId: string,
  input: { title: string; message: string; icon?: string; relatedId?: string | null },
) {
  const profile = await getPrisma().companyProfile.findUnique({
    where: { id: companyId },
    select: { userId: true },
  });
  if (!profile?.userId) return;
  await createNotification({ userId: profile.userId, ...input });
}

export async function notifyStudent(
  studentId: string,
  input: { title: string; message: string; icon?: string; relatedId?: string | null },
) {
  const profile = await getPrisma().studentProfile.findUnique({
    where: { id: studentId },
    select: { userId: true },
  });
  if (!profile?.userId) return;
  await createNotification({ userId: profile.userId, ...input });
}
