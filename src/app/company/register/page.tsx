"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/icon";
import { fileToDataUrl, postJson } from "@/lib/client-api";

const inputClasses =
  "w-full px-gutter-md py-2.5 rounded bg-light-surface border border-light-outline-variant text-light-on-surface font-body text-body-md placeholder:text-light-on-surface-variant/60 focus:border-light-secondary focus:ring-1 focus:ring-light-secondary focus:outline-none transition-colors duration-150 ease-out";

const selectClasses =
  "w-full px-gutter-md py-2.5 rounded bg-light-surface border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-secondary focus:ring-1 focus:ring-light-secondary focus:outline-none transition-colors duration-150 ease-out";

function PasswordField({
  id,
  name,
  label,
  placeholder,
}: {
  id: string;
  name: string;
  label: string;
  placeholder: string;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="flex flex-col gap-gutter-xs">
      <label htmlFor={id} className="font-label text-label-md text-light-primary">
        {label}
      </label>
      <div className="relative flex items-center">
        <input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          autoComplete="new-password"
          placeholder={placeholder}
          required
          className={`${inputClasses} pr-10`}
        />
        <button
          type="button"
          onClick={() => setVisible((value) => !value)}
          aria-label={`Toggle ${label.toLowerCase()} visibility`}
          className="absolute right-2.5 rounded p-1 text-light-on-surface-variant hover:text-light-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-secondary"
        >
          <Icon
            name={visible ? "visibility_off" : "visibility"}
            className="text-body-lg"
          />
        </button>
      </div>
    </div>
  );
}

