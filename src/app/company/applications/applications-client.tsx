"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/icon";
import type { Application, ApplicationStatus } from "@/lib/company-store";
import type { ActionResult } from "../manage-jobs/actions";
import { setApplicationStatusAction } from "./actions";

const PAGE_SIZE = 8;

const avatarTones = [
  "bg-light-primary text-light-on-primary",
  "bg-light-primary-container text-light-on-primary-container",
  "bg-light-secondary-container text-light-on-secondary-container",
  "bg-light-surface-container text-light-primary",
];

function formatDate(iso: string) {
  const date = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  });
}

function statusPill(status: ApplicationStatus) {
  if (status === "Shortlisted")
    return "bg-light-secondary-container text-light-on-secondary-container";
  if (status === "Accepted") return "bg-emerald-100 text-emerald-800";
  if (status === "Interview Scheduled") return "bg-indigo-100 text-indigo-800";
  if (status === "Rejected") return "bg-light-error-container text-light-on-error-container";
  return "bg-light-surface-container text-light-on-surface-variant";
}

function downloadCv(
  application: Application,
  onMissing: (message: string) => void,
) {
  if (!application.cvDataUrl) {
    onMissing(`${application.name} has not uploaded a CV yet.`);
    return;
  }
  const link = document.createElement("a");
  link.href = application.cvDataUrl;
  link.download = application.cvFile || `${application.name}-CV.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

export function ApplicationsClient({ applications }: { applications: Application[] }) {
  const router = useRouter();
  const detailRef = useRef<HTMLDivElement>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | ApplicationStatus>("All");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState(applications[0]?.id ?? "");
  const [feedback, setFeedback] = useState<ActionResult | null>(null);
  const [isPending, startTransition] = useTransition();

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return applications.filter((application) => {
      const matchesSearch =
        !query ||
        application.name.toLowerCase().includes(query) ||
        application.jobTitle.toLowerCase().includes(query);
      const matchesStatus =
        statusFilter === "All" || application.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [applications, search, statusFilter]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const visible = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const selected =
    applications.find((application) => application.id === selectedId) ?? applications[0] ?? null;

  function selectApplication(id: string) {
    setSelectedId(id);
    requestAnimationFrame(() =>
      detailRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  }

  function updateStatus(application: Application, status: ApplicationStatus) {
    startTransition(async () => {
      const result = await setApplicationStatusAction(application.id, status);
      setFeedback(result);
      if (result.ok) router.refresh();
    });
  }

  const filters: ("All" | ApplicationStatus)[] = [
    "All",
    "Pending",
    "Shortlisted",
    "Interview Scheduled",
    "Accepted",
    "Rejected",
  ];

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-col gap-gutter-xs">
        <h2 className="text-balance font-display text-headline-lg-mobile text-light-primary md:text-headline-lg">
          Job Applications
        </h2>
        <p className="text-pretty font-body text-body-md text-light-on-surface-variant">
          Review candidate profiles, preview student CVs, and shortlist applicants for BIIT
          Job Fair interviews.
        </p>
      </div>

      {feedback ? (
        <div
          role="status"
          className={`flex items-start gap-gutter-sm rounded-md border p-gutter-md font-body text-body-sm ${
            feedback.ok
              ? "border-light-secondary/40 bg-light-secondary-container text-light-on-secondary-container"
              : "border-light-error/40 bg-light-error-container text-light-on-error-container"
          }`}
        >
          <Icon name={feedback.ok ? "check_circle" : "error"} className="shrink-0 text-body-lg" />
          <span>{feedback.message}</span>
        </div>
      ) : null}

      <div className="flex flex-col justify-between gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-md md:flex-row md:items-center">
        <div className="relative flex max-w-md flex-1 items-center">
          <Icon
            name="search"
            className="pointer-events-none absolute left-3 text-body-lg text-light-on-surface-variant"
          />
          <input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search by student name or job title"
            aria-label="Search by student name or job title"
            className="w-full rounded border border-light-outline-variant bg-light-surface-container-low py-2 pl-10 pr-gutter-md font-body text-body-sm text-light-on-surface placeholder:text-light-on-surface-variant/70 focus:border-light-secondary focus:ring-1 focus:ring-light-secondary focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap items-center gap-gutter-sm" role="group" aria-label="Filter applications by status">
          {filters.map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => {
                setStatusFilter(filter);
                setPage(1);
              }}
              className={`rounded-full px-3.5 py-1.5 font-label text-label-md transition-colors duration-150 ease-out ${
                statusFilter === filter
                  ? "bg-light-primary text-light-on-primary"
                  : "border border-light-outline-variant bg-light-surface text-light-on-surface-variant hover:border-light-primary"
              }`}
            >
              {filter}
            </button>
          ))}
        </div>
      </div>

      <section
        aria-labelledby="applications-table-heading"
        className="overflow-hidden rounded-md border border-light-outline-variant bg-light-surface"
      >
        <div className="flex items-center justify-between gap-gutter-md border-b border-light-outline-variant px-gutter-lg py-gutter-md">
          <h3 id="applications-table-heading" className="font-headline text-headline-sm text-light-primary">
            Candidate Submissions
          </h3>
          <span className="font-label text-label-md tabular-nums text-light-on-surface-variant">
            {filtered.length} shown
          </span>
        </div>

        {visible.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                  {["Student Name", "Email", "Applied Job", "University", "Applied Date", "Status", "Actions"].map(
                    (heading) => (
                      <th
                        key={heading}
                        scope="col"
                        className="whitespace-nowrap px-3 py-3 font-label text-label-md text-light-on-surface-variant first:pl-4 last:pr-4"
                      >
                        {heading}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant/60">
                {visible.map((application) => {
                  const index = applications.findIndex((item) => item.id === application.id);
                  return (
                    <tr
                      key={application.id}
                      className={`transition-colors duration-150 ease-out ${
                        selected?.id === application.id
                          ? "bg-light-secondary-container/20"
                          : "hover:bg-light-surface-container-low"
                      }`}
                    >
                      <td className="whitespace-nowrap px-gutter-lg py-3.5">
                        <div className="flex items-center gap-gutter-sm">
                          <span
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-label text-label-sm ${avatarTones[index % avatarTones.length]}`}
                          >
                            {application.initials}
                          </span>
                          <span className="font-label text-label-md text-light-primary">
                            {application.name}
                          </span>
                        </div>
                      </td>
                      <td className="px-gutter-md py-3.5 font-body text-body-sm text-light-on-surface-variant">
                        {application.email}
                      </td>
                      <td className="px-gutter-md py-3.5 font-body text-body-sm text-light-primary">
                        {application.jobTitle}
                      </td>
                      <td className="px-gutter-md py-3.5 font-body text-body-sm text-light-on-surface-variant">
                        {application.university}
                      </td>
                      <td className="whitespace-nowrap px-gutter-md py-3.5 font-body text-body-sm tabular-nums text-light-on-surface-variant">
                        {formatDate(application.appliedDate)}
                      </td>
                      <td className="px-gutter-md py-3.5">
                        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-label text-label-sm ${statusPill(application.status)}`}>
                          {application.status}
                        </span>
                      </td>
                      <td className="px-gutter-lg py-3.5">
                        <div className="flex items-center gap-gutter-xs whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => downloadCv(application, (message) => setFeedback({ ok: false, message }))}
                            className="rounded border border-light-outline-variant bg-light-surface px-2.5 py-1 font-label text-label-sm text-light-primary hover:border-light-primary"
                          >
                            View CV
                          </button>
                          <button
                            type="button"
                            onClick={() => selectApplication(application.id)}
                            className="rounded border border-light-outline-variant bg-light-surface px-2.5 py-1 font-label text-label-sm text-light-on-surface-variant hover:border-light-primary hover:text-light-primary"
                          >
                            View Profile
                          </button>
                          <button
                            type="button"
                            onClick={() => updateStatus(application, "Shortlisted")}
                            disabled={isPending}
                            aria-label={`Shortlist ${application.name}`}
                            title="Shortlist"
                            className="rounded bg-light-secondary-container p-1.5 text-light-on-secondary-container hover:bg-light-primary hover:text-light-on-primary disabled:opacity-50"
                          >
                            <Icon name="check" className="text-body-md" />
                          </button>
                          <button
                            type="button"
                            onClick={() => updateStatus(application, "Accepted")}
                            disabled={isPending}
                            aria-label={`Accept ${application.name}`}
                            title="Accept"
                            className="rounded bg-emerald-100 p-1.5 text-emerald-700 hover:bg-emerald-600 hover:text-white disabled:opacity-50"
                          >
                            <Icon name="done_all" className="text-body-md" />
                          </button>
                          <button
                            type="button"
                            onClick={() => updateStatus(application, "Rejected")}
                            disabled={isPending}
                            aria-label={`Reject ${application.name}`}
                            title="Reject"
                            className="rounded bg-light-surface-container p-1.5 text-light-on-surface-variant hover:bg-light-error-container hover:text-light-on-error-container disabled:opacity-50"
                          >
                            <Icon name="close" className="text-body-md" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center gap-gutter-md p-gutter-xl text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-light-secondary-container text-light-on-secondary-container">
              <Icon name="group_off" className="text-headline-md" />
            </div>
            <div className="flex max-w-md flex-col gap-gutter-xs">
              <h3 className="font-headline text-headline-sm text-light-primary">
                No applications found
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                No applications match your current search or status filter.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setStatusFilter("All");
                setPage(1);
              }}
              className="rounded border border-light-outline-variant bg-light-surface px-gutter-md py-2 font-label text-label-md text-light-primary hover:bg-light-surface-container-low"
            >
              Reset Filters
            </button>
          </div>
        )}

        <div className="flex flex-col justify-between gap-gutter-sm border-t border-light-outline-variant px-gutter-lg py-gutter-md sm:flex-row sm:items-center">
          <p className="font-body text-body-sm tabular-nums text-light-on-surface-variant">
            Showing {visible.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1}–
            {(currentPage - 1) * PAGE_SIZE + visible.length} of {filtered.length} applications
          </p>
          <nav aria-label="Applications pagination" className="flex items-center gap-gutter-xs">
            <button
              type="button"
              onClick={() => setPage((value) => Math.max(1, value - 1))}
              disabled={currentPage === 1}
              className="rounded border border-light-outline-variant bg-light-surface px-3 py-1.5 font-label text-label-sm text-light-on-surface-variant hover:bg-light-surface-container-low disabled:opacity-50"
            >
              Previous
            </button>
            {Array.from({ length: pageCount }, (_, index) => index + 1).map((number) => (
              <button
                key={number}
                type="button"
                onClick={() => setPage(number)}
                aria-current={number === currentPage ? "page" : undefined}
                className={`rounded px-3 py-1.5 font-label text-label-sm tabular-nums ${
                  number === currentPage
                    ? "bg-light-primary text-light-on-primary"
                    : "border border-light-outline-variant bg-light-surface text-light-primary hover:bg-light-surface-container-low"
                }`}
              >
                {number}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setPage((value) => Math.min(pageCount, value + 1))}
              disabled={currentPage === pageCount}
              className="rounded border border-light-outline-variant bg-light-surface px-3 py-1.5 font-label text-label-sm text-light-primary hover:bg-light-surface-container-low disabled:opacity-50"
            >
              Next
            </button>
          </nav>
        </div>
      </section>

      {selected ? (
        <section
          ref={detailRef}
          aria-labelledby="detail-panel-heading"
          className="grid scroll-mt-24 grid-cols-1 gap-gutter-xl rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg sm:p-gutter-xl lg:grid-cols-12"
        >
          <div className="flex flex-col gap-gutter-md lg:col-span-6">
            <div className="flex items-start justify-between gap-gutter-md border-b border-light-outline-variant/60 pb-gutter-md">
              <div className="flex items-center gap-gutter-md">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-light-primary font-headline text-headline-sm text-light-on-primary">
                  {selected.initials}
                </span>
                <div>
                  <h2 id="detail-panel-heading" className="font-headline text-headline-md text-light-primary">
                    {selected.name}
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Applied for {selected.jobTitle} · {formatDate(selected.appliedDate)}
                  </p>
                </div>
              </div>
              <span className={`inline-flex shrink-0 items-center rounded-full px-3 py-1 font-label text-label-sm ${statusPill(selected.status)}`}>
                {selected.status}
              </span>
            </div>

            <dl className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
              <div>
                <dt className="font-label text-label-sm text-light-on-surface-variant">Email Address</dt>
                <dd className="mt-0.5 break-all font-body text-body-sm text-light-primary">{selected.email}</dd>
              </div>
              <div>
                <dt className="font-label text-label-sm text-light-on-surface-variant">Phone Number</dt>
                <dd className="mt-0.5 font-body text-body-sm tabular-nums text-light-primary">{selected.phone}</dd>
              </div>
              <div>
                <dt className="font-label text-label-sm text-light-on-surface-variant">University &amp; Program</dt>
                <dd className="mt-0.5 font-body text-body-sm text-light-primary">{selected.program}</dd>
              </div>
              <div>
                <dt className="font-label text-label-sm text-light-on-surface-variant">CGPA</dt>
                <dd className="mt-0.5 font-mono text-mono-md tabular-nums text-light-primary">{selected.gpa}</dd>
              </div>
            </dl>

            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-on-surface-variant">Skills</span>
              <div className="flex flex-wrap gap-gutter-xs">
                {selected.skills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-full bg-light-surface-container px-2.5 py-1 font-label text-label-sm text-light-primary"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-gutter-sm pt-gutter-sm">
              <button
                type="button"
                onClick={() => updateStatus(selected, "Shortlisted")}
                disabled={isPending}
                className="inline-flex items-center gap-gutter-xs rounded bg-light-primary px-gutter-md py-2 font-label text-label-md text-light-on-primary hover:bg-light-primary-container disabled:opacity-60"
              >
                <Icon name="check_circle" className="text-body-lg" />
                <span>Shortlist Candidate</span>
              </button>
              <button
                type="button"
                onClick={() => updateStatus(selected, "Accepted")}
                disabled={isPending}
                className="inline-flex items-center gap-gutter-xs rounded bg-emerald-600 px-gutter-md py-2 font-label text-label-md text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                <Icon name="done_all" className="text-body-lg" />
                <span>Accept Candidate</span>
              </button>
              <button
                type="button"
                onClick={() => updateStatus(selected, "Rejected")}
                disabled={isPending}
                className="inline-flex items-center gap-gutter-xs rounded border border-light-outline-variant bg-light-surface px-gutter-md py-2 font-label text-label-md text-light-error hover:border-light-error hover:bg-light-error-container disabled:opacity-60"
              >
                <Icon name="cancel" className="text-body-lg" />
                <span>Reject</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-gutter-md lg:col-span-6">
            <div className="flex items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <Icon name="description" className="text-headline-sm text-light-secondary" />
                <h3 className="font-headline text-headline-sm text-light-primary">CV Preview</h3>
              </div>
              <span className="font-mono text-label-sm text-light-on-surface-variant">
                {selected.cvFile || "No CV uploaded"}
              </span>
            </div>

            {selected.cvDataUrl ? (
              <button
                type="button"
                onClick={() => downloadCv(selected, (message) => setFeedback({ ok: false, message }))}
                className="inline-flex w-fit items-center gap-gutter-xs rounded border border-light-primary px-gutter-md py-2 font-label text-label-md text-light-primary hover:bg-light-primary hover:text-light-on-primary"
              >
                <Icon name="download" className="text-body-lg" />
                <span>Download CV (PDF)</span>
              </button>
            ) : null}

            <div className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-low p-gutter-lg">
              <div className="flex items-center justify-between border-b border-light-outline-variant/60 pb-gutter-sm">
                <div>
                  <p className="font-headline text-label-lg text-light-primary">{selected.name}</p>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    {selected.cvTagline}
                  </p>
                </div>
                <span className="font-mono text-label-sm text-light-on-surface-variant">PDF</span>
              </div>

              <div className="flex flex-col gap-gutter-sm">
                <div>
                  <p className="font-label text-label-sm text-light-primary">Education</p>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    {selected.cvEducation}
                  </p>
                </div>
                <div>
                  <p className="font-label text-label-sm text-light-primary">Final Year Project</p>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    {selected.cvProject}
                  </p>
                </div>
                <div>
                  <p className="font-label text-label-sm text-light-primary">Experience</p>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    {selected.cvExperience}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}
