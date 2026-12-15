import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { StudentShell } from "@/components/student-shell";
import { getStudentDashboard } from "@/lib/student-data";

export const metadata: Metadata = {
  title: "Browse Jobs - BIIT Job Fair",
};

function BrowseJobsFallback() {
  return (
    <StudentShell
      active="browse-jobs"
      title="Browse Jobs"
      studentName=""
      initials=""
      program=""
    >
      <p className="font-body text-body-md text-light-on-surface-variant">
        Loading jobs...
      </p>
    </StudentShell>
  );
}

async function BrowseJobsData() {
  await connection();
  const data = await getStudentDashboard();

  return (
    <StudentShell
      active="browse-jobs"
      title="Browse Jobs"
      studentName={data.profile.fullName}
      initials={data.profile.initials}
      program={data.profile.degreeProgram}
    >
      <iframe src="/student-browse-jobs.html" title="Browse Jobs" className="w-full border-0" style={{ minHeight: "calc(100vh - 4rem)" }} />
    </StudentShell>
  );
}

export default function StudentBrowseJobsPage() {
  return (
    <Suspense fallback={<BrowseJobsFallback />}>
      <BrowseJobsData />
    </Suspense>
  );
}
