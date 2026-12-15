"use client";

import { useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/icon";
import {
  DEGREE_PROGRAMS,
  SEMESTERS,
  computeProfileCompletion,
  getCompletionHint,
  type ActionResult,
  type StudentProfileData,
} from "@/lib/profile-types";
import { saveStudentProfileAction } from "./actions";

const inputClass =
  "w-full px-gutter-md py-2.5 rounded bg-light-surface border border-light-outline-variant text-light-on-surface font-body text-body-md placeholder:text-light-on-surface-variant/60 focus:border-light-secondary focus:ring-1 focus:ring-light-secondary focus:outline-none transition-colors duration-150 ease-out disabled:opacity-70";

function formatUploadedAt(value: string | null) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function formatFileSize(bytes: number | null) {
  if (!bytes) return "Unknown size";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function StudentProfileClient({
  initialProfile,
  preview,
}: {
  initialProfile: StudentProfileData;
  preview: boolean;
}) {
  const router = useRouter();
  const [profile, setProfile] = useState(initialProfile);
  const [editing, setEditing] = useState(false);
  const [cvOpen, setCvOpen] = useState(false);
  const [feedback, setFeedback] = useState<ActionResult | null>(null);
  const [isPending, startTransition] = useTransition();

  const completion = computeProfileCompletion(profile);
  const hint = getCompletionHint(profile);
  const skills = profile.skills
    .split(",")
    .map((skill) => skill.trim())
    .filter(Boolean);
  const uploadedAt = formatUploadedAt(profile.cvUploadedAt);

  function update<K extends keyof StudentProfileData>(
    key: K,
    value: StudentProfileData[K],
  ) {
    setProfile((current) => ({ ...current, [key]: value }));
  }

  function startEditing() {
    setEditing(true);
    document.getElementById("full-name")?.focus();
  }

  function handlePhotoChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setFeedback({ ok: false, message: "Profile photo must be 2 MB or smaller." });
      event.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      update("photoUrl", String(reader.result));
      setFeedback(null);
    };
    reader.readAsDataURL(file);
  }

  async function handleCvChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
    if (!isPdf) {
      setFeedback({ ok: false, message: "The CV must be a PDF file." });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFeedback({ ok: false, message: "The CV must be 5 MB or smaller." });
      return;
    }
    if (file.size === 0) {
      setFeedback({ ok: false, message: "The uploaded CV file is empty." });
      return;
    }
    const dataUrl = await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    });
    if (!dataUrl) {
      setFeedback({ ok: false, message: "Could not read the selected CV file." });
      return;
    }
    try {
      const res = await fetch("/api/student/profile/cv", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cvDataUrl: dataUrl, cvName: file.name }),
      });
      const data = (await res.json().catch(() => null)) as
        | { ok?: boolean; message?: string; cvName?: string; cvSize?: number; cvUploadedAt?: string }
        | null;
      if (!res.ok || !data?.ok) {
        setFeedback({ ok: false, message: data?.message || "CV upload failed." });
        return;
      }
      setProfile((current) => ({
        ...current,
        cvDataUrl: dataUrl,
        cvName: data.cvName ?? file.name,
        cvSize: data.cvSize ?? file.size,
        cvUploadedAt: data.cvUploadedAt ?? new Date().toISOString(),
      }));
      setCvOpen(true);
      setFeedback({ ok: true, message: data.message || "CV uploaded successfully." });
    } catch {
      setFeedback({
        ok: false,
        message: "CV upload failed. Check your connection and try again.",
      });
    }
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    startTransition(async () => {
      const result = await saveStudentProfileAction(profile);
      setFeedback(result);
      if (result.ok) {
        setEditing(false);
        router.refresh();
      }
    });
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-gutter-lg">
      <div className="flex flex-col justify-between gap-gutter-md sm:flex-row sm:items-end">
        <div className="flex flex-col gap-gutter-xs">
          <h2 className="font-display text-headline-lg-mobile text-light-primary md:text-headline-lg">
            Student Profile
          </h2>
          <p className="text-pretty font-body text-body-md text-light-on-surface-variant">
            Keep your academic profile, skills, and resume up to date for BIIT Job Fair
            recruiters.
          </p>
        </div>
        <button
          type="button"
          onClick={startEditing}
          className="inline-flex shrink-0 items-center justify-center gap-gutter-xs self-start rounded border border-light-outline-variant bg-light-surface px-gutter-md py-2.5 font-label text-label-md text-light-primary transition-colors duration-150 ease-out hover:border-light-primary hover:bg-light-surface-container-low sm:self-auto"
        >
          <Icon name="edit" className="text-body-lg" />
          <span>Edit Profile</span>
        </button>
      </div>

      <section
        aria-label="Student profile overview"
        className="rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg sm:p-gutter-xl"
      >
        <div className="flex flex-col justify-between gap-gutter-lg md:flex-row md:items-center">
          <div className="flex min-w-0 flex-col gap-gutter-md sm:flex-row sm:items-center">
            <div className="flex shrink-0 flex-col items-start gap-gutter-xs sm:items-center">
              <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-md border border-light-outline-variant bg-light-primary font-display text-headline-md text-light-on-primary">
                {profile.photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={profile.photoUrl}
                    alt={`${profile.fullName} profile photo`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span>
                    {profile.fullName
                      .trim()
                      .split(/\s+/)
                      .filter(Boolean)
                      .map((part) => part[0])
                      .slice(0, 2)
                      .join("")
                      .toUpperCase() || "ST"}
                  </span>
                )}
              </div>
              <input
                id="profile-photo-input"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                disabled={!editing}
                onChange={handlePhotoChange}
                className="sr-only"
              />
              <label
                htmlFor="profile-photo-input"
                className={`inline-flex items-center gap-1 font-label text-label-sm text-light-secondary hover:underline ${
                  editing ? "cursor-pointer" : "pointer-events-none opacity-60"
                }`}
              >
                <Icon name="photo_camera" className="text-body-sm" />
                <span>Upload Photo</span>
              </label>
            </div>

            <div className="flex min-w-0 flex-col gap-gutter-xs">
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <h3 className="font-headline text-headline-sm text-light-primary">
                  {profile.fullName}
                </h3>
                <span className="rounded-full bg-light-secondary-container px-2.5 py-0.5 font-label text-label-sm text-light-on-secondary-container">
                  {profile.currentSemester}
                </span>
              </div>
              <p className="font-body text-body-md text-light-on-surface-variant">
                {profile.email}
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                {profile.university}
              </p>
            </div>
          </div>

          <div className="flex w-full shrink-0 flex-col gap-gutter-xs md:w-72">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-md text-light-primary">
                Profile Completion
              </span>
              <span className="font-label text-label-md tabular-nums text-light-secondary">
                {completion}%
              </span>
            </div>
            <div
              className="h-2.5 w-full overflow-hidden rounded-full bg-light-surface-container"
              role="progressbar"
              aria-valuenow={completion}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`Profile completion ${completion} percent`}
            >
              <div
                className="h-full rounded-full bg-light-secondary"
                style={{ width: `${completion}%` }}
              />
            </div>
            <p className="font-body text-body-sm text-light-on-surface-variant">{hint}</p>
          </div>
        </div>
      </section>

      {preview ? (
        <div
          role="status"
          className="flex items-start gap-gutter-sm rounded-md border border-light-outline-variant bg-light-surface-container-low p-gutter-md font-body text-body-sm text-light-on-surface-variant"
        >
          <Icon name="info" className="shrink-0 text-body-lg text-light-secondary" />
          <span>
            Database not configured, so this profile is showing sample data. Set
            DATABASE_URL and DIRECT_URL in .env, run{" "}
            <code className="font-mono text-mono-md">npx prisma migrate deploy</code>, then
            profile changes will be stored in Neon PostgreSQL.
          </span>
        </div>
      ) : null}

      {feedback ? (
        <div
          role="status"
          className={`flex items-start justify-between gap-gutter-md rounded-md border px-gutter-md py-3 font-body text-body-sm ${
            feedback.ok
              ? "border-light-secondary/30 bg-light-secondary-container text-light-on-secondary-container"
              : "border-light-error/40 bg-light-error-container text-light-on-error-container"
          }`}
        >
          <div className="flex items-start gap-gutter-sm">
            <Icon
              name={feedback.ok ? "check_circle" : "error"}
              className="shrink-0 text-body-lg"
            />
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setFeedback(null)}
            className="rounded p-1 text-current hover:opacity-80"
          >
            <Icon name="close" className="text-body-lg" />
          </button>
        </div>
      ) : null}

      <form onSubmit={save} className="flex flex-col gap-gutter-lg">
        <section
          aria-labelledby="personal-info-heading"
          className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg sm:p-gutter-xl"
        >
          <div className="flex items-center gap-gutter-sm border-b border-light-outline-variant/60 pb-gutter-sm">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-light-secondary-container text-light-on-secondary-container">
              <Icon name="badge" className="text-body-lg" />
            </span>
            <h3
              id="personal-info-heading"
              className="font-headline text-headline-sm text-light-primary"
            >
              Personal Information
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="full-name" className="font-label text-label-md text-light-primary">
                Full Name
              </label>
              <input
                id="full-name"
                type="text"
                value={profile.fullName}
                onChange={(event) => update("fullName", event.target.value)}
                disabled={!editing}
                required
                className={inputClass}
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="email-address" className="font-label text-label-md text-light-primary">
                Email Address
              </label>
              <input
                id="email-address"
                type="email"
                value={profile.email}
                onChange={(event) => update("email", event.target.value)}
                disabled={!editing}
                required
                className={inputClass}
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="phone-number" className="font-label text-label-md text-light-primary">
                Phone Number
              </label>
              <input
                id="phone-number"
                type="tel"
                value={profile.phone}
                onChange={(event) => update("phone", event.target.value)}
                disabled={!editing}
                placeholder="+92 3xx xxx xxxx"
                className={`${inputClass} tabular-nums`}
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="university" className="font-label text-label-md text-light-primary">
                University
              </label>
              <input
                id="university"
                type="text"
                value={profile.university}
                onChange={(event) => update("university", event.target.value)}
                disabled={!editing}
                required
                className={inputClass}
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="degree-program" className="font-label text-label-md text-light-primary">
                Degree Program
              </label>
              <select
                id="degree-program"
                value={profile.degreeProgram}
                onChange={(event) => update("degreeProgram", event.target.value)}
                disabled={!editing}
                className={inputClass}
              >
                {DEGREE_PROGRAMS.map((program) => (
                  <option key={program} value={program}>
                    {program}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="current-semester" className="font-label text-label-md text-light-primary">
                Current Semester
              </label>
              <select
                id="current-semester"
                value={profile.currentSemester}
                onChange={(event) => update("currentSemester", event.target.value)}
                disabled={!editing}
                className={inputClass}
              >
                {SEMESTERS.map((semester) => (
                  <option key={semester} value={semester}>
                    {semester}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="graduation-year" className="font-label text-label-md text-light-primary">
                Graduation Year
              </label>
              <input
                id="graduation-year"
                type="number"
                min={2020}
                max={2032}
                value={profile.graduationYear}
                onChange={(event) =>
                  update("graduationYear", Number(event.target.value))
                }
                disabled={!editing}
                className={`${inputClass} tabular-nums`}
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="city" className="font-label text-label-md text-light-primary">
                City
              </label>
              <input
                id="city"
                type="text"
                value={profile.city}
                onChange={(event) => update("city", event.target.value)}
                disabled={!editing}
                required
                className={inputClass}
              />
            </div>
          </div>
        </section>

        <section
          aria-labelledby="professional-info-heading"
          className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg sm:p-gutter-xl"
        >
          <div className="flex items-center gap-gutter-sm border-b border-light-outline-variant/60 pb-gutter-sm">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-light-secondary-container text-light-on-secondary-container">
              <Icon name="work_outline" className="text-body-lg" />
            </span>
            <h3
              id="professional-info-heading"
              className="font-headline text-headline-sm text-light-primary"
            >
              Professional Information
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
            <div className="flex flex-col gap-gutter-xs sm:col-span-2">
              <label htmlFor="career-objective" className="font-label text-label-md text-light-primary">
                Career Objective
              </label>
              <textarea
                id="career-objective"
                rows={3}
                value={profile.careerObjective}
                onChange={(event) => update("careerObjective", event.target.value)}
                disabled={!editing}
                className={inputClass}
              />
            </div>

            <div className="flex flex-col gap-gutter-xs sm:col-span-2">
              <label htmlFor="skills" className="font-label text-label-md text-light-primary">
                Skills
              </label>
              <input
                id="skills"
                type="text"
                value={profile.skills}
                onChange={(event) => update("skills", event.target.value)}
                disabled={!editing}
                placeholder="React, TypeScript, Node.js"
                className={inputClass}
              />
              {skills.length > 0 ? (
                <div className="flex flex-wrap gap-gutter-xs pt-1" aria-label="Skill tags">
                  {skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-full bg-light-secondary-container px-2.5 py-1 font-label text-label-sm text-light-on-secondary-container"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="flex flex-col gap-gutter-xs sm:col-span-2">
              <label htmlFor="experience" className="font-label text-label-md text-light-primary">
                Experience (Optional)
              </label>
              <textarea
                id="experience"
                rows={3}
                value={profile.experience}
                onChange={(event) => update("experience", event.target.value)}
                disabled={!editing}
                placeholder="Add internships, freelance projects, or campus leadership experience..."
                className={inputClass}
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="linkedin-profile" className="font-label text-label-md text-light-primary">
                LinkedIn Profile
              </label>
              <input
                id="linkedin-profile"
                type="url"
                value={profile.linkedin}
                onChange={(event) => update("linkedin", event.target.value)}
                disabled={!editing}
                placeholder="https://www.linkedin.com/in/..."
                className={inputClass}
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="github-profile" className="font-label text-label-md text-light-primary">
                GitHub Profile
              </label>
              <input
                id="github-profile"
                type="url"
                value={profile.github}
                onChange={(event) => update("github", event.target.value)}
                disabled={!editing}
                placeholder="https://github.com/..."
                className={inputClass}
              />
            </div>
          </div>
        </section>

        <section
          aria-labelledby="documents-heading"
          className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg sm:p-gutter-xl"
        >
          <div className="flex items-center gap-gutter-sm border-b border-light-outline-variant/60 pb-gutter-sm">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-light-secondary-container text-light-on-secondary-container">
              <Icon name="description" className="text-body-lg" />
            </span>
            <h3
              id="documents-heading"
              className="font-headline text-headline-sm text-light-primary"
            >
              Documents
            </h3>
          </div>

          <div className="flex flex-col justify-between gap-gutter-md rounded border border-light-outline-variant bg-light-surface-container-low p-gutter-md sm:flex-row sm:items-center">
            <div className="flex min-w-0 items-center gap-gutter-md">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded bg-light-primary/10 text-light-primary">
                <Icon name="picture_as_pdf" className="text-headline-sm" />
              </span>
              <div className="flex min-w-0 flex-col">
                <span className="truncate font-label text-label-md text-light-primary">
                  {profile.cvName || "No CV uploaded yet"}
                </span>
                <span className="font-body text-body-sm tabular-nums text-light-on-surface-variant">
                  {profile.cvName
                    ? `${formatFileSize(profile.cvSize)}${
                        uploadedAt ? ` - Uploaded ${uploadedAt}` : ""
                      }`
                    : "Upload a PDF resume to share with recruiters."}
                </span>
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-gutter-sm">
              <button
                type="button"
                onClick={() => setCvOpen((open) => !open)}
                className="inline-flex items-center gap-gutter-xs rounded border border-light-outline-variant bg-light-surface px-gutter-md py-2 font-label text-label-sm text-light-primary transition-colors duration-150 ease-out hover:border-light-primary hover:bg-light-surface-container"
              >
                <Icon name="visibility" className="text-body-md" />
                <span>{cvOpen ? "Hide CV" : "View Uploaded CV"}</span>
              </button>
              <input
                id="replace-cv-input"
                type="file"
                accept="application/pdf,.pdf"
                onChange={handleCvChange}
                className="sr-only"
              />
              <label
                htmlFor="replace-cv-input"
                className="inline-flex cursor-pointer items-center gap-gutter-xs rounded bg-light-secondary-container px-gutter-md py-2 font-label text-label-sm text-light-on-secondary-container transition-opacity duration-150 ease-out hover:opacity-90"
              >
                <Icon name="swap_horiz" className="text-body-md" />
                <span>Replace CV</span>
              </label>
            </div>
          </div>

          {cvOpen ? (
            <div className="flex flex-col gap-gutter-sm rounded border border-light-secondary/30 bg-light-surface-container-low p-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-label text-label-md text-light-primary">
                  CV Quick Preview - {profile.fullName}
                </span>
                <button
                  type="button"
                  aria-label="Close CV preview"
                  onClick={() => setCvOpen(false)}
                  className="rounded p-1 text-light-on-surface-variant hover:text-light-primary"
                >
                  <Icon name="close" className="text-body-lg" />
                </button>
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                {profile.degreeProgram} ({profile.currentSemester}) - {profile.university}
                {profile.skills ? ` - Skills: ${profile.skills}` : ""}
              </p>
              {profile.cvDataUrl ? (
                <a
                  href={profile.cvDataUrl}
                  download={profile.cvName || "student-cv.pdf"}
                  className="inline-flex w-fit items-center gap-gutter-xs rounded border border-light-outline-variant bg-light-surface px-gutter-md py-2 font-label text-label-sm text-light-primary hover:border-light-primary"
                >
                  <Icon name="download" className="text-body-md" />
                  <span>Download saved CV</span>
                </a>
              ) : (
                <p className="font-body text-label-sm text-light-on-surface-variant">
                  The PDF file itself is not stored in preview mode. Upload and save the CV
                  with a configured database to enable downloads.
                </p>
              )}
            </div>
          ) : null}

          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-primary">
              Upload CV / Resume (PDF)
            </span>
            <input
              id="upload-cv-input"
              type="file"
              accept="application/pdf,.pdf"
              onChange={handleCvChange}
              className="sr-only"
            />
            <label
              htmlFor="upload-cv-input"
              className="flex cursor-pointer flex-col items-center justify-center gap-gutter-xs rounded-md border border-dashed border-light-outline-variant bg-light-surface-container-low p-gutter-lg text-center transition-colors duration-150 ease-out hover:border-light-secondary hover:bg-light-surface-container"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-light-secondary-container text-light-on-secondary-container">
                <Icon name="upload_file" className="text-headline-sm" />
              </span>
              <span className="font-label text-label-md text-light-primary">
                Click to upload CV / Resume (PDF)
              </span>
              <span className="font-body text-body-sm text-light-on-surface-variant">
                PDF format only - Maximum file size 5 MB
              </span>
            </label>
          </div>
        </section>

        <div className="flex flex-col-reverse justify-end gap-gutter-sm sm:flex-row sm:items-center">
          <Link
            href="/student/dashboard"
            className="inline-flex items-center justify-center rounded border border-light-outline-variant bg-light-surface px-gutter-lg py-2.5 font-label text-label-lg text-light-primary transition-colors duration-150 ease-out hover:border-light-primary hover:bg-light-surface-container-low"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={!editing || isPending}
            className="inline-flex items-center justify-center gap-gutter-sm rounded bg-light-primary px-gutter-lg py-2.5 font-label text-label-lg text-light-on-primary transition-colors duration-150 ease-out hover:bg-light-primary-container disabled:opacity-60"
          >
            <Icon name="save" className="text-body-lg" />
            <span>{isPending ? "Saving..." : "Save Changes"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
