"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { clearRoleSession } from "@/lib/role-session";
import { hashPassword } from "@/lib/password";
import {
  deleteCompanyAccount,
  setPasswordHash,
  setTwoFactor,
  updateCompanySettings,
  type NotificationPrefs,
} from "@/lib/company-store";
import type { ActionResult } from "../manage-jobs/actions";

export type SettingsInput = {
  companyName: string;
  officialEmail: string;
  contactNumber: string;
  website: string;
  notifications: NotificationPrefs;
  newPassword: string;
  confirmPassword: string;
};

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Could not save settings.";
}

export async function saveSettingsAction(input: SettingsInput): Promise<ActionResult> {
  if (!input.companyName.trim()) return { ok: false, message: "Company name is required." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.officialEmail.trim()))
    return { ok: false, message: "Enter a valid official email address." };
  if (!input.contactNumber.trim()) return { ok: false, message: "Contact number is required." };
  if (input.website.trim()) {
    try {
      new URL(input.website.trim());
    } catch {
      return { ok: false, message: "Enter a valid website URL." };
    }
  }

  const wantsPassword = Boolean(input.newPassword || input.confirmPassword);
  if (wantsPassword) {
    if (input.newPassword.length < 8)
      return { ok: false, message: "New password must be at least 8 characters." };
    if (input.newPassword !== input.confirmPassword)
      return { ok: false, message: "New password and confirmation do not match." };
  }

  try {
    await updateCompanySettings({
      companyName: input.companyName.trim(),
      officialEmail: input.officialEmail.trim(),
      contactNumber: input.contactNumber.trim(),
      website: input.website.trim(),
      notifications: input.notifications,
    });

    if (wantsPassword) {
      await setPasswordHash(await hashPassword(input.newPassword));
    }

    revalidatePath("/company/settings");
    return { ok: true, message: "Settings saved." };
  } catch (error) {
    return { ok: false, message: errorMessage(error) };
  }
}

export async function toggleTwoFactorAction(enabled: boolean): Promise<ActionResult> {
  try {
    await setTwoFactor(enabled);
    revalidatePath("/company/settings");
    return {
      ok: true,
      message: enabled
        ? "Two-factor authentication enabled."
        : "Two-factor authentication disabled.",
    };
  } catch (error) {
    return { ok: false, message: errorMessage(error) };
  }
}

export async function logoutAllDevicesAction(): Promise<void> {
  (await cookies()).delete("company_session");
  await clearRoleSession();
  redirect("/company/login");
}

export async function deleteCompanyAccountAction(): Promise<void> {
  try {
    await deleteCompanyAccount();
  } catch {
    redirect("/company/login");
  }
  await clearRoleSession();
  revalidatePath("/company/settings");
  redirect("/");
}
