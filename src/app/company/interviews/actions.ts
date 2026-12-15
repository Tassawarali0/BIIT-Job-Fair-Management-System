"use server";

import { revalidatePath } from "next/cache";
import {
  createInterview,
  listInterviews,
  setInterviewStatus,
  updateInterview,
  type InterviewInput,
} from "@/lib/company-store";
import type { ActionResult } from "../manage-jobs/actions";

function validate(input: InterviewInput): string | null {
  if (!input.studentName.trim()) return "Select a student.";
  if (!input.jobTitle.trim()) return "Select a job role.";
  if (!input.date || Number.isNaN(new Date(`${input.date}T00:00:00`).getTime()))
    return "A valid interview date is required.";
  if (!/^\d{2}:\d{2}$/.test(input.time)) return "A valid interview time is required.";
  if (!input.location.trim()) return "A meeting link or location is required.";
  return null;
}

function revalidate() {
  revalidatePath("/company/interviews");
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "The interview request failed.";
}

export async function createInterviewAction(input: InterviewInput): Promise<ActionResult> {
  const error = validate(input);
  if (error) return { ok: false, message: error };
  try {
    await createInterview(input);
    revalidate();
    return { ok: true, message: "Interview scheduled." };
  } catch (error) {
    return { ok: false, message: errorMessage(error) };
  }
}

export async function updateInterviewAction(
  id: string,
  input: InterviewInput,
): Promise<ActionResult> {
  const error = validate(input);
  if (error) return { ok: false, message: error };
  try {
    const updated = await updateInterview(id, input);
    if (!updated) return { ok: false, message: "Interview not found." };
    revalidate();
    return { ok: true, message: "Interview updated." };
  } catch (error) {
    return { ok: false, message: errorMessage(error) };
  }
}

export async function rescheduleInterviewAction(
  id: string,
  date: string,
  time: string,
): Promise<ActionResult> {
  try {
    const interviews = await listInterviews();
    const current = interviews.find((item) => item.id === id);
    if (!current) return { ok: false, message: "Interview not found." };
    if (current.status === "Completed")
      return { ok: false, message: "Completed interviews cannot be rescheduled." };
    if (!date || Number.isNaN(new Date(`${date}T00:00:00`).getTime()))
      return { ok: false, message: "A valid interview date is required." };
    if (!/^\d{2}:\d{2}$/.test(time))
      return { ok: false, message: "A valid interview time is required." };

    await updateInterview(id, {
      studentName: current.studentName,
      jobTitle: current.jobTitle,
      type: current.type,
      location: current.location,
      notes: current.notes,
      date,
      time,
    });
    revalidate();
    return { ok: true, message: "Interview rescheduled." };
  } catch (error) {
    return { ok: false, message: errorMessage(error) };
  }
}

export async function cancelInterviewAction(id: string): Promise<ActionResult> {
  try {
    const interviews = await listInterviews();
    const current = interviews.find((item) => item.id === id);
    if (!current) return { ok: false, message: "Interview not found." };
    if (current.status === "Completed")
      return { ok: false, message: "Completed interviews cannot be cancelled." };
    if (current.status === "Cancelled")
      return { ok: false, message: "Interview is already cancelled." };

    await setInterviewStatus(id, "Cancelled");
    revalidate();
    return { ok: true, message: "Interview cancelled." };
  } catch (error) {
    return { ok: false, message: errorMessage(error) };
  }
}
