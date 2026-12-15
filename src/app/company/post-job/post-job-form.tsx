"use client";

import { useState, useTransition, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { Icon } from "@/components/icon";
import { saveJobPosting, type SaveJobResult } from "./actions";
import {
  emptyJobForm,
  validateJobForm,
  type JobFormErrors,
  type JobFormValues,
  type JobStatus,
} from "./job-types";

const controlBase =
  "w-full px-gutter-md py-2.5 rounded bg-light-surface border text-light-on-surface font-body text-body-md placeholder:text-light-on-surface-variant/60 focus:ring-1 focus:outline-none transition-colors duration-150 ease-out";

function controlClass(hasError: boolean) {
  return `${controlBase} ${
    hasError
      ? "border-light-error focus:border-light-error focus:ring-light-error"
      : "border-light-outline-variant focus:border-light-secondary focus:ring-light-secondary"
  }`;
}

const statusTone: Record<SaveJobResult["code"], string> = {
  saved: "border-light-secondary/40 bg-light-secondary-container text-light-on-secondary-container",
  validation: "border-light-error/40 bg-light-error-container text-light-on-error-container",
  "database-not-configured":
    "border-light-outline-variant bg-light-surface-container-low text-light-on-surface-variant",
};

function Field({
  label,
  htmlFor,
  error,
  className = "",
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`flex flex-col gap-gutter-xs ${className}`}>
      <label htmlFor={htmlFor} className="font-label text-label-md text-light-primary">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} className="font-body text-body-sm text-light-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function PostJobForm() {
  const [values, setValues] = useState<JobFormValues>(emptyJobForm);
  const [errors, setErrors] = useState<JobFormErrors>({});
  const [result, setResult] = useState<SaveJobResult | null>(null);
  const [isPending, startTransition] = useTransition();

  function update<K extends keyof JobFormValues>(key: K, value: JobFormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => (current[key] ? { ...current, [key]: undefined } : current));
  }

  function submit(status: JobStatus) {
    const nextErrors = validateJobForm(values, status);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      setResult({
        ok: false,
        code: "validation",
        message:
          status === "draft"
            ? "Add a job title to save this draft."
            : "Please complete the highlighted fields.",
      });
      return;
    }

    startTransition(async () => {
      const response = await saveJobPosting(values, status);
      setErrors(response.errors ?? {});
      setResult(response);
    });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submit("published");
  }

  const describedBy = (key: keyof JobFormValues) =>
    errors[key] ? `${String(key)}-error` : undefined;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-gutter-lg">
      <div className="flex flex-col gap-gutter-xs">
        <h2 className="text-balance font-display text-headline-lg-mobile text-light-primary md:text-headline-lg">
          Post a New Job
        </h2>
        <p className="text-pretty font-body text-body-md text-light-on-surface-variant">
          Create and publish a job opportunity for students.
        </p>
      </div>

      {result ? (
        <div
          role="status"
          aria-live="polite"
          className={`flex items-start gap-gutter-sm rounded-md border p-gutter-md font-body text-body-sm ${statusTone[result.code]}`}
        >
          <Icon name="info" className="shrink-0 text-body-lg" />
          <span>{result.message}</span>
        </div>
      ) : null}

      <form
        noValidate
        onSubmit={handleSubmit}
        className="flex flex-col gap-gutter-xl rounded-lg border border-light-outline-variant bg-light-surface p-gutter-lg sm:p-gutter-xl"
      >
        <section className="flex flex-col gap-gutter-md">
          <h3 className="border-b border-light-outline-variant/60 pb-gutter-xs font-headline text-headline-sm text-light-primary">
            Role Details
          </h3>

          <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
            <Field
              label="Job Title"
              htmlFor="title"
              error={errors.title}
              className="sm:col-span-2"
            >
              <input
                id="title"
                name="title"
                type="text"
                placeholder="Junior Software Engineer"
                required
                value={values.title}
                onChange={(event) => update("title", event.target.value)}
                aria-invalid={Boolean(errors.title)}
                aria-describedby={describedBy("title")}
                className={controlClass(Boolean(errors.title))}
              />
            </Field>

            <Field label="Job Category" htmlFor="category" error={errors.category}>
              <select
                id="category"
                name="category"
                required
                value={values.category}
                onChange={(event) => update("category", event.target.value)}
                aria-invalid={Boolean(errors.category)}
                aria-describedby={describedBy("category")}
                className={controlClass(Boolean(errors.category))}
              >
                <option value="" disabled>
                  Select job category
                </option>
                <option value="software">Software Engineering</option>
                <option value="frontend">Frontend &amp; UI/UX</option>
                <option value="qa">Quality Assurance</option>
                <option value="data">Data Science &amp; AI</option>
                <option value="cloud">Cloud &amp; DevOps</option>
                <option value="management">Business &amp; Management</option>
              </select>
            </Field>

            <Field label="Job Type" htmlFor="jobType" error={errors.jobType}>
              <select
                id="jobType"
                name="jobType"
                required
                value={values.jobType}
                onChange={(event) => update("jobType", event.target.value)}
                aria-invalid={Boolean(errors.jobType)}
                aria-describedby={describedBy("jobType")}
                className={controlClass(Boolean(errors.jobType))}
              >
                <option value="" disabled>
                  Select job type
                </option>
                <option value="Full-time">Full-time</option>
                <option value="Part-time">Part-time</option>
                <option value="Internship">Internship</option>
              </select>
            </Field>

            <Field label="Location" htmlFor="location" error={errors.location}>
              <input
                id="location"
                name="location"
                type="text"
                placeholder="Islamabad — On-site / Hybrid"
                required
                value={values.location}
                onChange={(event) => update("location", event.target.value)}
                aria-invalid={Boolean(errors.location)}
                aria-describedby={describedBy("location")}
                className={controlClass(Boolean(errors.location))}
              />
            </Field>

            <Field label="Number of Vacancies" htmlFor="vacancies" error={errors.vacancies}>
              <input
                id="vacancies"
                name="vacancies"
                type="number"
                min={1}
                placeholder="3"
                required
                value={values.vacancies}
                onChange={(event) => update("vacancies", event.target.value)}
                aria-invalid={Boolean(errors.vacancies)}
                aria-describedby={describedBy("vacancies")}
                className={`${controlClass(Boolean(errors.vacancies))} tabular-nums`}
              />
            </Field>

            <Field label="Salary Range (Optional)" htmlFor="salaryRange" error={errors.salaryRange}>
              <input
                id="salaryRange"
                name="salaryRange"
                type="text"
                placeholder="PKR 90,000 — 120,000 / month"
                value={values.salaryRange}
                onChange={(event) => update("salaryRange", event.target.value)}
                className={controlClass(Boolean(errors.salaryRange))}
              />
            </Field>

            <Field label="Application Deadline" htmlFor="deadline" error={errors.deadline}>
              <input
                id="deadline"
                name="deadline"
                type="date"
                required
                value={values.deadline}
                onChange={(event) => update("deadline", event.target.value)}
                aria-invalid={Boolean(errors.deadline)}
                aria-describedby={describedBy("deadline")}
                className={`${controlClass(Boolean(errors.deadline))} tabular-nums`}
              />
            </Field>
          </div>
        </section>

        <section className="flex flex-col gap-gutter-md">
          <h3 className="border-b border-light-outline-variant/60 pb-gutter-xs font-headline text-headline-sm text-light-primary">
            Candidate Eligibility
          </h3>

          <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
            <Field
              label="Minimum Qualification"
              htmlFor="minQualification"
              error={errors.minQualification}
            >
              <select
                id="minQualification"
                name="minQualification"
                required
                value={values.minQualification}
                onChange={(event) => update("minQualification", event.target.value)}
                aria-invalid={Boolean(errors.minQualification)}
                aria-describedby={describedBy("minQualification")}
                className={controlClass(Boolean(errors.minQualification))}
              >
                <option value="" disabled>
                  Select qualification
                </option>
                <option value="BSCS">BS Computer Science (BSCS)</option>
                <option value="BSSE">BS Software Engineering (BSSE)</option>
                <option value="BSAI">BS Artificial Intelligence (BSAI)</option>
                <option value="BSDS">BS Data Science (BSDS)</option>
                <option value="BBA">BBA / Management Sciences</option>
                <option value="any-it">Any Computing / IT Degree</option>
              </select>
            </Field>

            <Field label="Minimum Semester" htmlFor="minSemester" error={errors.minSemester}>
              <select
                id="minSemester"
                name="minSemester"
                required
                value={values.minSemester}
                onChange={(event) => update("minSemester", event.target.value)}
                aria-invalid={Boolean(errors.minSemester)}
                aria-describedby={describedBy("minSemester")}
                className={controlClass(Boolean(errors.minSemester))}
              >
                <option value="" disabled>
                  Select minimum semester
                </option>
                <option value="5">5th Semester</option>
                <option value="6">6th Semester</option>
                <option value="7">7th Semester</option>
                <option value="8">8th Semester (Final Year)</option>
                <option value="graduate">Recent Graduate</option>
              </select>
            </Field>

            <Field
              label="Required Skills"
              htmlFor="requiredSkills"
              error={errors.requiredSkills}
              className="sm:col-span-2"
            >
              <input
                id="requiredSkills"
                name="requiredSkills"
                type="text"
                placeholder="React, TypeScript, .NET Core, SQL, Git"
                required
                value={values.requiredSkills}
                onChange={(event) => update("requiredSkills", event.target.value)}
                aria-invalid={Boolean(errors.requiredSkills)}
                aria-describedby={describedBy("requiredSkills")}
                className={controlClass(Boolean(errors.requiredSkills))}
              />
            </Field>
          </div>
        </section>

        <section className="flex flex-col gap-gutter-md">
          <h3 className="border-b border-light-outline-variant/60 pb-gutter-xs font-headline text-headline-sm text-light-primary">
            Job Description &amp; Expectations
          </h3>

          <Field label="Job Description" htmlFor="description" error={errors.description}>
            <textarea
              id="description"
              name="description"
              rows={3}
              placeholder="Provide an overview of the role, engineering team, and growth opportunities for BIIT students..."
              required
              value={values.description}
              onChange={(event) => update("description", event.target.value)}
              aria-invalid={Boolean(errors.description)}
              aria-describedby={describedBy("description")}
              className={controlClass(Boolean(errors.description))}
            />
          </Field>

          <Field label="Responsibilities" htmlFor="responsibilities" error={errors.responsibilities}>
            <textarea
              id="responsibilities"
              name="responsibilities"
              rows={3}
              placeholder="List key day-to-day responsibilities and deliverables..."
              required
              value={values.responsibilities}
              onChange={(event) => update("responsibilities", event.target.value)}
              aria-invalid={Boolean(errors.responsibilities)}
              aria-describedby={describedBy("responsibilities")}
              className={controlClass(Boolean(errors.responsibilities))}
            />
          </Field>

          <Field label="Requirements" htmlFor="requirements" error={errors.requirements}>
            <textarea
              id="requirements"
              name="requirements"
              rows={3}
              placeholder="List technical knowledge, project experience, or soft skills required..."
              required
              value={values.requirements}
              onChange={(event) => update("requirements", event.target.value)}
              aria-invalid={Boolean(errors.requirements)}
              aria-describedby={describedBy("requirements")}
              className={controlClass(Boolean(errors.requirements))}
            />
          </Field>
        </section>

        <div className="flex flex-col-reverse gap-gutter-sm border-t border-light-outline-variant pt-gutter-md sm:flex-row sm:items-center sm:justify-end">
          <Link
            href="/company/dashboard"
            className="inline-flex items-center justify-center rounded bg-transparent px-gutter-lg py-2.5 font-label text-label-lg text-light-on-surface-variant transition-colors duration-150 ease-out hover:bg-light-surface-container-low hover:text-light-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-secondary"
          >
            Cancel
          </Link>

          <button
            type="button"
            onClick={() => submit("draft")}
            disabled={isPending}
            className="inline-flex items-center justify-center rounded border border-light-outline-variant bg-light-surface px-gutter-lg py-2.5 font-label text-label-lg text-light-primary transition-colors duration-150 ease-out hover:border-light-primary hover:bg-light-surface-container-low focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-secondary disabled:cursor-not-allowed disabled:opacity-60"
          >
            Save as Draft
          </button>

          <button
            type="submit"
            disabled={isPending}
            className="inline-flex items-center justify-center gap-gutter-sm rounded bg-light-primary px-gutter-lg py-2.5 font-label text-label-lg text-light-on-primary transition-colors duration-150 ease-out hover:bg-light-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-secondary disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Icon name={isPending ? "hourglass_top" : "publish"} className="text-body-lg" />
            <span>{isPending ? "Saving..." : "Submit Job"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
