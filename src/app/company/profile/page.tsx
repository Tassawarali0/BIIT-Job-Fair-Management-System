import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { CompanyShell } from "@/components/company-shell";
import { getCompanyProfile } from "@/lib/company-profile";
import { CompanyProfileClient } from "./company-profile-client";

export const metadata: Metadata = {
  title: "Company Profile - BIIT Job Fair",
};

async function CompanyProfileData() {
  await connection();
  const { profile, preview } = await getCompanyProfile();
  return <CompanyProfileClient initialProfile={profile} preview={preview} />;
}

export default function CompanyProfilePage() {
  return (
    <CompanyShell active="profile" title="My Company Profile">
      <Suspense
        fallback={
          <p className="font-body text-body-md text-light-on-surface-variant">
            Loading company profile...
          </p>
        }
      >
        <CompanyProfileData />
      </Suspense>
    </CompanyShell>
  );
}
