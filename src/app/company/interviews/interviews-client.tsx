"use client";

import { useMemo, useRef, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/icon";
import type { Interview, InterviewStatus, InterviewType } from "@/lib/company-store";
import type { ActionResult } from "../manage-jobs/actions";
import {
  cancelInterviewAction,
  createInterviewAction,
  rescheduleInterviewAction,
  updateInterviewAction,
} from "./actions";

const inputClass =
  "w-full px-gutter-md py-2.5 rounded bg-light-surface border border-light-outline-variant text-light-on-surface font-body text-body-md placeholder:text-light-on-surface-variant/60 focus:border-light-secondary focus:ring-1 focus:ring-light-secondary focus:outline-none transition-colors duration-150 ease-out";
const selectClass = inputClass;

function formatDate(iso: string) {
  const date = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });
}

function formatTime(value: string) {
  const [hours, minutes] = value.split(":").map(Number);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return value;
  const suffix = hours >= 12 ? "PM" : "AM";
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${String(hour12).padStart(2, "0")}:${String(minutes).padStart(2, "0")} ${suffix}`;
}

function statusPill(status: InterviewStatus) {
  if (status === "Scheduled") return "bg-light-secondary-container text-light-on-secondary-container";
  if (status === "Completed") return "bg-light-primary/10 text-light-primary";
  return "bg-light-error-container text-light-on-error-container";
}

type DialogState =
  | { mode: "view"; interview: Interview }
  | { mode: "edit"; interview: Interview }
  | { mode: "reschedule"; interview: Interview }
  | null;

type FormState = {
  studentName: string;
  jobTitle: string;
  type: InterviewType | "";
  date: string;
  time: string;
  location: string;
  notes: string;
};

const emptyForm: FormState = {
  studentName: "",
  jobTitle: "",
  type: "",
  date: "",
  time: "",
  location: "",
  notes: "",
};

function toForm(interview: Interview): FormState {
  return {
    studentName: interview.studentName,
    jobTitle: interview.jobTitle,
    type: interview.type,
    date: interview.date,
    time: interview.time,
    location: interview.location,
    notes: interview.notes,
  };
}

function InterviewDialog({
  state,
  students,
  jobs,
  onClose,
  onDone,
}: {
  state: Exclude<DialogState, null>;
  students: string[];
  jobs: string[];
  onClose: () => void;
  onDone: (result: ActionResult) => void;
}) {
  const interview = state.interview;
  const [form, setForm] = useState<FormState>(toForm(interview));
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    startTransition(async () => {
      let result: ActionResult;
      if (state.mode === "reschedule") {
        result = await rescheduleInterviewAction(interview.id, form.date, form.time);
      } else {
        result = await updateInterviewAction(interview.id, {
          studentName: form.studentName,
          jobTitle: form.jobTitle,
          type: (form.type || interview.type) as InterviewType,
          date: form.date,
          time: form.time,
          location: form.location,
          notes: form.notes,
        });
      }
      if (!result.ok) {
        setError(result.message);
        return;
      }
      onDone(result);
    });
  }

  const isView = state.mode === "view";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-light-scrim/40 p-gutter-md">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="interview-dialog-title"
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg border border-light-outline-variant bg-light-surface p-gutter-lg sm:p-gutter-xl"
      >
        <div className="flex items-center justify-between gap-gutter-md">
          <h2 id="interview-dialog-title" className="font-headline text-headline-sm text-light-primary">
            {isView ? "Interview Details" : state.mode === "reschedule" ? "Reschedule Interview" : "Edit Interview"}
          </h2>
          <button type="button" onClick={onClose} aria-label="Close dialog" className="rounded p-1 text-light-on-surface-variant hover:text-light-primary">
            <Icon name="close" className="text-body-lg" />
          </button>
        </div>

        {isView ? (
          <div className="mt-gutter-lg flex flex-col gap-gutter-md">
            <dl className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
              {[
                ["Student", interview.studentName],
                ["Job Title", interview.jobTitle],
                ["Date", formatDate(interview.date)],
                ["Time", formatTime(interview.time)],
                ["Type", interview.type],
                ["Location", interview.location],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="font-label text-label-sm text-light-on-surface-variant">{label}</dt>
                  <dd className="mt-0.5 break-words font-body text-body-sm text-light-primary">{value}</dd>
                </div>
              ))}
            </dl>
            <div>
              <p className="font-label text-label-sm text-light-on-surface-variant">Notes</p>
              <p className="mt-0.5 font-body text-body-sm text-light-on-surface-variant">
                {interview.notes || "No notes added."}
              </p>
            </div>
            <span className={`inline-flex w-fit items-center rounded-full px-3 py-1 font-label text-label-sm ${statusPill(interview.status)}`}>
              {interview.status}
            </span>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-gutter-lg flex flex-col gap-gutter-md">
            {state.mode === "edit" ? (
              <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="edit-student" className="font-label text-label-md text-light-primary">Student</label>
                  <select id="edit-student" value={form.studentName} onChange={(e) => set("studentName", e.target.value)} required className={selectClass}>
                    {students.map((name) => (<option key={name} value={name}>{name}</option>))}
                  </select>
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="edit-job" className="font-label text-label-md text-light-primary">Job Role</label>
                  <select id="edit-job" value={form.jobTitle} onChange={(e) => set("jobTitle", e.target.value)} required className={selectClass}>
                    {jobs.map((title) => (<option key={title} value={title}>{title}</option>))}
                  </select>
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="edit-type" className="font-label text-label-md text-light-primary">Type</label>
                  <select id="edit-type" value={form.type} onChange={(e) => set("type", e.target.value as InterviewType)} required className={selectClass}>
                    <option value="Online">Online</option>
                    <option value="In-person">In-person</option>
                  </select>
                </div>
                <div className="flex flex-col gap-gutter-xs sm:col-span-1">
                  <label htmlFor="edit-location" className="font-label text-label-md text-light-primary">Meeting Link / Location</label>
                  <input id="edit-location" value={form.location} onChange={(e) => set("location", e.target.value)} required className={inputClass} />
                </div>
              </div>
            ) : null}

            <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="dialog-date" className="font-label text-label-md text-light-primary">Date</label>
                <input id="dialog-date" type="date" value={form.date} onChange={(e) => set("date", e.target.value)} required className={inputClass} />
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="dialog-time" className="font-label text-label-md text-light-primary">Time</label>
                <input id="dialog-time" type="time" value={form.time} onChange={(e) => set("time", e.target.value)} required className={inputClass} />
              </div>
            </div>

            {state.mode === "edit" ? (
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="edit-notes" className="font-label text-label-md text-light-primary">Notes</label>
                <textarea id="edit-notes" rows={2} value={form.notes} onChange={(e) => set("notes", e.target.value)} className={inputClass} />
              </div>
            ) : null}

            {error ? <p role="alert" className="font-body text-body-sm text-light-error">{error}</p> : null}

            <div className="flex flex-col-reverse gap-gutter-sm border-t border-light-outline-variant pt-gutter-md sm:flex-row sm:justify-end">
              <button type="button" onClick={onClose} className="rounded px-gutter-lg py-2 font-label text-label-md text-light-on-surface-variant hover:bg-light-surface-container-low">Cancel</button>
              <button type="submit" disabled={isPending} className="rounded bg-light-primary px-gutter-lg py-2 font-label text-label-md text-light-on-primary hover:bg-light-primary-container disabled:opacity-60">
                {isPending ? "Saving..." : state.mode === "reschedule" ? "Reschedule" : "Save Changes"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export function InterviewsClient({
  interviews,
  students,
  jobs,
}: {
  interviews: Interview[];
  students: string[];
  jobs: string[];
}) {
  const router = useRouter();
  const formRef = useRef<HTMLDivElement>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | InterviewStatus>("All");
  const [dialog, setDialog] = useState<DialogState>(null);
  const [feedback, setFeedback] = useState<ActionResult | null>(null);
  const [createForm, setCreateForm] = useState<FormState>(emptyForm);
  const [createError, setCreateError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return interviews.filter((interview) => {
      const matchesSearch =
        !query ||
        interview.studentName.toLowerCase().includes(query) ||
        interview.jobTitle.toLowerCase().includes(query);
      const matchesStatus = statusFilter === "All" || interview.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [interviews, search, statusFilter]);

  function setCreate<K extends keyof FormState>(key: K, value: FormState[K]) {
    setCreateForm((current) => ({ ...current, [key]: value }));
  }

  function submitCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    startTransition(async () => {
      const result = await createInterviewAction({
        studentName: createForm.studentName,
        jobTitle: createForm.jobTitle,
        type: createForm.type as InterviewType,
        date: createForm.date,
        time: createForm.time,
        location: createForm.location,
        notes: createForm.notes,
      });
      if (!result.ok) {
        setCreateError(result.message);
        return;
      }
      setCreateError(null);
      setCreateForm(emptyForm);
      setFeedback(result);
      router.refresh();
    });
  }

  function cancel(interview: Interview) {
    if (!window.confirm(`Cancel the interview with ${interview.studentName}?`)) return;
    startTransition(async () => {
      const result = await cancelInterviewAction(interview.id);
      setFeedback(result);
      if (result.ok) router.refresh();
    });
  }

  const filters: ("All" | InterviewStatus)[] = ["All", "Scheduled", "Completed", "Cancelled"];

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-col justify-between gap-gutter-md sm:flex-row sm:items-center">
        <div className="flex flex-col gap-gutter-xs">
          <h2 className="text-balance font-display text-headline-lg-mobile text-light-primary md:text-headline-lg">
            Interview Management
          </h2>
          <p className="text-pretty font-body text-body-md text-light-on-surface-variant">
            Schedule and manage student interviews.
          </p>
        </div>
        <button
          type="button"
          onClick={() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
          className="inline-flex shrink-0 items-center justify-center gap-gutter-sm self-start rounded bg-light-primary px-gutter-lg py-2.5 font-label text-label-lg text-light-on-primary hover:bg-light-primary-container sm:self-auto"
        >
          <Icon name="event_available" className="text-body-lg" />
          <span>Schedule Interview</span>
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
          <Icon name="search" className="pointer-events-none absolute left-3 text-body-lg text-light-on-surface-variant" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search student or job title"
            aria-label="Search student or job title"
            className="w-full rounded border border-light-outline-variant bg-light-surface-container-low py-2 pl-10 pr-gutter-md font-body text-body-sm text-light-on-surface placeholder:text-light-on-surface-variant/70 focus:border-light-secondary focus:ring-1 focus:ring-light-secondary focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap items-center gap-gutter-sm" role="group" aria-label="Filter interviews by status">
          {filters.map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setStatusFilter(filter)}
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

      <section aria-labelledby="interviews-table-heading" className="overflow-hidden rounded-md border border-light-outline-variant bg-light-surface">
        <div className="flex items-center justify-between gap-gutter-md border-b border-light-outline-variant px-gutter-lg py-gutter-md">
          <h3 id="interviews-table-heading" className="font-headline text-headline-sm text-light-primary">
            Upcoming &amp; Past Interviews
          </h3>
          <span className="font-label text-label-md tabular-nums text-light-on-surface-variant">
            {filtered.length} {filtered.length === 1 ? "interview" : "interviews"}
          </span>
        </div>

        {filtered.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                  {["Student Name", "Job Title", "Interview Date", "Interview Time", "Interview Type", "Location / Meeting Link", "Status", "Actions"].map((heading) => (
                    <th key={heading} scope="col" className="whitespace-nowrap px-3 py-3 font-label text-label-sm text-light-on-surface-variant first:pl-4 last:pr-4">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant/60">
                {filtered.map((interview) => {
                  const locked = interview.status === "Completed" || interview.status === "Cancelled";
                  return (
                    <tr key={interview.id} className="hover:bg-light-surface-container-low/60">
                      <td className="whitespace-nowrap pl-4 pr-3 py-3 font-label text-label-md text-light-primary">{interview.studentName}</td>
                      <td className="px-3 py-3 font-body text-body-sm text-light-on-surface-variant">{interview.jobTitle}</td>
                      <td className="whitespace-nowrap px-3 py-3 font-body text-body-sm tabular-nums text-light-on-surface-variant">{formatDate(interview.date)}</td>
                      <td className="whitespace-nowrap px-3 py-3 font-mono text-label-sm tabular-nums text-light-primary">{formatTime(interview.time)}</td>
                      <td className="whitespace-nowrap px-3 py-3 font-body text-body-sm text-light-primary">{interview.type}</td>
                      <td className={`px-3 py-3 text-label-sm ${interview.type === "Online" ? "font-mono text-light-secondary" : "font-body text-light-on-surface-variant"}`}>
                        {interview.type === "Online" ? (
                          <a href={`https://${interview.location.replace(/^https?:\/\//, "")}`} target="_blank" rel="noreferrer" className="hover:underline">{interview.location}</a>
                        ) : (
                          interview.location
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-label text-label-sm ${statusPill(interview.status)}`}>{interview.status}</span>
                      </td>
                      <td className="pl-3 pr-4 py-3">
                        <div className="flex items-center gap-gutter-xs whitespace-nowrap">
                          <button type="button" onClick={() => setDialog({ mode: "view", interview })} className="rounded border border-light-outline-variant bg-light-surface px-2 py-1 font-label text-label-sm text-light-primary hover:border-light-primary">View Details</button>
                          <button type="button" onClick={() => setDialog({ mode: "edit", interview })} className="rounded border border-light-outline-variant bg-light-surface px-2 py-1 font-label text-label-sm text-light-on-surface-variant hover:border-light-primary hover:text-light-primary">Edit</button>
                          <button type="button" onClick={() => setDialog({ mode: "reschedule", interview })} disabled={interview.status === "Completed"} aria-label={`Reschedule ${interview.studentName}`} title="Reschedule" className="rounded bg-light-surface-container p-1.5 text-light-on-surface-variant hover:bg-light-secondary-container hover:text-light-on-secondary-container disabled:cursor-not-allowed disabled:opacity-50">
                            <Icon name="update" className="text-body-md" />
                          </button>
                          <button type="button" onClick={() => cancel(interview)} disabled={locked || isPending} aria-label={`Cancel ${interview.studentName}`} title="Cancel" className="rounded bg-light-surface-container p-1.5 text-light-on-surface-variant hover:bg-light-error-container hover:text-light-on-error-container disabled:cursor-not-allowed disabled:opacity-50">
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
              <Icon name="event_busy" className="text-headline-md" />
            </div>
            <h3 className="font-headline text-headline-sm text-light-primary">No interviews found</h3>
            <p className="font-body text-body-sm text-light-on-surface-variant">No interviews match your current search or status filter.</p>
            <button type="button" onClick={() => { setSearch(""); setStatusFilter("All"); }} className="rounded border border-light-outline-variant bg-light-surface px-gutter-md py-2 font-label text-label-md text-light-primary hover:bg-light-surface-container-low">Reset Filters</button>
          </div>
        )}
      </section>

      <div ref={formRef} className="scroll-mt-24">
        <section aria-labelledby="schedule-form-heading" className="flex flex-col gap-gutter-lg rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg sm:p-gutter-xl">
          <div className="flex flex-col gap-gutter-xs border-b border-light-outline-variant/60 pb-gutter-sm">
            <h3 id="schedule-form-heading" className="font-headline text-headline-md text-light-primary">Schedule Interview</h3>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Assign a shortlisted student, interview slot, and meeting link or campus booth location.
            </p>
          </div>

          <form onSubmit={submitCreate} className="flex flex-col gap-gutter-md">
            <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2 lg:grid-cols-3">
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="student-select" className="font-label text-label-md text-light-primary">Student Selection</label>
                <select id="student-select" value={createForm.studentName} onChange={(e) => setCreate("studentName", e.target.value)} required className={selectClass}>
                  <option value="" disabled>Select student</option>
                  {students.map((name) => (<option key={name} value={name}>{name}</option>))}
                </select>
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="job-select" className="font-label text-label-md text-light-primary">Job Selection</label>
                <select id="job-select" value={createForm.jobTitle} onChange={(e) => setCreate("jobTitle", e.target.value)} required className={selectClass}>
                  <option value="" disabled>Select job role</option>
                  {jobs.map((title) => (<option key={title} value={title}>{title}</option>))}
                </select>
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="interview-type" className="font-label text-label-md text-light-primary">Interview Type</label>
                <select id="interview-type" value={createForm.type} onChange={(e) => setCreate("type", e.target.value as InterviewType)} required className={selectClass}>
                  <option value="" disabled>Select type</option>
                  <option value="Online">Online</option>
                  <option value="In-person">In-person</option>
                </select>
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="interview-date" className="font-label text-label-md text-light-primary">Date</label>
                <input id="interview-date" type="date" value={createForm.date} onChange={(e) => setCreate("date", e.target.value)} required className={inputClass} />
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="interview-time" className="font-label text-label-md text-light-primary">Time</label>
                <input id="interview-time" type="time" value={createForm.time} onChange={(e) => setCreate("time", e.target.value)} required className={inputClass} />
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="meeting-location" className="font-label text-label-md text-light-primary">Meeting Link / Location</label>
                <input id="meeting-location" value={createForm.location} onChange={(e) => setCreate("location", e.target.value)} placeholder="https://meet.google.com/... or BIIT Booth #4" required className={inputClass} />
              </div>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="interview-notes" className="font-label text-label-md text-light-primary">Notes</label>
              <textarea id="interview-notes" rows={2} value={createForm.notes} onChange={(e) => setCreate("notes", e.target.value)} placeholder="Add interview panel names, technical assessment topics, or campus room instructions..." className={inputClass} />
            </div>

            {createError ? <p role="alert" className="font-body text-body-sm text-light-error">{createError}</p> : null}

            <div className="flex flex-wrap items-center justify-end gap-gutter-sm pt-gutter-sm">
              <button type="reset" onClick={() => { setCreateForm(emptyForm); setCreateError(null); }} className="inline-flex items-center justify-center rounded border border-light-outline-variant bg-light-surface px-gutter-lg py-2.5 font-label text-label-lg text-light-primary hover:border-light-primary hover:bg-light-surface-container-low">Clear Form</button>
              <button type="submit" disabled={isPending} className="inline-flex items-center justify-center gap-gutter-sm rounded bg-light-primary px-gutter-lg py-2.5 font-label text-label-lg text-light-on-primary hover:bg-light-primary-container disabled:opacity-60">
                <Icon name="event_available" className="text-body-lg" />
                <span>{isPending ? "Scheduling..." : "Schedule Interview"}</span>
              </button>
            </div>
          </form>
        </section>
      </div>

      {dialog ? (
        <InterviewDialog
          state={dialog}
          students={students}
          jobs={jobs}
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
