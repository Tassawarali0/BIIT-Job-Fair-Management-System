"use client";

import { useMemo, useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/icon";
import type { Job, JobStatus } from "@/lib/company-store";
import {
  createJobAction,
  deleteJobAction,
  setJobStatusAction,
  updateJobAction,
  type ActionResult,
} from "./actions";

const PAGE_SIZE = 6;

const controlBase =
  "w-full px-gutter-md py-2 rounded bg-light-surface border text-light-on-surface font-body text-body-sm focus:ring-1 focus:outline-none transition-colors duration-150 ease-out";
const controlClass =
  `${controlBase} border-light-outline-variant focus:border-light-secondary focus:ring-light-secondary`;

function formatDate(iso: string) {
  const date = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  });
}

function statusPill(status: JobStatus) {
  if (status === "Active")
    return "bg-light-secondary-container text-light-on-secondary-container";
  if (status === "Draft") return "bg-light-primary/10 text-light-primary";
  return "bg-light-surface-container text-light-on-surface-variant";
}

type DialogState = { mode: "create" } | { mode: "edit"; job: Job } | null;

function JobDialog({
  state,
  onClose,
  onDone,
}: {
  state: Exclude<DialogState, null>;
  onClose: () => void;
  onDone: (result: ActionResult) => void;
}) {
  const editing = state.mode === "edit" ? state.job : null;
  const [title, setTitle] = useState(editing?.title ?? "");
  const [jobType, setJobType] = useState(editing?.jobType ?? "Full-time");
  const [vacancies, setVacancies] = useState(String(editing?.vacancies ?? "1"));
  const [deadline, setDeadline] = useState(editing?.deadline ?? "");
  const [status, setStatus] = useState<JobStatus>(editing?.status ?? "Active");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = {
      title: title.trim(),
      jobType,
      vacancies: Number(vacancies),
      deadline,
      status,
    };

    startTransition(async () => {
      const result = editing
        ? await updateJobAction(editing.id, input)
        : await createJobAction(input);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      onDone(result);
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-light-scrim/40 p-gutter-md">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="job-dialog-title"
        className="w-full max-w-lg rounded-lg border border-light-outline-variant bg-light-surface p-gutter-lg sm:p-gutter-xl"
      >
        <div className="flex items-center justify-between gap-gutter-md">
          <h2 id="job-dialog-title" className="font-headline text-headline-sm text-light-primary">
            {editing ? "Edit Job" : "Add New Job"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded p-1 text-light-on-surface-variant hover:text-light-primary"
          >
            <Icon name="close" className="text-body-lg" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="job-title" className="font-label text-label-md text-light-primary">
              Job Title
            </label>
            <input
              id="job-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              required
              className={controlClass}
              placeholder="Junior Software Engineer"
            />
          </div>

          <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="job-type" className="font-label text-label-md text-light-primary">
                Job Type
              </label>
              <select
                id="job-type"
                value={jobType}
                onChange={(event) => setJobType(event.target.value)}
                className={controlClass}
              >
                <option value="Full-time">Full-time</option>
                <option value="Part-time">Part-time</option>
                <option value="Internship">Internship</option>
              </select>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="job-vacancies" className="font-label text-label-md text-light-primary">
                Vacancies
              </label>
              <input
                id="job-vacancies"
                type="number"
                min={1}
                value={vacancies}
                onChange={(event) => setVacancies(event.target.value)}
                required
                className={controlClass}
              />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="job-deadline" className="font-label text-label-md text-light-primary">
                Deadline
              </label>
              <input
                id="job-deadline"
                type="date"
                value={deadline}
                onChange={(event) => setDeadline(event.target.value)}
                required
                className={controlClass}
              />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="job-status" className="font-label text-label-md text-light-primary">
                Status
              </label>
              <select
                id="job-status"
                value={status}
                onChange={(event) => setStatus(event.target.value as JobStatus)}
                className={controlClass}
              >
                <option value="Active">Active</option>
                <option value="Draft">Draft</option>
                <option value="Closed">Closed</option>
              </select>
            </div>
          </div>

          {error ? (
            <p role="alert" className="font-body text-body-sm text-light-error">
              {error}
            </p>
          ) : null}

          <div className="flex flex-col-reverse gap-gutter-sm border-t border-light-outline-variant pt-gutter-md sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center rounded px-gutter-lg py-2 font-label text-label-md text-light-on-surface-variant hover:bg-light-surface-container-low"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex items-center justify-center rounded bg-light-primary px-gutter-lg py-2 font-label text-label-md text-light-on-primary hover:bg-light-primary-container disabled:opacity-60"
            >
              {isPending ? "Saving..." : editing ? "Save Changes" : "Create Job"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function ManageJobsClient({ jobs }: { jobs: Job[] }) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | JobStatus>("All");
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState<DialogState>(null);
  const [feedback, setFeedback] = useState<ActionResult | null>(null);
  const [isPending, startTransition] = useTransition();

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return jobs.filter((job) => {
      const matchesSearch =
        !query ||
        job.title.toLowerCase().includes(query) ||
        job.jobType.toLowerCase().includes(query);
      const matchesStatus = statusFilter === "All" || job.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [jobs, search, statusFilter]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const visible = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  function closeJob(job: Job) {
    if (!window.confirm(`Close "${job.title}"? Students will no longer be able to apply.`))
      return;
    startTransition(async () => {
      const result = await setJobStatusAction(job.id, "Closed");
      setFeedback(result);
      if (result.ok) router.refresh();
    });
  }

  function removeJob(job: Job) {
    if (!window.confirm(`Delete "${job.title}"? This cannot be undone.`)) return;
    startTransition(async () => {
      const result = await deleteJobAction(job.id);
      setFeedback(result);
      if (result.ok) router.refresh();
    });
  }

  const filters: ("All" | JobStatus)[] = ["All", "Active", "Draft", "Closed"];

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-col justify-between gap-gutter-md sm:flex-row sm:items-center">
        <div className="flex flex-col gap-gutter-xs">
          <h2 className="text-balance font-display text-headline-lg-mobile text-light-primary md:text-headline-lg">
            Manage Jobs
          </h2>
          <p className="text-pretty font-body text-body-md text-light-on-surface-variant">
            Monitor your published openings, edit drafts, and manage application deadlines.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setDialog({ mode: "create" })}
          className="inline-flex shrink-0 items-center justify-center gap-gutter-sm self-start rounded bg-light-primary px-gutter-lg py-2.5 font-label text-label-lg text-light-on-primary hover:bg-light-primary-container sm:self-auto"
        >
          <Icon name="add" className="text-body-lg" />
          <span>Add New Job</span>
        </button>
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
            placeholder="Search jobs by title or type"
            aria-label="Search jobs"
            className="w-full rounded border border-light-outline-variant bg-light-surface-container-low py-2 pl-10 pr-gutter-md font-body text-body-sm text-light-on-surface placeholder:text-light-on-surface-variant/70 focus:border-light-secondary focus:ring-1 focus:ring-light-secondary focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap items-center gap-gutter-sm" role="group" aria-label="Filter jobs by status">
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
        aria-labelledby="jobs-table-heading"
        className="overflow-hidden rounded-md border border-light-outline-variant bg-light-surface"
      >
        <div className="flex items-center justify-between gap-gutter-md border-b border-light-outline-variant px-gutter-lg py-gutter-md">
          <h3 id="jobs-table-heading" className="font-headline text-headline-sm text-light-primary">
            Job Listings
          </h3>
          <span className="font-label text-label-md tabular-nums text-light-on-surface-variant">
            {filtered.length} {filtered.length === 1 ? "job" : "jobs"}
          </span>
        </div>

        {visible.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                  {["Job Title", "Job Type", "Vacancies", "Applications", "Posted Date", "Deadline", "Status", "Actions"].map(
                    (heading) => (
                      <th
                        key={heading}
                        scope="col"
                        className="whitespace-nowrap px-3 py-3 font-label text-label-sm text-light-on-surface-variant first:pl-4 last:pr-4"
                      >
                        {heading}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant/60">
                {visible.map((job) => (
                  <tr key={job.id} className="hover:bg-light-surface-container-low/60">
                    <td className="whitespace-nowrap pl-4 pr-3 py-3.5 font-label text-label-md text-light-primary">
                      {job.title}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 font-body text-body-sm text-light-on-surface-variant">
                      {job.jobType}
                    </td>
                    <td className="px-3 py-3.5 font-mono text-mono-md tabular-nums text-light-primary">
                      {job.vacancies}
                    </td>
                    <td className="px-3 py-3.5 font-mono text-mono-md tabular-nums text-light-primary">
                      {job.applications}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 font-body text-body-sm tabular-nums text-light-on-surface-variant">
                      {formatDate(job.postedDate)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 font-body text-body-sm tabular-nums text-light-on-surface-variant">
                      {formatDate(job.deadline)}
                    </td>
                    <td className="px-3 py-3.5">
                      <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-label text-label-sm ${statusPill(job.status)}`}>
                        {job.status}
                      </span>
                    </td>
                    <td className="pl-3 pr-4 py-3.5">
                      <div className="flex items-center gap-gutter-xs whitespace-nowrap">
                        <Link
                          href="/company/applications"
                          className="rounded border border-light-outline-variant bg-light-surface px-2.5 py-1 font-label text-label-sm text-light-primary hover:border-light-primary"
                        >
                          View
                        </Link>
                        <button
                          type="button"
                          onClick={() => setDialog({ mode: "edit", job })}
                          className="rounded border border-light-outline-variant bg-light-surface px-2.5 py-1 font-label text-label-sm text-light-on-surface-variant hover:border-light-primary hover:text-light-primary"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => closeJob(job)}
                          disabled={isPending || job.status === "Closed"}
                          aria-label={`Close ${job.title}`}
                          title="Close"
                          className="rounded bg-light-surface-container p-1.5 text-light-on-surface-variant hover:bg-light-primary/10 hover:text-light-primary disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <Icon name="block" className="text-body-md" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeJob(job)}
                          disabled={isPending}
                          aria-label={`Delete ${job.title}`}
                          title="Delete"
                          className="rounded bg-light-surface-container p-1.5 text-light-on-surface-variant hover:bg-light-error-container hover:text-light-on-error-container disabled:opacity-50"
                        >
                          <Icon name="delete" className="text-body-md" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center gap-gutter-md p-gutter-xl text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-light-secondary-container text-light-on-secondary-container">
              <Icon name="work_off" className="text-headline-md" />
            </div>
            <div className="flex max-w-md flex-col gap-gutter-xs">
              <h3 className="font-headline text-headline-sm text-light-primary">
                No job postings found
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                No jobs match your current filters, or you have not published any openings yet.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-gutter-sm">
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
              <button
                type="button"
                onClick={() => setDialog({ mode: "create" })}
                className="inline-flex items-center gap-gutter-xs rounded bg-light-primary px-gutter-md py-2 font-label text-label-md text-light-on-primary hover:bg-light-primary-container"
              >
                <Icon name="add" className="text-body-lg" />
                <span>Add New Job</span>
              </button>
            </div>
          </div>
        )}

        <div className="flex flex-col justify-between gap-gutter-sm border-t border-light-outline-variant px-gutter-lg py-gutter-md sm:flex-row sm:items-center">
          <p className="font-body text-body-sm tabular-nums text-light-on-surface-variant">
            Showing {visible.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1}–
            {(currentPage - 1) * PAGE_SIZE + visible.length} of {filtered.length} jobs
          </p>
          <nav aria-label="Jobs pagination" className="flex items-center gap-gutter-xs">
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

      {dialog ? (
        <JobDialog
          state={dialog}
          onClose={() => setDialog(null)}
          onDone={(result) => {
            setFeedback(result);
            setDialog(null);
            router.refresh();
          }}
        />
      ) : null}
    </div>
  );
}
