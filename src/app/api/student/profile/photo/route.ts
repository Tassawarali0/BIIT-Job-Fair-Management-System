import { requireRole, unauthorized } from "@/lib/auth";
import { currentStudentProfile } from "@/lib/student-api";
import { getPrisma } from "@/lib/database";
import { jsonError, readJson } from "@/lib/api-helpers";

export async function POST(request: Request) {
  const user = await requireRole("student");
  if (!user) return unauthorized();

  const profile = await currentStudentProfile();
  if (!profile) return jsonError(404, "Student profile not found.");

  const body = await readJson(request);
  if (!body) return jsonError(400, "Invalid request body.");

  const { photoDataUrl } = body as { photoDataUrl: string };
  if (!photoDataUrl) return jsonError(400, "Photo data URL is required.");

  // Validate it's a valid data URL
  if (!photoDataUrl.startsWith("data:image/")) {
    return jsonError(400, "Invalid image data URL.");
  }

  try {
    const prisma = getPrisma();
    await prisma.studentProfile.update({
      where: { id: profile.id },
      data: {
        photoUrl: photoDataUrl,
      },
    });
    return Response.json({ ok: true, photoDataUrl, message: "Profile photo uploaded successfully." });
  } catch (error) {
    return jsonError(500, "Could not upload the profile photo.");
  }
}