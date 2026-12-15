import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { connection } from "next/server";
import { CompanyShell } from "@/components/company-shell";
import { Icon } from "@/components/icon";
import {
  getCompanyDashboardData,
  type ApplicationStatus,
} from "@/lib/company-store";

export const metadata: Metadata = {
  title: "Company Dashboard - BIIT Job Fair",
};

const secondaryBadge =
  "inline-flex items-center rounded-full bg-light-secondary-container px-2.5 py-0.5 font-label text-label-sm text-light-on-secondary-container";
const mutedBadge =
  "inline-flex items-center rounded-full bg-light-surface-container px-2.5 py-0.5 font-label text-label-sm text-light-on-surface-variant";
const primaryBadge =
  "inline-flex items-center rounded-full bg-light-primary px-2.5 py-0.5 font-label text-label-sm text-light-on-primary";
const successBadge =
  "inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-0.5 font-label text-label-sm text-emerald-800";

const toneClasses = [
  "bg-light-primary text-light-on-primary",
  "bg-light-primary-container text-light-on-primary-container",
  "bg-light-secondary-container text-light-on-secondary-container",
  "bg-light-surface-container text-light-primary",
];

function applicationBadge(status: ApplicationStatus) {
  if (status === "Accepted") return successBadge;
  if (status === "Interview Scheduled") return primaryBadge;
  if (status === "Shortlisted") return secondaryBadge;
  if (status === "Rejected") return "inline-flex items-center rounded-full bg-light-error-container px-2.5 py-0.5 font-label text-label-sm text-light-on-error-container";
  return mutedBadge;
}

function DashboardFallback() {
  return (
    <CompanyShell active="dashboard">
      <p className="font-body text-body-md text-light-on-surface-variant">
        Loading company dashboard...
      </p>
    </CompanyShell>
  );
}

