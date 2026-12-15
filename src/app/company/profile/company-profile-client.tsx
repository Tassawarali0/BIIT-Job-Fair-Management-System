"use client";

import { useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/icon";
import {
  COMPANY_INDUSTRIES,
  COMPANY_SIZES,
  type ActionResult,
  type CompanyProfileData,
} from "@/lib/profile-types";
import { saveCompanyProfileAction } from "./actions";

const inputClass =
  "w-full px-gutter-md py-2.5 rounded bg-light-surface border border-light-outline-variant text-light-on-surface font-body text-body-md placeholder:text-light-on-surface-variant/60 focus:border-light-secondary focus:ring-1 focus:ring-light-secondary focus:outline-none transition-colors duration-150 ease-out disabled:opacity-70";

function initials(value: string) {
  const words = value.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "CO";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

function websiteLabel(value: string) {
  try {
    return new URL(value).host.replace(/^www\./, "");
  } catch {
    return value;
  }
}

export function CompanyProfileClient({
  initialProfile,
  preview,
}: {
  initialProfile: CompanyProfileData;
  preview: boolean;
}) {
  const router = useRouter();
  const [profile, setProfile] = useState(initialProfile);
  const [editing, setEditing] = useState(false);
  const [feedback, setFeedback] = useState<ActionResult | null>(null);
  const [isPending, startTransition] = useTransition();

  function update<K extends keyof CompanyProfileData>(key: K, value: CompanyProfileData[K]) {
    setProfile((current) => ({ ...current, [key]: value }));
  }

  function startEditing() {
    setEditing(true);
    document.getElementById("company-name")?.focus();
  }

  function handleLogoChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setFeedback({ ok: false, message: "Company logo must be 2 MB or smaller." });
      event.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      update("logoUrl", String(reader.result));
      setFeedback(null);
    };
    reader.readAsDataURL(file);
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    startTransition(async () => {
      const result = await saveCompanyProfileAction(profile);
      setFeedback(result);
      if (result.ok) {
        setEditing(false);
        router.refresh();
      }
    });
  }

  const website = profile.website.trim();
  const hasWebsite = /^https?:\/\//.test(website);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-gutter-lg">
      <div className="flex flex-col justify-between gap-gutter-md sm:flex-row sm:items-end">
        <div className="flex flex-col gap-gutter-xs">
          <h2 className="font-display text-headline-lg-mobile text-light-primary md:text-headline-lg">
            Company Profile
          </h2>
          <p className="text-pretty font-body text-body-md text-light-on-surface-variant">
            View and update your public employer profile visible to BIIT students and
            placement coordinators.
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
        aria-label="Company profile summary"
        className="rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg sm:p-gutter-xl"
      >
        <div className="flex flex-col justify-between gap-gutter-lg sm:flex-row sm:items-center">
          <div className="flex min-w-0 flex-col gap-gutter-md sm:flex-row sm:items-center">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-md border border-light-outline-variant bg-light-primary font-display text-headline-md text-light-on-primary sm:h-20 sm:w-20">
              {profile.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={profile.logoUrl}
                  alt={`${profile.companyName} logo`}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span>{initials(profile.companyName)}</span>
              )}
            </div>
            <div className="flex min-w-0 flex-col gap-gutter-xs">
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <h3 className="font-headline text-headline-sm text-light-primary">
                  {profile.companyName}
                </h3>
                <span className="inline-flex items-center gap-1 rounded-full bg-light-secondary-container px-2.5 py-0.5 font-label text-label-sm text-light-on-secondary-container">
                  <Icon name="verified" className="text-body-sm" />
                  <span>Verified Partner</span>
                </span>
              </div>
              <p className="font-body text-body-md text-light-on-surface-variant">
                {profile.industry}
              </p>
              <div className="flex flex-wrap items-center gap-x-gutter-lg gap-y-gutter-xs pt-1">
                {hasWebsite ? (
                  <a
                    href={website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-label text-label-md text-light-secondary hover:underline"
                  >
                    <Icon name="language" className="text-body-md" />
                    <span>{websiteLabel(website)}</span>
                    <Icon name="open_in_new" className="text-body-sm" />
                  </a>
                ) : (
                  <span className="inline-flex items-center gap-1.5 font-label text-label-md text-light-on-surface-variant">
                    <Icon name="language" className="text-body-md" />
                    <span>No website added</span>
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5 font-body text-body-sm text-light-on-surface-variant">
                  <Icon name="location_on" className="text-body-md text-light-primary" />
                  <span>{profile.location || "Location not set"}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 font-body text-body-sm tabular-nums text-light-on-surface-variant">
                  <Icon name="groups" className="text-body-md text-light-primary" />
                  <span>{profile.companySize}</span>
                </span>
              </div>
            </div>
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
            Database not configured, so this page is showing the default profile preview.
            Set DATABASE_URL and DIRECT_URL in .env, then run{" "}
            <code className="font-mono text-mono-md">npx prisma migrate deploy</code> to load
            and save live company data.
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

      <form onSubmit={save} className="flex flex-col gap-gutter-lg">
        <section
          aria-labelledby="company-info-heading"
          className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg sm:p-gutter-xl"
        >
          <div className="flex items-center gap-gutter-sm border-b border-light-outline-variant/60 pb-gutter-sm">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-light-secondary-container text-light-on-secondary-container">
              <Icon name="business" className="text-body-lg" />
            </span>
            <h3
              id="company-info-heading"
              className="font-headline text-headline-sm text-light-primary"
            >
              Company Information
            </h3>
          </div>

          <div className="flex flex-col justify-between gap-gutter-md rounded border border-light-outline-variant bg-light-surface-container-low p-gutter-md sm:flex-row sm:items-center">
            <div className="flex items-center gap-gutter-md">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded border border-light-outline-variant bg-light-primary font-headline text-headline-sm text-light-on-primary">
                {profile.logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={profile.logoUrl}
                    alt="Uploaded company logo preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span>{initials(profile.companyName)}</span>
                )}
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="font-label text-label-md text-light-primary">
                  Company Logo
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  Square PNG or JPG, recommended 400x400px (max 2 MB).
                </span>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-gutter-sm">
              <input
                id="company-logo-input"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                disabled={!editing}
                onChange={handleLogoChange}
                className="sr-only"
              />
              <label
                htmlFor="company-logo-input"
                className={`inline-flex items-center gap-gutter-xs rounded border border-light-outline-variant bg-light-surface px-gutter-md py-2 font-label text-label-sm text-light-primary transition-colors duration-150 ease-out hover:border-light-primary hover:bg-light-surface-container ${
                  editing ? "cursor-pointer" : "pointer-events-none opacity-60"
                }`}
              >
                <Icon name="upload" className="text-body-md" />
                <span>Change Logo</span>
              </label>
              <button
                type="button"
                disabled={!editing || !profile.logoUrl}
                onClick={() => update("logoUrl", null)}
                className="inline-flex items-center gap-gutter-xs rounded px-gutter-sm py-2 font-label text-label-sm text-light-on-surface-variant transition-colors duration-150 ease-out hover:bg-light-error-container hover:text-light-error disabled:opacity-50"
              >
                Remove
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="company-name" className="font-label text-label-md text-light-primary">
                Company Name
              </label>
              <input
                id="company-name"
                type="text"
                value={profile.companyName}
                onChange={(event) => update("companyName", event.target.value)}
                disabled={!editing}
                required
                className={inputClass}
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="official-email" className="font-label text-label-md text-light-primary">
                Official Email
              </label>
              <input
                id="official-email"
                type="email"
                value={profile.officialEmail}
                onChange={(event) => update("officialEmail", event.target.value)}
                disabled={!editing}
                required
                className={inputClass}
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="contact-number" className="font-label text-label-md text-light-primary">
                Contact Number
              </label>
              <input
                id="contact-number"
                type="tel"
                value={profile.contactNumber}
                onChange={(event) => update("contactNumber", event.target.value)}
                disabled={!editing}
                required
                className={`${inputClass} tabular-nums`}
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="industry" className="font-label text-label-md text-light-primary">
                Industry
              </label>
              <select
                id="industry"
                value={profile.industry}
                onChange={(event) => update("industry", event.target.value)}
                disabled={!editing}
                className={inputClass}
              >
                {COMPANY_INDUSTRIES.map((industry) => (
                  <option key={industry} value={industry}>
                    {industry}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="company-website" className="font-label text-label-md text-light-primary">
                Company Website
              </label>
              <input
                id="company-website"
                type="url"
                value={profile.website}
                onChange={(event) => update("website", event.target.value)}
                disabled={!editing}
                placeholder="https://www.example.com"
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-2 gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="company-size" className="font-label text-label-md text-light-primary">
                  Company Size
                </label>
                <select
                  id="company-size"
                  value={profile.companySize}
                  onChange={(event) => update("companySize", event.target.value)}
                  disabled={!editing}
                  className={inputClass}
                >
                  {COMPANY_SIZES.map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="established-year" className="font-label text-label-md text-light-primary">
                  Established Year
                </label>
                <input
                  id="established-year"
                  type="number"
                  min={1900}
                  max={2026}
                  value={profile.establishedYear}
                  onChange={(event) =>
                    update("establishedYear", Number(event.target.value))
                  }
                  disabled={!editing}
                  className={`${inputClass} tabular-nums`}
                />
              </div>
            </div>

            <div className="flex flex-col gap-gutter-xs sm:col-span-2">
              <label htmlFor="company-address" className="font-label text-label-md text-light-primary">
                Company Address
              </label>
              <input
                id="company-address"
                type="text"
                value={profile.address}
                onChange={(event) => update("address", event.target.value)}
                disabled={!editing}
                required
                className={inputClass}
              />
            </div>

            <div className="flex flex-col gap-gutter-xs sm:col-span-2">
              <label htmlFor="company-description" className="font-label text-label-md text-light-primary">
                Company Description
              </label>
              <textarea
                id="company-description"
                rows={3}
                value={profile.description}
                onChange={(event) => update("description", event.target.value)}
                disabled={!editing}
                required
                className={inputClass}
              />
            </div>
          </div>
        </section>

        <section
          aria-labelledby="additional-info-heading"
          className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg sm:p-gutter-xl"
        >
          <div className="flex items-center gap-gutter-sm border-b border-light-outline-variant/60 pb-gutter-sm">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-light-secondary-container text-light-on-secondary-container">
              <Icon name="info" className="text-body-lg" />
            </span>
            <h3
              id="additional-info-heading"
              className="font-headline text-headline-sm text-light-primary"
            >
              Additional Information
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="company-location" className="font-label text-label-md text-light-primary">
                Company Location
              </label>
              <input
                id="company-location"
                type="text"
                value={profile.location}
                onChange={(event) => update("location", event.target.value)}
                disabled={!editing}
                className={inputClass}
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="social-linkedin" className="font-label text-label-md text-light-primary">
                Social Media Links - LinkedIn
              </label>
              <input
                id="social-linkedin"
                type="url"
                value={profile.linkedin}
                onChange={(event) => update("linkedin", event.target.value)}
                disabled={!editing}
                placeholder="https://www.linkedin.com/company/..."
                className={inputClass}
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="social-github" className="font-label text-label-md text-light-primary">
                GitHub / Engineering Blog
              </label>
              <input
                id="social-github"
                type="url"
                value={profile.github}
                onChange={(event) => update("github", event.target.value)}
                disabled={!editing}
                placeholder="https://github.com/..."
                className={inputClass}
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="social-twitter" className="font-label text-label-md text-light-primary">
                X / Twitter
              </label>
              <input
                id="social-twitter"
                type="url"
                value={profile.twitter}
                onChange={(event) => update("twitter", event.target.value)}
                disabled={!editing}
                placeholder="https://x.com/..."
                className={inputClass}
              />
            </div>

            <div className="flex flex-col gap-gutter-xs sm:col-span-2">
              <label htmlFor="about-company" className="font-label text-label-md text-light-primary">
                About Company
              </label>
              <textarea
                id="about-company"
                rows={4}
                value={profile.about}
                onChange={(event) => update("about", event.target.value)}
                disabled={!editing}
                className={inputClass}
              />
            </div>
          </div>
        </section>

        <div className="flex flex-col-reverse justify-end gap-gutter-sm sm:flex-row sm:items-center">
          <Link
            href="/company/dashboard"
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
