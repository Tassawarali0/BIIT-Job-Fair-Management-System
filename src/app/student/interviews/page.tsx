import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { StudentShell } from "@/components/student-shell";
import { getStudentDashboard } from "@/lib/student-data";

export const metadata: Metadata = {
  title: "Student Interviews - BIIT Job Fair",
};

function InterviewsFallback() {
  return (
    <StudentShell
      active="interviews"
      title="Interviews"
      studentName=""
      initials=""
      program=""
    >
      <p className="font-body text-body-md text-light-on-surface-variant">
        Loading interviews...
      </p>
    </StudentShell>
  );
}

async function InterviewsData() {
  await connection();
  const data = await getStudentDashboard();

  return (
    <StudentShell
      active="interviews"
      title="Interviews"
      studentName={data.profile.fullName}
      initials={data.profile.initials}
      program={data.profile.degreeProgram}
    >
      <iframe src="/student-interviews.html" title="Interviews" className="w-full border-0" style={{ minHeight: "calc(100vh - 4rem)" }} />
    </StudentShell>
  );
}

export default function StudentInterviewsPage() {
  return (
    <Suspense fallback={<InterviewsFallback />}>
      <InterviewsData />
    </Suspense>
  );
}
