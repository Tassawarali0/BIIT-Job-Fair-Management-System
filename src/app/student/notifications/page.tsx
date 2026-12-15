import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { StudentShell } from "@/components/student-shell";
import { getStudentDashboard } from "@/lib/student-data";

export const metadata: Metadata = {
  title: "Notifications - BIIT Job Fair",
};

function NotificationsFallback() {
  return (
    <StudentShell
      active="notifications"
      title="Notifications"
      studentName=""
      initials=""
      program=""
    >
      <p className="font-body text-body-md text-light-on-surface-variant">
        Loading notifications...
      </p>
    </StudentShell>
  );
}

async function NotificationsData() {
  await connection();
  const data = await getStudentDashboard();

  return (
    <StudentShell
      active="notifications"
      title="Notifications"
      studentName={data.profile.fullName}
      initials={data.profile.initials}
      program={data.profile.degreeProgram}
    >
      <iframe src="/student-notifications.html" title="Notifications" className="w-full border-0" style={{ minHeight: "calc(100vh - 4rem)" }} />
    </StudentShell>
  );
}

export default function StudentNotificationsPage() {
  return (
    <Suspense fallback={<NotificationsFallback />}>
      <NotificationsData />
    </Suspense>
  );
}
