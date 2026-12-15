"use server";

import { revalidatePath } from "next/cache";
import { saveCompanyProfile } from "@/lib/company-profile";
import type { ActionResult, CompanyProfileData } from "@/lib/profile-types";

export async function saveCompanyProfileAction(
  input: CompanyProfileData,
): Promise<ActionResult> {
  const result = await saveCompanyProfile(input);
  if (result.ok) {
    revalidatePath("/company/profile");
  }
  return result;
}
