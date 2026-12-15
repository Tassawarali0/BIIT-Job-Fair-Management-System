"use client";

import Link from "next/link";
import { Icon } from "@/components/icon";
import { RoleLoginPing } from "@/components/role-login-ping";
import { postJson } from "@/lib/client-api";
import { useState } from "react";

const inputClasses =
  "w-full px-gutter-md py-2.5 rounded bg-light-surface border border-light-outline-variant text-light-on-surface font-body text-body-md placeholder:text-light-on-surface-variant/60 focus:border-light-secondary focus:ring-1 focus:ring-light-secondary focus:outline-none transition-colors duration-150 ease-out";

export default function CompanyLoginPage() {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-light-surface">
      <RoleLoginPing role="company" />
      <header className="sticky top-0 z-30 border-b border-light-outline-variant bg-light-surface">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-gutter-md px-gutter-md sm:px-gutter-lg lg:px-gutter-xl">
          <Link href="/" className="flex shrink-0 items-center gap-gutter-sm">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-light-primary text-light-on-primary">
              <Icon name="school" className="text-headline-sm" />
            </span>
            <span className="font-headline text-headline-sm tracking-tight text-light-primary">BIIT JOB FAIR</span>
          </Link>
          <Link
            href="/"
            className="inline-flex shrink-0 items-center gap-gutter-xs rounded border border-light-outline-variant bg-light-surface px-gutter-md py-2 font-label text-label-md text-light-primary transition-colors duration-150 ease-out hover:border-light-primary hover:bg-light-surface-container-low"
          >
            <Icon name="arrow_back" className="text-body-lg" />
            <span>Back to Home</span>
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center bg-light-surface-container-low px-gutter-md py-gutter-xl sm:px-gutter-lg">
        <section
          aria-labelledby="company-login-heading"
          className="w-full max-w-md rounded-lg border border-light-outline-variant bg-light-surface p-gutter-lg sm:p-gutter-xl"
        >
          <div className="mb-gutter-lg flex flex-col gap-gutter-xs">
            <h1
              id="company-login-heading"
              className="font-display text-headline-lg-mobile text-light-primary md:text-headline-lg"
            >
              Company Login
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Sign in to your BIIT Job Fair employer account.
            </p>
          </div>

          <form
            onSubmit={async (event) => {
              event.preventDefault();
              const password = showPassword ? "text" : "password";
              const data = new FormData(event.currentTarget);
              const result = await postJson("/api/auth/login", {
                role: "company",
                email: data.get("email"),
                password: data.get("password"),
              });
              if (result.ok) {
                window.location.replace("/company/dashboard");
                return;
              }
              window.alert(result.message);
            }}
            className="flex flex-col gap-gutter-md"
          >
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="email" className="font-label text-label-md text-light-primary">
                Official Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="talent@systemsltd.com"
                required
                className={inputClasses}
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="password" className="font-label text-label-md text-light-primary">
                Password
              </label>
              <div
                id="password-toggle"
                className="relative inset-0 after:absolute after:right-0 after:w-6 after:h-6 after:items-center after:justify-center after:after:content-['👁️'] after:text-primary after:hover:cursor-pointer after:pointer-events-none after:transition-colors"
                onClick={() => setShowPassword(!showPassword)}
                tabIndex={0}
                role="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  required
                  className={inputClasses}
                />
              </div>
            </div>

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center rounded bg-light-primary px-gutter-lg py-3 font-label text-label-lg text-light-on-primary transition-colors duration-150 ease-out hover:bg-light-primary-container"
            >
              Login
            </button>

            <div className="flex flex-col items-center justify-between gap-gutter-sm border-t border-light-outline-variant/60 pt-gutter-sm sm:flex-row">
              <p className="font-body text-body-sm text-light-on-surface-variant">
                New company?{" "}
                <Link
                  href="/company/register"
                  className="font-label text-label-md text-light-secondary hover:text-light-primary"
                >
                  Register
                </Link>
              </p>
              <Link
                href="/student/login"
                className="font-label text-label-md text-light-primary hover:text-light-secondary"
              >
                Student Login
              </Link>
            </div>
          </form>
        </section>
      </main>
    </div>
  );
}