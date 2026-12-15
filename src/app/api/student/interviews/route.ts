import { unauthorized } from "@/lib/auth";
import { currentStudentProfile } from "@/lib/student-api";
import { getPrisma } from "@/lib/database";
import { jsonError } from "@/lib/api-helpers";
import { formatDate, formatTime } from "@/lib/workflow";

export async function GET() {
  const profile = await currentStudentProfile();
  if (!profile) return unauthorized();

  try {
    const interviews = await getPrisma().interview.findMany({
      where: { studentId: profile.id },
      orderBy: { scheduledAt: "asc" },
    });
    return Response.json({
      ok: true,
      interviews: interviews.map((item) => ({
        id: item.id,
        jobTitle: item.jobTitle,
        company: item.company,
        mode: item.mode,
        location: item.location,
        notes: item.notes,
        status: item.status,
        scheduledAt: item.scheduledAt.toISOString(),
        date: formatDate(item.scheduledAt),
        time: formatTime(item.scheduledAt),
      })),
    });
  } catch {
    return jsonError(500, "Could not load interviews.");
  }
}
