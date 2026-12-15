"use server";

import { revalidatePath } from "next/cache";
import { saveStudentProfile } from "@/lib/student-data";
import type { ActionResult, StudentProfileInput } from "@/lib/profile-types";

export async function saveStudentProfileAction(
  input: StudentProfileInput,
): Promise<ActionResult> {
  const result = await saveStudentProfile(input);
  if (result.ok) {
    revalidatePath("/student/profile");
    revalidatePath("/student/dashboard");
  }
  return result;
}
