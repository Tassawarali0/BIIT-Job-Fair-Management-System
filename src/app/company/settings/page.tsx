import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { CompanyShell } from "@/components/company-shell";
import { getCompanySettings } from "@/lib/company-store";
import { SettingsClient } from "./settings-client";

export const metadata: Metadata = {
  title: "Company Settings — BIIT Job Fair",
};

async function SettingsData() {
  await connection();
  const settings = await getCompanySettings();
  const safeSettings = {
    companyName: settings.companyName,
    officialEmail: settings.officialEmail,
    contactNumber: settings.contactNumber,
    website: settings.website,
    twoFactor: settings.twoFactor,
    notifications: settings.notifications,
  };
  return <SettingsClient settings={safeSettings} />;
}

export default function SettingsPage() {
  return (
    <CompanyShell active="settings" title="Settings">
      <Suspense fallback={<p className="font-body text-body-md text-light-on-surface-variant">Loading settings…</p>}>
        <SettingsData />
      </Suspense>
    </CompanyShell>
  );
}
