import { requireRole, unauthorized } from "@/lib/auth";
import { currentStudentProfile } from "@/lib/student-api";
import { getPrisma } from "@/lib/database";
import { jsonError, readJson } from "@/lib/api-helpers";
import { hashPassword, verifyPassword } from "@/lib/password";
import { validateStudentProfile, type StudentProfileInput } from "@/lib/profile-types";

function profileInput(record: NonNullable<Awaited<ReturnType<typeof currentStudentProfile>>>): StudentProfileInput {
  return {
    fullName: record.fullName,
    email: record.email,
    phone: record.phone,
    university: record.university,
    degreeProgram: record.degreeProgram,
    currentSemester: record.currentSemester,
    graduationYear: record.graduationYear,
    city: record.city,
    registrationNo: record.registrationNo ?? "",
    cgpa: record.cgpa,
    careerObjective: record.careerObjective,
    skills: record.skills,
    experience: record.experience,
    linkedin: record.linkedin,
    github: record.github,
    photoUrl: record.photoUrl,
    cvDataUrl: record.cvDataUrl,
    cvName: record.cvName ?? "",
    cvSize: record.cvSize,
    cvUploadedAt: record.cvUploadedAt?.toISOString() ?? null,
  };
}

export async function GET() {
  const profile = await currentStudentProfile();
  if (!profile) return unauthorized();
  return Response.json({ ok: true, profile: profileInput(profile) });
}

export async function PATCH(request: Request) {
  const user = await requireRole("student");
  if (!user) return unauthorized();
  const profile = await currentStudentProfile();
  if (!profile) return jsonError(404, "Student profile not found.");

  const body = await readJson(request);
  if (!body) return jsonError(400, "Invalid request body.");

  const input: StudentProfileInput = {
    ...profileInput(profile),
    ...body,
  } as StudentProfileInput;
  const error = validateStudentProfile(input);
  if (error) return jsonError(400, error);

  try {
    const prisma = getPrisma();
    const email = input.email.trim().toLowerCase();

    let passwordHash: string | undefined;
    if (body.newPassword !== undefined) {
      const currentPassword =
        typeof body.currentPassword === "string" ? body.currentPassword : "";
      const newPassword =
        typeof body.newPassword === "string" ? body.newPassword : "";
      if (newPassword.length < 8) {
        return jsonError(400, "New password must be at least 8 characters.");
      }
      const account = await prisma.user.findUnique({
        where: { id: user.id },
        select: { passwordHash: true },
      });
      if (!account || !(await verifyPassword(currentPassword, account.passwordHash))) {
        return jsonError(400, "Your current password is incorrect.");
      }
      passwordHash = await hashPassword(newPassword);
    }

    await prisma.$transaction([
      prisma.studentProfile.update({
        where: { id: profile.id },
        data: {
          fullName: input.fullName.trim(),
          email,
          phone: input.phone.trim(),
          university: input.university.trim(),
          degreeProgram: input.degreeProgram.trim(),
          currentSemester: input.currentSemester.trim(),
          graduationYear: input.graduationYear,
          city: input.city.trim(),
          registrationNo: input.registrationNo.trim() || null,
          cgpa: input.cgpa,
          careerObjective: input.careerObjective.trim(),
          skills: input.skills.trim(),
          experience: input.experience.trim(),
          linkedin: input.linkedin.trim(),
          github: input.github.trim(),
          photoUrl: input.photoUrl,
          cvDataUrl: input.cvDataUrl,
          cvName: input.cvName.trim() || null,
          cvSize: input.cvSize,
          cvUploadedAt: input.cvUploadedAt ? new Date(input.cvUploadedAt) : null,
        },
      }),
      prisma.user.update({
        where: { id: user.id },
        data: { email, ...(passwordHash ? { passwordHash } : {}) },
      }),
    ]);
    return Response.json({ ok: true, message: "Profile updated." });
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") {
      return jsonError(409, "That email is already in use.");
    }
    return jsonError(500, "Could not update the profile.");
  }
}
