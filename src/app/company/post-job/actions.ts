"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { describeDatabaseError, getPrisma, isDatabaseConfigured } from "@/lib/database";
import {
  validateJobForm,
  type JobFormErrors,
  type JobFormValues,
  type JobStatus,
} from "./job-types";

export type SaveJobResult = {
  ok: boolean;
  code: "validation" | "database-not-configured" | "saved";
  message: string;
  errors?: JobFormErrors;
};

export async function saveJobPosting(
  values: JobFormValues,
  status: JobStatus,
): Promise<SaveJobResult> {
  const errors = validateJobForm(values, status);
  if (Object.keys(errors).length > 0) {
    return {
      ok: false,
      code: "validation",
      message: "Please fix the highlighted fields before continuing.",
      errors,
    };
  }

  if (!isDatabaseConfigured()) {
    return {
      ok: false,
      code: "database-not-configured",
      message: "Job posting could not be saved because the database is not configured.",
    };
  }

  const user = await getCurrentUser();
  if (!user || user.role !== "company") {
    return {
      ok: false,
      code: "database-not-configured",
      message: "Please sign in as a company to post a job.",
    };
  }

  try {
    const prisma = getPrisma();
    const profile = await prisma.companyProfile.findUnique({
      where: { userId: user.id },
      select: { id: true, companyName: true },
    });
    if (!profile) {
      return {
        ok: false,
        code: "database-not-configured",
        message: "Complete your company profile before posting a job.",
      };
    }

    await prisma.job.create({
      data: {
        title: values.title.trim(),
        company: profile.companyName,
        companyId: profile.id,
        category: values.category.trim() || null,
        type: values.jobType.trim(),
        location: values.location.trim(),
        workMode: values.location.trim().toLowerCase().includes("remote") ? "Remote" : "On-site",
        skills: values.requiredSkills
          .split(",")
          .map((skill) => skill.trim())
          .filter(Boolean),
        vacancies: Number(values.vacancies) || 1,
        salaryRange: values.salaryRange.trim() || null,
        deadline: values.deadline ? new Date(`${values.deadline}T00:00:00Z`) : null,
        minQualification: values.minQualification.trim() || null,
        minSemester: values.minSemester.trim() || null,
        description: values.description.trim() || null,
        responsibilities: values.responsibilities.trim() || null,
        requirements: values.requirements.trim() || null,
        status: status === "published" ? "active" : "draft",
      },
    });

    revalidatePath("/company/post-job");
    revalidatePath("/company/manage-jobs");
    return {
      ok: true,
      code: "saved",
      message: status === "published" ? "Job published successfully." : "Job saved as draft.",
    };
  } catch (error) {
    return { ok: false, code: "database-not-configured", message: describeDatabaseError(error) };
  }
}
