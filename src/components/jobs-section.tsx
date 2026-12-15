"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { Job, JobType } from "@/data/landing";

type Filter = "all" | JobType;

const filters: { value: Filter; label: string }[] = [
  { value: "all", label: "All Roles" },
  { value: "Full-time", label: "Full-time" },
  { value: "Internship", label: "Internship" },
];

function jobSkeleton() {
  return (
    <div className="h-full rounded-md border border-light-outline-variant bg-light-surface p-6 animate-pulse" />
  );
}

export function JobsSection({ jobs, isLoading }: { jobs: Job[]; isLoading?: boolean }) {
  if (isLoading) {
    return (
      <section
        id="jobs"
        className="border-y border-light-outline-variant/60 bg-light-surface-container-low py-section"
      >
        <div className="mx-auto flex max-w-7xl flex-col gap-gutter-xl px-gutter-md sm:px-gutter-lg lg:px-gutter-xl">
          <div className="flex flex-col justify-between gap-gutter-md md:flex-row md:items-end">
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-headline text-headline-lg-mobile text-light-primary md:text-headline-lg">
                Latest Job Opportunities
              </h2>
              <p className="max-w-prose font-body text-body-md text-light-on-surface-variant">
                Graduate positions and summer internships open to BIIT students
                across computing and management tracks.
              </p>
            </div>

            <div
              className="flex flex-wrap items-center gap-gutter-sm"
              role="group"
              aria-label="Filter job opportunities"
            >
              {filters.map((filter) => {
                const isActive = false;
                return (
                  <button
                    key={filter.value}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => {}}
                    className={`rounded-full px-3.5 py-1.5 font-label text-label-md transition-colors duration-150 ease-out ${
                      isActive
                        ? "bg-light-primary text-light-on-primary"
                        : "border border-light-outline-variant bg-light-surface text-light-on-surface-variant hover:border-light-primary"
                    }`}
                  >
                    {filter.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 items-stretch gap-gutter-lg md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }, jobSkeleton).map((skeleton) => (
              <article
                key={Math.random()}
                className="flex h-full flex-col justify-between gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg transition-colors duration-150 ease-out hover:border-light-secondary"
              >
                <header className="flex items-start justify-between gap-gutter-md">
                  <div />
                  <div />
                </header>
                <div />
                <footer className="flex items-center justify-between gap-gutter-md border-t border-light-outline-variant/60 pt-gutter-sm">
                  <span />
                  <Link
                    href="/student/register"
                    className="inline-flex items-center justify-center rounded bg-light-primary px-gutter-md py-2 font-label text-label-md text-light-on-primary transition-colors duration-150 ease-out hover:bg-light-primary-container"
                  >
                    Apply Now
                  </Link>
                </footer>
              </article>
            ))}
          </div>
        </div>
      </section>
    );
  }

  const [activeFilter, setActiveFilter] = useState<Filter>("all");

  const visibleJobs = useMemo(
    () =>
      activeFilter === "all"
        ? jobs
        : jobs.filter((job) => job.type === activeFilter),
    [activeFilter],
  );

  return (
    <section
      id="jobs"
      className="border-y border-light-outline-variant/60 bg-light-surface-container-low py-section"
    >
      <div className="mx-auto flex max-w-7el flex-col gap-gutter-xl px-gutter-md sm:px-gutter-lg lg:px-gutter-xl">
        <div className="flex flex-col justify-between gap-gutter-md md:flex-row md:items-end">
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-lg-mobile text-light-primary md:text-headline-lg">
              Latest Job Opportunities
            </h2>
            <p className="max-w-prose font-body text-body-md text-light-on-surface-variant">
              Graduate positions and summer internships open to BIIT students
              across computing and management tracks.
            </p>
          </div>

          <div
            className="flex flex-wrap items-center gap-gutter-sm"
            role="group"
            aria-label="Filter job opportunities"
          >
            {filters.map((filter) => {
              const isActive = activeFilter === filter.value;
              return (
                <button
                  key={filter.value}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setActiveFilter(filter.value)}
                  className={`rounded-full px-3.5 py-1.5 font-label text-label-md transition-colors duration-150 ease-out ${
                    isActive
                      ? "bg-light-primary text-light-on-primary"
                      : "border border-light-outline-variant bg-light-surface text-light-on-surface-variant hover:border-light-primary"
                  }`}
                >
                  {filter.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 items-stretch gap-gutter-lg md:grid-cols-2 lg:grid-cols-3">
          {visibleJobs.map((job) => (
            <article
              key={job.id}
              className="flex h-full flex-col justify-between gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg transition-colors duration-150 ease-out hover:border-light-secondary"
            >
              <header className="flex items-start justify-between gap-gutter-md">
                <div>
                  <h3 className="font-headline text-headline-sm text-light-primary">
                    {job.title}
                  </h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    {job.company} &middot; {job.location}
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center rounded-full bg-light-secondary-container px-2.5 py-1 font-label text-label-sm text-light-on-secondary-container">
                  {job.type}
                </span>
              </header>
              <div>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  {job.description}
                </p>
              </div>
              <footer className="flex items-center justify-between gap-gutter-md border-t border-light-outline-variant/60 pt-gutter-sm">
                <span className="font-mono text-mono-md tabular-nums text-light-on-surface-variant">
                  {job.salary}
                </span>
                <Link
                  href="/student/register"
                  className="inline-flex items-center justify-center rounded bg-light-primary px-gutter-md py-2 font-label text-label-md text-light-on-primary transition-colors duration-150 ease-out hover:bg-light-primary-container"
                >
                  Apply Now
                </Link>
              </footer>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