async function CompanyDashboardData() {
  await connection();
  const data = await getCompanyDashboardData();

  if (!data) {
    return (
      <CompanyShell active="dashboard">
        <p className="font-body text-body-md text-light-on-surface-variant">
          Sign in as a company to view your recruitment overview.
        </p>
      </CompanyShell>
    );
  }

  const stats = [
    { label: "Total Jobs Posted", value: String(data.stats.jobs), icon: "work_outline" },
    { label: "Active Jobs", value: String(data.stats.activeJobs), icon: "check_circle" },
    { label: "Total Applications", value: String(data.stats.applications), icon: "groups" },
    { label: "Scheduled Interviews", value: String(data.stats.interviews), icon: "event_available" },
  ];

  return (
    <CompanyShell active="dashboard">
      <section
        aria-label="Quick actions"
        className="flex flex-col justify-between gap-gutter-md sm:flex-row sm:items-center"
      >
        <p className="font-body text-body-md text-light-on-surface-variant">
          Spring 2026 BIIT Job Fair recruitment overview for {data.companyName}
        </p>
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <Link
            href="/company/post-job"
            className="inline-flex items-center justify-center gap-gutter-sm rounded bg-light-primary px-gutter-md py-2.5 font-label text-label-md text-light-on-primary transition-colors duration-150 ease-out hover:bg-light-primary-container"
          >
            <Icon name="add" className="text-body-lg" />
            <span>Post New Job</span>
          </Link>
          <Link
            href="/company/applications"
            className="inline-flex items-center justify-center gap-gutter-sm rounded border border-light-outline-variant bg-light-surface px-gutter-md py-2.5 font-label text-label-md text-light-primary transition-colors duration-150 ease-out hover:border-light-primary hover:bg-light-surface-container-low"
          >
            <Icon name="assignment_ind" className="text-body-lg" />
            <span>View Applications</span>
          </Link>
          <Link
            href="/company/profile"
            className="inline-flex items-center justify-center gap-gutter-sm rounded border border-light-outline-variant bg-light-surface px-gutter-md py-2.5 font-label text-label-md text-light-primary transition-colors duration-150 ease-out hover:border-light-primary hover:bg-light-surface-container-low"
          >
            <Icon name="edit" className="text-body-lg" />
            <span>Edit Profile</span>
          </Link>
        </div>
      </section>

      <section
        aria-label="Dashboard statistics"
        className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2 lg:gap-gutter-lg xl:grid-cols-4"
      >
        {stats.map((stat) => (
          <article
            key={stat.label}
            className="flex flex-col gap-gutter-sm rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg"
          >
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-md text-light-on-surface-variant">
                {stat.label}
              </span>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-light-secondary-container text-light-on-secondary-container">
                <Icon name={stat.icon} className="text-body-lg" />
              </span>
            </div>
            <p className="font-display text-headline-lg-mobile tabular-nums text-light-primary md:text-headline-lg">
              {stat.value}
            </p>
          </article>
        ))}
      </section>

      <div className="grid grid-cols-1 items-start gap-gutter-lg xl:grid-cols-12">
        <section
          aria-labelledby="recent-jobs-heading"
          className="overflow-hidden rounded-md border border-light-outline-variant bg-light-surface xl:col-span-7"
        >
          <div className="flex items-center justify-between gap-gutter-md border-b border-light-outline-variant p-gutter-lg">
            <h2 id="recent-jobs-heading" className="font-headline text-headline-sm text-light-primary">
              Recent Job Postings
            </h2>
            <Link
              href="/company/manage-jobs"
              className="font-label text-label-md text-light-secondary transition-colors duration-150 ease-out hover:text-light-primary"
            >
              View All
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                  <th scope="col" className="px-gutter-lg py-3 font-label text-label-md text-light-on-surface-variant">Job Title</th>
                  <th scope="col" className="px-gutter-md py-3 font-label text-label-md text-light-on-surface-variant">Date Posted</th>
                  <th scope="col" className="px-gutter-md py-3 font-label text-label-md text-light-on-surface-variant">Applications</th>
                  <th scope="col" className="px-gutter-lg py-3 font-label text-label-md text-light-on-surface-variant">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant/60">
                {data.recentJobs.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-gutter-lg py-6 text-center font-body text-body-sm text-light-on-surface-variant">
                      No jobs posted yet. Use &ldquo;Post New Job&rdquo; to publish your first opening.
                    </td>
                  </tr>
                ) : (
                  data.recentJobs.map((job) => (
                    <tr key={job.id} className="transition-colors duration-150 ease-out hover:bg-light-surface-container-low/60">
                      <td className="px-gutter-lg py-3.5 font-label text-label-md text-light-primary">
                        <Link href="/company/manage-jobs" className="hover:text-light-secondary">
                          {job.title}
                        </Link>
                      </td>
                      <td className="px-gutter-md py-3.5 font-body text-body-sm tabular-nums text-light-on-surface-variant">{job.postedDate}</td>
                      <td className="px-gutter-md py-3.5 font-mono text-mono-md tabular-nums text-light-primary">{job.applications}</td>
                      <td className="px-gutter-lg py-3.5">
                        <span className={job.status === "Active" ? secondaryBadge : mutedBadge}>
                          {job.status}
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
          aria-labelledby="recent-applications-heading"
          className="overflow-hidden rounded-md border border-light-outline-variant bg-light-surface xl:col-span-5"
        >
          <div className="flex items-center justify-between gap-gutter-md border-b border-light-outline-variant p-gutter-lg">
            <h2 id="recent-applications-heading" className="font-headline text-headline-sm text-light-primary">
              Recent Applications
            </h2>
            <Link
              href="/company/applications"
              className="font-label text-label-md text-light-secondary transition-colors duration-150 ease-out hover:text-light-primary"
            >
              View All
            </Link>
          </div>

          <div className="divide-y divide-light-outline-variant/60">
            {data.recentApplications.length === 0 ? (
              <p className="px-gutter-lg py-6 font-body text-body-sm text-light-on-surface-variant">
                No applications received yet.
              </p>
            ) : (
              data.recentApplications.map((application, index) => (
                <Link
                  key={application.id}
                  href="/company/applications"
                  className="flex items-center justify-between gap-gutter-md px-gutter-lg py-3.5 transition-colors duration-150 ease-out hover:bg-light-surface-container-low/60"
                >
                  <div className="flex min-w-0 items-center gap-gutter-sm">
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-label text-label-sm ${toneClasses[index % toneClasses.length]}`}>
                      {application.initials}
                    </span>
                    <div className="min-w-0">
                      <h3 className="truncate font-label text-label-md text-light-primary">{application.name}</h3>
                      <p className="truncate font-body text-body-sm text-light-on-surface-variant">{application.jobTitle}</p>
                    </div>
                  </div>
                  <span className={`shrink-0 ${applicationBadge(application.status)}`}>
                    {application.status}
                  </span>
                </Link>
              ))
            )}
          </div>
        </section>
      </div>
    </CompanyShell>
  );
}

export default function CompanyDashboardPage() {
  return (
    <Suspense fallback={<DashboardFallback />}>
      <CompanyDashboardData />
    </Suspense>
  );
}
