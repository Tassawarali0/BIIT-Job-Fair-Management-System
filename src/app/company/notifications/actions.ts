"use server";

import { revalidatePath } from "next/cache";
import {
  deleteNotification,
  markAllNotificationsRead,
  setNotificationRead,
} from "@/lib/company-store";
import type { ActionResult } from "../manage-jobs/actions";

export async function markNotificationReadAction(id: string): Promise<ActionResult> {
  const updated = await setNotificationRead(id, true);
  if (!updated) return { ok: false, message: "Notification not found." };
  revalidatePath("/company/notifications");
  return { ok: true, message: "Notification marked as read." };
}

export async function markAllNotificationsReadAction(): Promise<ActionResult> {
  await markAllNotificationsRead();
  revalidatePath("/company/notifications");
  return { ok: true, message: "All notifications marked as read." };
}

export async function deleteNotificationAction(id: string): Promise<ActionResult> {
  const deleted = await deleteNotification(id);
  if (!deleted) return { ok: false, message: "Notification not found." };
  revalidatePath("/company/notifications");
  return { ok: true, message: "Notification deleted." };
}
