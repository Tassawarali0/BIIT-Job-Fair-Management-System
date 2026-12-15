import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { StudentShell } from "@/components/student-shell";
import { getStudentProfile } from "@/lib/student-data";
import { StudentProfileClient } from "./student-profile-client";

export const metadata: Metadata = {
  title: "Student Profile - BIIT Job Fair",
};

function ProfileFallback() {
  return (
    <StudentShell
      active="profile"
      title="Student Profile"
      studentName=""
      initials=""
      program=""
    >
      <p className="font-body text-body-md text-light-on-surface-variant">
        Loading student profile...
      </p>
    </StudentShell>
  );
}

async function StudentProfileData() {
  await connection();
  const { profile, preview } = await getStudentProfile();

  return (
    <StudentShell
      active="profile"
      title="Student Profile"
      studentName={profile.fullName}
      initials={profile.fullName
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .map((part) => part[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()}
      program={profile.degreeProgram}
    >
      <StudentProfileClient initialProfile={profile} preview={preview} />
    </StudentShell>
  );
}

export default function StudentProfilePage() {
  return (
    <Suspense fallback={<ProfileFallback />}>
      <StudentProfileData />
    </Suspense>
  );
}
