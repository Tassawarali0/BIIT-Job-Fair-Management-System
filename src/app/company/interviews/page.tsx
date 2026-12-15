import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { CompanyShell } from "@/components/company-shell";
import { listApplications, listInterviews, listJobs } from "@/lib/company-store";
import { InterviewsClient } from "./interviews-client";

export const metadata: Metadata = {
  title: "Interview Management — BIIT Job Fair",
};

async function InterviewsData() {
  await connection();
  const [interviews, applications, jobs] = await Promise.all([
    listInterviews(),
    listApplications(),
    listJobs(),
  ]);

  const students = Array.from(new Set(applications.map((item) => item.name)));
  const jobTitles = Array.from(
    new Set([...jobs.map((item) => item.title), ...interviews.map((item) => item.jobTitle)]),
  );

  return <InterviewsClient interviews={interviews} students={students} jobs={jobTitles} />;
}

export default function InterviewsPage() {
  return (
    <CompanyShell active="interviews" title="Interviews">
      <Suspense fallback={<p className="font-body text-body-md text-light-on-surface-variant">Loading interviews…</p>}>
        <InterviewsData />
      </Suspense>
    </CompanyShell>
  );
}
