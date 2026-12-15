import { getPrisma } from "@/lib/database";
import { hashPassword } from "@/lib/password";
import { setAuthSession } from "@/lib/role-session";
import {
  isEmail,
  isRole,
  jsonError,
  numberValue,
  optionalText,
  readJson,
  text,
} from "@/lib/api-helpers";

const degreeLabels: Record<string, string> = {
  BSCS: "BS Computer Science",
  BSSE: "BS Software Engineering",
  BSAI: "BS Artificial Intelligence",
  BSDS: "BS Data Science",
  BBA: "BBA / Management Sciences",
};

const semesterLabels: Record<string, string> = {
  "5": "5th Semester",
  "6": "6th Semester",
  "7": "7th Semester",
  "8": "8th Semester",
  graduate: "Graduated",
};

function passwordError(password: unknown, confirmation: unknown): string | null {
  if (typeof password !== "string" || password.length < 8) {
    return "Password must be at least 8 characters.";
  }
  if (password !== confirmation) return "Passwords do not match.";
  return null;
}

export async function POST(request: Request) {
  const body = await readJson(request);
  if (!body) return jsonError(400, "Invalid request body.");

  if (!isRole(body.role) || body.role === "admin") {
    return jsonError(400, "Only student and company registration are allowed.");
  }

  const error = passwordError(body.password, body.confirmPassword);
  if (error) return jsonError(400, error);

  try {
    const prisma = getPrisma();
    const result = await prisma.$transaction(async (tx) => {
      if (body.role === "student") {
        const email = text(body.email, "email", 254);
        const fullName = text(body.fullName, "fullName", 160);
        const university = text(body.university, "university", 200);
        const degree = text(body.degreeProgram, "degreeProgram", 120);
        const semester = text(body.currentSemester, "currentSemester", 60);
        if (
          !email ||
          !isEmail(email) ||
          !fullName ||
          !university ||
          !degree ||
          !semester
        ) {
          return { error: "Complete all required student fields." } as const;
        }

        const normalizedEmail = email.toLowerCase();
        if (await tx.user.findUnique({ where: { email: normalizedEmail } })) {
          return { error: "An account with this email already exists." } as const;
        }

        const user = await tx.user.create({
          data: {
            email: normalizedEmail,
            passwordHash: await hashPassword(body.password as string),
            role: "student",
          },
        });

        const existing = await tx.studentProfile.findUnique({
          where: { email: normalizedEmail },
        });
        if (existing?.userId && existing.userId !== user.id) {
          return { error: "A profile with this email already exists." } as const;
        }

        const profileData = {
          userId: user.id,
          email: normalizedEmail,
          fullName,
          phone: optionalText(body.phone, 40) ?? "",
          university,
          degreeProgram: degreeLabels[degree] ?? degree,
          currentSemester: semesterLabels[semester] ?? semester,
          graduationYear: semester === "graduate" ? 2026 : 2027,
          city: optionalText(body.city, 120) ?? "",
          careerObjective: optionalText(body.careerObjective, 1200) ?? "",
          skills: optionalText(body.skills, 400) ?? "",
          experience: optionalText(body.experience, 2000) ?? "",
          linkedin: optionalText(body.linkedin, 500) ?? "",
          github: optionalText(body.github, 500) ?? "",
          photoUrl: optionalText(body.photoUrl, 2000000),
        };

        if (existing) {
          await tx.studentProfile.update({
            where: { id: existing.id },
            data: profileData,
          });
        } else {
          await tx.studentProfile.create({
            data: { id: user.id, ...profileData },
          });
        }

        return { user } as const;
      }

      const email = text(body.officialEmail, "officialEmail", 254);
      const companyName = text(body.companyName, "companyName", 200);
      if (!email || !isEmail(email) || !companyName) {
        return { error: "Complete all required company fields." } as const;
      }

      const normalizedEmail = email.toLowerCase();
      if (await tx.user.findUnique({ where: { email: normalizedEmail } })) {
        return { error: "An account with this email already exists." } as const;
      }

      const user = await tx.user.create({
        data: {
          email: normalizedEmail,
          passwordHash: await hashPassword(body.password as string),
          role: "company",
        },
      });

      const profileData = {
        userId: user.id,
        companyName,
        officialEmail: normalizedEmail,
        contactNumber: optionalText(body.contactNumber, 40) ?? "",
        industry: optionalText(body.industry, 160) ?? "Information Technology & Software Services",
        website: optionalText(body.website, 500) ?? "",
        companySize: optionalText(body.companySize, 100) ?? "1 - 50 Employees",
        establishedYear: numberValue(body.establishedYear) ?? 2026,
        address: optionalText(body.address, 2000) ?? "",
        description: optionalText(body.description, 4000) ?? "",
        location: optionalText(body.location, 200) ?? "",
        linkedin: optionalText(body.linkedin, 500) ?? "",
        github: optionalText(body.github, 500) ?? "",
        twitter: optionalText(body.twitter, 500) ?? "",
        about: optionalText(body.about, 4000) ?? "",
        logoUrl: optionalText(body.logoUrl, 2000000),
      };

      const existing = await tx.companyProfile.findFirst({
        where: { officialEmail: { equals: normalizedEmail, mode: "insensitive" } },
      });
      if (existing?.userId && existing.userId !== user.id) {
        return { error: "A profile with this email already exists." } as const;
      }

      if (existing) {
        await tx.companyProfile.update({
          where: { id: existing.id },
          data: profileData,
        });
      } else {
        await tx.companyProfile.create({
          data: { id: user.id, ...profileData },
        });
      }

      return { user } as const;
    });

    if ("error" in result) return jsonError(409, String(result.error ?? "Registration failed."));

    await setAuthSession({
      role: result.user.role as "student" | "company",
      userId: result.user.id,
    });

    return Response.json({
      ok: true,
      user: { id: result.user.id, email: result.user.email, role: result.user.role },
    });
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code === "P2002") {
      return jsonError(409, "An account with this email already exists.");
    }
    return jsonError(500, "Registration failed. Please try again.");
  }
}
