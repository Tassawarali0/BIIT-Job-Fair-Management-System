"use server";

import { revalidatePath } from "next/cache";
import {
  setApplicationStatus,
  type ApplicationStatus,
} from "@/lib/company-store";
import type { ActionResult } from "../manage-jobs/actions";

export async function setApplicationStatusAction(
  id: string,
  status: ApplicationStatus,
): Promise<ActionResult> {
  if (!["Pending", "Shortlisted", "Rejected", "Accepted", "Interview Scheduled"].includes(status)) {
    return { ok: false, message: "Invalid application status." };
  }

  try {
    const updated = await setApplicationStatus(id, status);
    if (!updated) return { ok: false, message: "Application not found." };
    revalidatePath("/company/applications");
    return { ok: true, message: `Application marked ${status.toLowerCase()}.` };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Could not update the application.",
    };
  }
}
