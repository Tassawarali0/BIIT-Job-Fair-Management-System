import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { StudentShell } from "@/components/student-shell";
import { getStudentDashboard } from "@/lib/student-data";

export const metadata: Metadata = {
  title: "My Applications - BIIT Job Fair",
};

function ApplicationsFallback() {
  return (
    <StudentShell
      active="applications"
      title="My Applications"
      studentName=""
      initials=""
      program=""
    >
      <p className="font-body text-body-md text-light-on-surface-variant">
        Loading applications...
      </p>
    </StudentShell>
  );
}

async function ApplicationsData() {
  await connection();
  const data = await getStudentDashboard();

  return (
    <StudentShell
      active="applications"
      title="My Applications"
      studentName={data.profile.fullName}
      initials={data.profile.initials}
      program={data.profile.degreeProgram}
    >
      <iframe src="/student-my-applications.html" title="My Applications" className="w-full border-0" style={{ minHeight: "calc(100vh - 4rem)" }} />
    </StudentShell>
  );
}

export default function StudentApplicationsPage() {
  return (
    <Suspense fallback={<ApplicationsFallback />}>
      <ApplicationsData />
    </Suspense>
  );
}
