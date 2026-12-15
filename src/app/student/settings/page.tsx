import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { StudentShell } from "@/components/student-shell";
import { getStudentDashboard } from "@/lib/student-data";

export const metadata: Metadata = {
  title: "Settings - BIIT Job Fair",
};

function SettingsFallback() {
  return (
    <StudentShell
      active="settings"
      title="Settings"
      studentName=""
      initials=""
      program=""
    >
      <p className="font-body text-body-md text-light-on-surface-variant">
        Loading settings...
      </p>
    </StudentShell>
  );
}

async function SettingsData() {
  await connection();
  const data = await getStudentDashboard();

  return (
    <StudentShell
      active="settings"
      title="Settings"
      studentName={data.profile.fullName}
      initials={data.profile.initials}
      program={data.profile.degreeProgram}
    >
      <iframe src="/student-settings.html" title="Settings" className="w-full border-0" style={{ minHeight: "calc(100vh - 4rem)" }} />
    </StudentShell>
  );
}

export default function StudentSettingsPage() {
  return (
    <Suspense fallback={<SettingsFallback />}>
      <SettingsData />
    </Suspense>
  );
}
