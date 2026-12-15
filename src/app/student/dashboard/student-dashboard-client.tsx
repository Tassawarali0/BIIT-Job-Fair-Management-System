"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Icon } from "@/components/icon";
import type {
  ActionResult,
  StudentDashboardData,
} from "@/lib/profile-types";
import { applyToJobAction } from "./actions";

function statusClass(status: string) {
  const value = status.toLowerCase();
  if (value.includes("shortlist")) {
    return "bg-light-secondary-container text-light-on-secondary-container";
  }
  if (value.includes("interview")) {
    return "bg-light-primary/10 text-light-primary";
  }
  return "bg-light-surface-container text-light-on-surface-variant";
}

const logoStyles = [
  "bg-light-primary text-light-on-primary",
  "bg-light-secondary-container text-light-on-secondary-container",
  "bg-light-primary/10 text-light-primary",
];

export function StudentDashboardClient({
  data,
}: {
  data: StudentDashboardData;
}) {
  const [feedback, setFeedback] = useState<ActionResult | null>(null);
  const [pendingJob, setPendingJob] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function apply(jobId: string) {
    setPendingJob(jobId);
    setFeedback(null);
    startTransition(async () => {
      const result = await applyToJobAction(jobId);
      setFeedback(result);
      setPendingJob(null);
    });
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-col justify-between gap-gutter-md sm:flex-row sm:items-end">
        <div className="flex flex-col gap-gutter-xs">
          <h2 className="font-display text-headline-lg-mobile text-light-primary md:text-headline-lg">
            Welcome Back, Student!
          </h2>
          <p className="text-pretty font-body text-body-md text-light-on-surface-variant">
            Explore curated job fair opportunities, track your applications, and prepare
            for interviews.
          </p>
        </div>
        <a
          href="#recommended-jobs"
          className="inline-flex shrink-0 items-center justify-center gap-gutter-sm self-start rounded bg-light-primary px-gutter-lg py-2.5 font-label text-label-lg text-light-on-primary transition-colors duration-150 ease-out hover:bg-light-primary-container sm:self-auto"
        >
          <Icon name="search" className="text-body-lg" />
          <span>Browse Jobs</span>
        </a>
      </div>

      {data.preview ? (
        <div
          role="status"
          className="flex items-start gap-gutter-sm rounded-md border border-light-outline-variant bg-light-surface-container-low p-gutter-md font-body text-body-sm text-light-on-surface-variant"
        >
          <Icon name="info" className="shrink-0 text-body-lg text-light-secondary" />
          <span>
            Database not configured, so this dashboard is showing sample data. Set
            DATABASE_URL and DIRECT_URL in .env, run{" "}
            <code className="font-mono text-mono-md">npx prisma migrate deploy</code>, then
            applications will be saved to Neon PostgreSQL.
          </span>
        </div>
      ) : null}

      {feedback ? (
        <div
          role="status"
          className={`flex items-start gap-gutter-sm rounded-md border p-gutter-md font-body text-body-sm ${
            feedback.ok
              ? "border-light-secondary/40 bg-light-secondary-container text-light-on-secondary-container"
              : "border-light-error/40 bg-light-error-container text-light-on-error-container"
          }`}
        >
          <Icon
            name={feedback.ok ? "check_circle" : "error"}
            className="shrink-0 text-body-lg"
          />
          <span>{feedback.message}</span>
        </div>
      ) : null}

      <section
        aria-label="Student profile summary"
        className="rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg"
      >
        <div className="flex flex-col justify-between gap-gutter-lg md:flex-row md:items-center">
          <div className="flex min-w-0 items-center gap-gutter-md">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md bg-light-primary font-display text-headline-md text-light-on-primary sm:h-16 sm:w-16">
              {data.profile.initials}
            </div>
            <div className="flex min-w-0 flex-col gap-gutter-xs">
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <h3 className="font-headline text-headline-sm text-light-primary">
                  {data.profile.fullName}
                </h3>
                <span className="rounded-full bg-light-secondary-container px-2.5 py-0.5 font-label text-label-sm text-light-on-secondary-container">
                  {data.profile.semester}
                </span>
              </div>
              <p className="font-body text-body-md text-light-on-surface-variant">
                {data.profile.university} - {data.profile.degreeProgram}
              </p>
            </div>
          </div>

          <div className="flex w-full shrink-0 flex-col gap-gutter-xs md:w-72">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-md text-light-primary">
                Profile Completion
              </span>
              <span className="font-label text-label-md tabular-nums text-light-secondary">
                {data.profile.completion}%
              </span>
            </div>
            <div
              className="h-2.5 w-full overflow-hidden rounded-full bg-light-surface-container"
              role="progressbar"
              aria-valuenow={data.profile.completion}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`Profile completion ${data.profile.completion} percent`}
            >
              <div
                className="h-full rounded-full bg-light-secondary"
                style={{ width: `${data.profile.completion}%` }}
              />
            </div>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              {data.profile.nextStep}
            </p>
          </div>
        </div>
      </section>

      <section
        aria-label="Student statistics"
        className="grid grid-cols-1 items-stretch gap-gutter-md sm:grid-cols-2 xl:grid-cols-4"
      >
        {[
          {
            label: "Available Jobs",
            value: data.stats.availableJobs,
            note: data.stats.availableJobsNote,
            icon: "work",
            tone: "text-light-secondary",
          },
          {
            label: "Applied Jobs",
            value: data.stats.appliedJobs,
            note: data.stats.appliedJobsNote,
            icon: "send",
            tone: "text-light-on-surface-variant",
          },
          {
            label: "Shortlisted Applications",
            value: data.stats.shortlisted,
            note: data.stats.shortlistedNote,
            icon: "verified",
            tone: "text-light-secondary",
          },
          {
            label: "Upcoming Interviews",
            value: data.stats.interviews,
            note: data.stats.interviewsNote,
            icon: "event_available",
            tone: "text-light-on-surface-variant",
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className="flex h-full flex-col justify-between gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg"
          >
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-md text-light-on-surface-variant">
                {stat.label}
              </span>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-light-secondary-container text-light-on-secondary-container">
                <Icon name={stat.icon} className="text-headline-sm" />
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-gutter-sm">
              <span className="font-display text-headline-lg tabular-nums text-light-primary">
                {stat.value}
              </span>
              <span className={`font-body text-body-sm tabular-nums ${stat.tone}`}>
                {stat.note}
              </span>
            </div>
          </div>
        ))}
      </section>

      <section
        id="recommended-jobs"
        aria-labelledby="recommended-jobs-heading"
        className="flex scroll-mt-24 flex-col gap-gutter-md"
      >
        <div className="flex items-center justify-between gap-gutter-md">
          <div>
            <h3
              id="recommended-jobs-heading"
              className="font-headline text-headline-sm text-light-primary"
            >
              Recommended Jobs
            </h3>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Matched to your {data.profile.degreeProgram} skills and{" "}
              {data.profile.semester} availability.
            </p>
          </div>
          <Link
            href="/student/dashboard#recommended-jobs"
            className="shrink-0 font-label text-label-md text-light-secondary hover:underline"
          >
            View All Jobs
          </Link>
        </div>

        {data.recommendedJobs.length === 0 ? (
          <div className="rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg font-body text-body-md text-light-on-surface-variant">
            No active jobs are published right now. Check back after companies post new
            openings.
          </div>
        ) : (
          <div className="grid grid-cols-1 items-stretch gap-gutter-md md:grid-cols-3">
            {data.recommendedJobs.map((job, index) => (
              <article
                key={job.id}
                className="flex h-full flex-col justify-between gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg"
              >
                <div className="flex flex-col gap-gutter-sm">
                  <div className="flex items-start justify-between gap-gutter-sm">
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded font-headline text-label-md ${
                        logoStyles[index % logoStyles.length]
                      }`}
                    >
                      {job.initials}
                    </span>
                    <span className="rounded-full bg-light-secondary-container px-2.5 py-0.5 font-label text-label-sm text-light-on-secondary-container">
                      {job.type}
                    </span>
                  </div>
                  <div>
                    <h4 className="font-headline text-label-lg text-light-primary">
                      {job.title}
                    </h4>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      {job.company}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 font-body text-body-sm text-light-on-surface-variant">
                    <Icon name="location_on" className="text-body-md text-light-primary" />
                    <span>
                      {job.location} - {job.workMode}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => apply(job.id)}
                  disabled={isPending}
                  className="inline-flex w-full items-center justify-center gap-gutter-xs rounded bg-light-primary px-gutter-md py-2.5 font-label text-label-md text-light-on-primary transition-colors duration-150 ease-out hover:bg-light-primary-container disabled:opacity-60"
                >
                  <span>{pendingJob === job.id ? "Applying..." : "Apply Now"}</span>
                </button>
              </article>
            ))}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 items-start gap-gutter-lg xl:grid-cols-3">
        <section
          id="applications"
          aria-labelledby="recent-apps-heading"
          className="scroll-mt-24 overflow-hidden rounded-md border border-light-outline-variant bg-light-surface xl:col-span-2"
        >
          <div className="flex items-center justify-between gap-gutter-md border-b border-light-outline-variant px-gutter-lg py-gutter-md">
            <h3
              id="recent-apps-heading"
              className="font-headline text-headline-sm text-light-primary"
            >
              Recent Applications
            </h3>
            <Link
              href="/student/dashboard#applications"
              className="font-label text-label-md text-light-secondary hover:underline"
            >
              View All
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                  <th
                    scope="col"
                    className="px-gutter-lg py-3 font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant"
                  >
                    Job Title
                  </th>
                  <th
                    scope="col"
                    className="px-gutter-lg py-3 font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant"
                  >
                    Company
                  </th>
                  <th
                    scope="col"
                    className="px-gutter-lg py-3 font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant"
                  >
                    Applied Date
                  </th>
                  <th
                    scope="col"
                    className="px-gutter-lg py-3 font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant"
                  >
                    Application Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant/60">
                {data.applications.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-gutter-lg py-6 font-body text-body-sm text-light-on-surface-variant"
                    >
                      No applications yet. Apply to a recommended job to start tracking
                      progress here.
                    </td>
                  </tr>
                ) : (
                  data.applications.map((application) => (
                    <tr
                      key={application.id}
                      className="transition-colors hover:bg-light-surface-container-low/60"
                    >
                      <td className="px-gutter-lg py-3.5 font-label text-label-md text-light-primary">
                        {application.title}
                      </td>
                      <td className="px-gutter-lg py-3.5 font-body text-body-sm text-light-on-surface">
                        {application.company}
                      </td>
                      <td className="px-gutter-lg py-3.5 font-body text-body-sm tabular-nums text-light-on-surface-variant">
                        {application.appliedDate}
                      </td>
                      <td className="px-gutter-lg py-3.5">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-label text-label-sm ${statusClass(
                            application.status,
                          )}`}
                        >
                          {application.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section
          id="interviews"
          aria-labelledby="upcoming-interviews-heading"
          className="flex scroll-mt-24 flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg"
        >
          <div className="flex items-center justify-between gap-gutter-sm border-b border-light-outline-variant/60 pb-gutter-sm">
            <h3
              id="upcoming-interviews-heading"
              className="font-headline text-headline-sm text-light-primary"
            >
              Upcoming Interviews
            </h3>
            <Link
              href="/student/dashboard#interviews"
              className="font-label text-label-sm text-light-secondary hover:underline"
            >
              View All
            </Link>
          </div>

          {data.interviews.length === 0 ? (
            <p className="font-body text-body-sm text-light-on-surface-variant">
              No interviews scheduled yet. Shortlisted applications will appear here.
            </p>
          ) : (
            <div className="flex flex-col gap-gutter-sm">
              {data.interviews.map((interview) => (
                <div
                  key={interview.id}
                  className="flex flex-col gap-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low p-gutter-md"
                >
                  <div className="flex items-start justify-between gap-gutter-sm">
                    <span className="font-label text-label-md text-light-primary">
                      {interview.title}
                    </span>
                    <span className="shrink-0 rounded-full bg-light-secondary-container px-2 py-0.5 font-label text-label-sm text-light-on-secondary-container">
                      {interview.mode}
                    </span>
                  </div>
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    {interview.company}
                    {interview.location ? ` - ${interview.location}` : ""}
                  </span>
                  <div className="flex items-center gap-gutter-md pt-1 font-body text-label-sm tabular-nums text-light-primary">
                    <span className="inline-flex items-center gap-1">
                      <Icon name="calendar_today" className="text-body-sm" />
                      <span>{interview.date}</span>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Icon name="schedule" className="text-body-sm" />
                      <span>{interview.time}</span>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
