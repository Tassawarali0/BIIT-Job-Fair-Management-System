import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { CompanyShell } from "@/components/company-shell";
import { listApplications } from "@/lib/company-store";
import { ApplicationsClient } from "./applications-client";

export const metadata: Metadata = {
  title: "Job Applications — BIIT Job Fair",
};

async function ApplicationsData() {
  await connection();
  const applications = await listApplications();
  return <ApplicationsClient applications={applications} />;
}

export default function ApplicationsPage() {
  return (
    <CompanyShell active="applications" title="Job Applications">
      <Suspense fallback={<p className="font-body text-body-md text-light-on-surface-variant">Loading applications…</p>}>
        <ApplicationsData />
      </Suspense>
    </CompanyShell>
  );
}
