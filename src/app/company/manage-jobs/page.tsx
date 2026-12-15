import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { CompanyShell } from "@/components/company-shell";
import { listJobs } from "@/lib/company-store";
import { ManageJobsClient } from "./manage-jobs-client";

export const metadata: Metadata = {
  title: "Manage Jobs — BIIT Job Fair",
};

async function JobsData() {
  await connection();
  const jobs = await listJobs();
  return <ManageJobsClient jobs={jobs} />;
}

export default function ManageJobsPage() {
  return (
    <CompanyShell active="manage-jobs" title="Manage Jobs">
      <Suspense fallback={<p className="font-body text-body-md text-light-on-surface-variant">Loading jobs…</p>}>
        <JobsData />
      </Suspense>
    </CompanyShell>
  );
}
