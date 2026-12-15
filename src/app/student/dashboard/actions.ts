"use server";

import { revalidatePath } from "next/cache";
import { applyToJob } from "@/lib/student-data";
import type { ActionResult } from "@/lib/profile-types";

export async function applyToJobAction(jobId: string): Promise<ActionResult> {
  const result = await applyToJob(jobId);
  if (result.ok) {
    revalidatePath("/student/dashboard");
    revalidatePath("/student/profile");
  }
  return result;
}