export default function CompanyRegisterPage() {
  const [logoUrl, setLogoUrl] = useState<string | null>(null);

  return (
    <div className="flex min-h-screen flex-col bg-light-surface">
      <header className="sticky top-0 z-30 border-b border-light-outline-variant bg-light-surface">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-gutter-md px-gutter-md sm:px-gutter-lg lg:px-gutter-xl">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-gutter-sm rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-secondary"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-light-primary text-light-on-primary">
              <Icon name="school" className="text-headline-sm" />
            </span>
            <span className="font-headline text-headline-sm tracking-tight text-light-primary">
              BIIT JOB FAIR
            </span>
          </Link>

          <Link
            href="/"
            className="inline-flex shrink-0 items-center gap-gutter-xs rounded border border-light-outline-variant bg-light-surface px-gutter-md py-2 font-label text-label-md text-light-primary transition-colors duration-150 ease-out hover:border-light-primary hover:bg-light-surface-container-low focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-secondary"
          >
            <Icon name="arrow_back" className="text-body-lg" />
            <span>Back to Home</span>
          </Link>
        </div>
      </header>

      <main className="flex-1 bg-light-surface-container-low py-gutter-xl sm:py-section">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-gutter-xl px-gutter-md sm:px-gutter-lg lg:grid-cols-12 lg:px-gutter-xl">
          <section
            aria-labelledby="company-registration-heading"
            className="flex flex-col gap-gutter-lg rounded-lg border border-light-outline-variant bg-light-surface p-gutter-lg sm:p-gutter-xl lg:col-span-7"
          >
            <div className="flex flex-col gap-gutter-xs">
              <h1
                id="company-registration-heading"
                className="text-balance font-display text-headline-lg-mobile text-light-primary md:text-headline-lg"
              >
                Register Your Company
              </h1>
              <p className="text-pretty font-body text-body-md text-light-on-surface-variant">
                Join BIIT Job Fair and connect with talented students.
              </p>
            </div>

            <form
              onSubmit={async (event) => {
                event.preventDefault();
                const form = event.currentTarget;
                const data = new FormData(form);
                const industries: Record<string, string> = {
                  software: "Information Technology & Software Services",
                  fintech: "FinTech & Banking",
                  healthtech: "Healthcare Technology",
                  ai: "Data & Artificial Intelligence",
                  telecom: "Telecommunications",
                  consulting: "Management & Consulting",
                };
                const logo = form.querySelector<HTMLInputElement>("#company-logo")?.files?.[0];
                const result = await postJson("/api/auth/register", {
                  role: "company",
                  companyName: String(data.get("company_name") ?? ""),
                  officialEmail: String(data.get("official_email") ?? ""),
                  contactNumber: String(data.get("contact_number") ?? ""),
                  industry: industries[String(data.get("industry") ?? "")] ?? String(data.get("industry") ?? ""),
                  website: String(data.get("company_website") ?? ""),
                  address: String(data.get("office_address") ?? ""),
                  password: String(data.get("password") ?? ""),
                  confirmPassword: String(data.get("confirm_password") ?? ""),
                  logoUrl: await fileToDataUrl(logo),
                });
                if (result.ok) {
                  window.location.replace("/company/dashboard");
                  return;
                }
                window.alert(result.message);
              }}
              className="flex flex-col gap-gutter-md"
            >
              <div className="flex flex-wrap items-center justify-between gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-low p-gutter-md">
                <div className="flex items-center gap-gutter-md">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded border border-light-outline-variant bg-light-secondary-container text-light-on-secondary-container">
                    {logoUrl ? (
                      <Image
                        src={logoUrl}
                        alt="Selected company logo preview"
                        width={56}
                        height={56}
                        unoptimized
                        className="h-full w-full bg-light-surface object-contain"
                      />
                    ) : (
                      <Icon name="apartment" className="text-headline-md" />
                    )}
                  </div>
                  <div className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md text-light-primary">
                      Company Logo Upload
                    </span>
                    <span className="font-body text-body-sm text-light-on-surface-variant">
                      PNG, JPG, or SVG, up to 2 MB
                    </span>
                  </div>
                </div>

                <label
                  htmlFor="company-logo"
                  className="inline-flex cursor-pointer items-center gap-gutter-xs rounded border border-light-outline-variant bg-light-surface px-gutter-md py-2 font-label text-label-md text-light-primary transition-colors duration-150 ease-out hover:border-light-primary hover:bg-light-surface-container"
                >
                  <Icon name="upload" className="text-body-lg" />
                  <span>Upload Logo</span>
                  <input
                    id="company-logo"
                    name="company_logo"
                    type="file"
                    accept="image/png, image/jpeg, image/svg+xml"
                    className="sr-only"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) setLogoUrl(URL.createObjectURL(file));
                    }}
                  />
                </label>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="company-name"
                  className="font-label text-label-md text-light-primary"
                >
                  Company Name
                </label>
                <input
                  id="company-name"
                  name="company_name"
                  type="text"
                  autoComplete="organization"
                  placeholder="Systems Limited"
                  required
                  className={inputClasses}
                />
              </div>

              <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
                <div className="flex flex-col gap-gutter-xs">
                  <label
                    htmlFor="official-email"
                    className="font-label text-label-md text-light-primary"
                  >
                    Official Email
                  </label>
                  <input
                    id="official-email"
                    name="official_email"
                    type="email"
                    autoComplete="email"
                    placeholder="talent@systemsltd.com"
                    required
                    className={inputClasses}
                  />
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <label
                    htmlFor="contact-number"
                    className="font-label text-label-md text-light-primary"
                  >
                    Contact Number
                  </label>
                  <input
                    id="contact-number"
                    name="contact_number"
                    type="tel"
                    autoComplete="tel"
                    placeholder="+92 51 111 797 836"
                    required
                    className={inputClasses}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
                <div className="flex flex-col gap-gutter-xs">
                  <label
                    htmlFor="industry"
                    className="font-label text-label-md text-light-primary"
                  >
                    Industry
                  </label>
                  <select
                    id="industry"
                    name="industry"
                    required
                    defaultValue=""
                    className={selectClasses}
                  >
                    <option value="" disabled>
                      Select industry
                    </option>
                    <option value="software">Software & IT Services</option>
                    <option value="fintech">FinTech & Banking</option>
                    <option value="healthtech">Healthcare Technology</option>
                    <option value="ai">Data Science & AI</option>
                    <option value="telecom">Telecommunications</option>
                    <option value="consulting">Management & Consulting</option>
                  </select>
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <label
                    htmlFor="company-website"
                    className="font-label text-label-md text-light-primary"
                  >
                    Company Website
                  </label>
                  <input
                    id="company-website"
                    name="company_website"
                    type="url"
                    autoComplete="url"
                    placeholder="https://www.systemsltd.com"
                    required
                    className={inputClasses}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="office-address"
                  className="font-label text-label-md text-light-primary"
                >
                  Office Address
                </label>
                <input
                  id="office-address"
                  name="office_address"
                  type="text"
                  autoComplete="street-address"
                  placeholder="Plot 12, Sector I-10/3, Islamabad"
                  required
                  className={inputClasses}
                />
              </div>

              <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
                <PasswordField
                  id="password"
                  name="password"
                  label="Password"
                  placeholder="Create a password"
                />
                <PasswordField
                  id="confirm-password"
                  name="confirm_password"
                  label="Confirm Password"
                  placeholder="Re-enter password"
                />
              </div>

              <div className="flex items-center gap-gutter-sm pt-gutter-xs">
                <input
                  id="terms"
                  name="terms"
                  type="checkbox"
                  required
                  className="h-4 w-4 shrink-0 rounded-sm border-light-outline-variant accent-light-primary focus:ring-light-secondary"
                />
                <label
                  htmlFor="terms"
                  className="font-body text-body-sm text-light-on-surface-variant"
                >
                  I agree to the{" "}
                  <span className="font-label text-light-secondary underline">
                    Terms and Conditions
                  </span>{" "}
                  and{" "}
                  <span className="font-label text-light-secondary underline">
                    Employer Guidelines
                  </span>{" "}
                  of BIIT Job Fair.
                </label>
              </div>

              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-gutter-sm rounded bg-light-primary px-gutter-lg py-3 font-label text-label-lg text-light-on-primary transition-colors duration-150 ease-out hover:bg-light-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-secondary"
              >
                Register Company
              </button>

              <div className="flex flex-col items-center justify-between gap-gutter-sm border-t border-light-outline-variant/60 pt-gutter-sm sm:flex-row">
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Already registered?{" "}
                  <Link
                    href="/company/login"
                    className="font-label text-label-md text-light-secondary transition-colors duration-150 ease-out hover:text-light-primary"
                  >
                    Login
                  </Link>
                </p>
                <Link
                  href="/"
                  className="font-label text-label-md text-light-primary transition-colors duration-150 ease-out hover:text-light-secondary"
                >
                  Back to Home
                </Link>
              </div>
            </form>
          </section>

          <aside
            aria-label="Employer portal benefits"
            className="flex flex-col gap-gutter-lg rounded-lg border border-light-outline-variant bg-light-surface p-gutter-lg sm:p-gutter-xl lg:sticky lg:top-24 lg:col-span-5"
          >
            <div className="flex flex-col items-start gap-gutter-sm">
              <span
                role="status"
                className="inline-flex items-center gap-gutter-sm rounded-full bg-light-secondary-container px-3 py-1 font-label text-label-sm text-light-on-secondary-container"
              >
                <span
                  className="h-2 w-2 rounded-full bg-light-secondary"
                  aria-hidden="true"
                />
                <span>Employer Recruitment Portal</span>
              </span>
              <h2 className="font-headline text-headline-md text-light-primary">
                Hire Top BIIT Graduates
              </h2>
            </div>

            <div className="overflow-hidden rounded-md border border-light-outline-variant bg-light-surface-container-low">
              <Image
                src="/hero-job-fair.jpg"
                alt="Corporate hiring team reviewing candidate portfolios at the BIIT Job Fair"
                width={1200}
                height={900}
                className="aspect-[4/3] w-full object-cover"
              />
            </div>

            <ul className="flex flex-col gap-gutter-md">
              {[
                "Post full-time graduate roles and summer internships to 2,480+ BIIT students.",
                "Review verified student resumes filtered by degree track and semester.",
                "Schedule on-campus booth interviews directly through the fair portal.",
              ].map((benefit) => (
                <li key={benefit} className="flex items-start gap-gutter-sm">
                  <Icon
                    name="check_circle"
                    className="shrink-0 text-headline-sm text-light-secondary"
                  />
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    {benefit}
                  </span>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </main>
    </div>
  );
}
