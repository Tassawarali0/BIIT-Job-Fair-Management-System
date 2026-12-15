import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { StudentShell } from "@/components/student-shell";
import { getStudentDashboard } from "@/lib/student-data";
import { StudentDashboardClient } from "./student-dashboard-client";

export const metadata: Metadata = {
  title: "Student Dashboard - BIIT Job Fair",
};

function DashboardFallback() {
  return (
    <StudentShell
      active="dashboard"
      title="Student Dashboard"
      studentName=""
      initials=""
      program=""
    >
      <p className="font-body text-body-md text-light-on-surface-variant">
        Loading student dashboard...
      </p>
    </StudentShell>
  );
}

async function StudentDashboardData() {
  await connection();
  const data = await getStudentDashboard();

  return (
    <StudentShell
      active="dashboard"
      title="Student Dashboard"
      studentName={data.profile.fullName}
      initials={data.profile.initials}
      program={data.profile.degreeProgram}
      applicationCount={data.stats.appliedJobs}
    >
      <StudentDashboardClient data={data} />
    </StudentShell>
  );
}

export default function StudentDashboardPage() {
  return (
    <Suspense fallback={<DashboardFallback />}>
      <StudentDashboardData />
    </Suspense>
  );
}
