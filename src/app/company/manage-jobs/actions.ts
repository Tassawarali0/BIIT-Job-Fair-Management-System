"use server";

import { revalidatePath } from "next/cache";
import {
  createJob,
  deleteJob,
  setJobStatus,
  updateJob,
  type JobInput,
  type JobStatus,
} from "@/lib/company-store";

export type ActionResult = { ok: boolean; message: string };

function validate(input: JobInput): string | null {
  if (!input.title.trim()) return "Job title is required.";
  if (!Number.isInteger(input.vacancies) || input.vacancies < 1)
    return "Number of vacancies must be at least 1.";
  if (!input.deadline || Number.isNaN(new Date(`${input.deadline}T00:00:00`).getTime()))
    return "A valid application deadline is required.";
  return null;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "The database request failed.";
}

export async function createJobAction(input: JobInput): Promise<ActionResult> {
  const error = validate(input);
  if (error) return { ok: false, message: error };

  try {
    await createJob({ ...input, title: input.title.trim() });
    revalidatePath("/company/manage-jobs");
    return { ok: true, message: "Job created." };
  } catch (error) {
    return { ok: false, message: errorMessage(error) };
  }
}

export async function updateJobAction(
  id: string,
  input: JobInput,
): Promise<ActionResult> {
  const error = validate(input);
  if (error) return { ok: false, message: error };

  try {
    const updated = await updateJob(id, { ...input, title: input.title.trim() });
    if (!updated) return { ok: false, message: "Job not found." };
    revalidatePath("/company/manage-jobs");
    return { ok: true, message: "Job updated." };
  } catch (error) {
    return { ok: false, message: errorMessage(error) };
  }
}

export async function setJobStatusAction(
  id: string,
  status: JobStatus,
): Promise<ActionResult> {
  try {
    const updated = await setJobStatus(id, status);
    if (!updated) return { ok: false, message: "Job not found." };
    revalidatePath("/company/manage-jobs");
    return { ok: true, message: `Job marked ${status.toLowerCase()}.` };
  } catch (error) {
    return { ok: false, message: errorMessage(error) };
  }
}

export async function deleteJobAction(id: string): Promise<ActionResult> {
  try {
    const deleted = await deleteJob(id);
    if (!deleted) return { ok: false, message: "Job not found." };
    revalidatePath("/company/manage-jobs");
    return { ok: true, message: "Job deleted." };
  } catch (error) {
    return { ok: false, message: errorMessage(error) };
  }
}
