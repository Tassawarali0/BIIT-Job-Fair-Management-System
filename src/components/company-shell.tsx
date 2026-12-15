"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { Icon } from "@/components/icon";
import { RoleChatbot } from "@/components/role-chatbot";
import { RoleSessionPing } from "@/components/role-session-ping";

export type CompanySection =
  | "dashboard"
  | "profile"
  | "post-job"
  | "manage-jobs"
  | "applications"
  | "interviews"
  | "notifications"
  | "settings";

export const companyNav: {
  label: string;
  href: string;
  icon: string;
  section: CompanySection;
}[] = [
  { label: "Dashboard", href: "/company/dashboard", icon: "dashboard", section: "dashboard" },
  { label: "My Company Profile", href: "/company/profile", icon: "apartment", section: "profile" },
  { label: "Post a Job", href: "/company/post-job", icon: "add_box", section: "post-job" },
  { label: "Manage Jobs", href: "/company/manage-jobs", icon: "work", section: "manage-jobs" },
  { label: "Applications", href: "/company/applications", icon: "group", section: "applications" },
  { label: "Interviews", href: "/company/interviews", icon: "event", section: "interviews" },
  {
    label: "Notifications",
    href: "/company/notifications",
    icon: "notifications",
    section: "notifications",
  },
  { label: "Settings", href: "/company/settings", icon: "settings", section: "settings" },
];

export function CompanyShell({
  active,
  title = "Welcome Back, Company!",
  children,
}: {
  active: CompanySection;
  title?: string;
  children: ReactNode;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [companyName, setCompanyName] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetch("/api/company/profile", { credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data && data.ok && data.profile) {
          setCompanyName(data.profile.companyName || "");
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const companyInitials = companyName
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="flex min-h-screen bg-light-surface-container-low">
      <RoleSessionPing role="company" />
      <aside
        aria-label="Company navigation"
        className="hidden min-h-screen w-64 shrink-0 flex-col justify-between border-r border-light-outline-variant bg-light-surface lg:flex"
      >
        <div className="flex flex-col gap-gutter-lg p-gutter-md">
          <Link
            href="/"
            className="flex items-center gap-gutter-sm rounded px-gutter-sm py-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-secondary"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-light-primary text-light-on-primary">
              <Icon name="school" className="text-headline-sm" />
            </span>
            <span className="font-headline text-headline-sm tracking-tight text-light-primary">
              BIIT JOB FAIR
            </span>
          </Link>

          <nav className="flex flex-col gap-gutter-xs">
            {companyNav.map((item) => {
              const isActive = item.section === active;
              return (
                <Link
                  key={item.section}
                  href={item.href}
                  className={`flex items-center gap-gutter-sm rounded px-gutter-md py-2.5 font-label text-label-md ${
                    isActive
                      ? "bg-light-primary text-light-on-primary"
                      : "text-light-on-surface-variant transition-colors duration-150 ease-out hover:bg-light-surface-container-low hover:text-light-primary"
                  }`}
                >
                  {item.section === "applications" || item.section === "notifications" ? (
                    <span className="flex flex-1 items-center gap-gutter-sm">
                      <Icon name={item.icon} className="text-body-lg" />
                      <span>{item.label}</span>
                    </span>
                  ) : (
                    <>
                      <Icon name={item.icon} className="text-body-lg" />
                      <span>{item.label}</span>
                    </>
                  )}
                  {item.section === "applications" ? (
                    <span className="rounded-full bg-light-secondary-container px-2 py-0.5 font-label text-label-sm tabular-nums text-light-on-secondary-container">
                      24
                    </span>
                  ) : null}
                  {item.section === "notifications" ? (
                    <span
                      className="h-2 w-2 rounded-full bg-light-secondary"
                      aria-hidden="true"
                    />
                  ) : null}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-light-outline-variant p-gutter-md">
          <Link
            href="/"
            className="flex items-center gap-gutter-sm rounded px-gutter-md py-2.5 font-label text-label-md text-light-on-surface-variant transition-colors duration-150 ease-out hover:bg-light-error-container hover:text-light-on-error-container"
          >
            <Icon name="logout" className="text-body-lg" />
            <span>Logout</span>
          </Link>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-light-outline-variant bg-light-surface">
          <div className="flex h-16 items-center justify-between gap-gutter-md px-gutter-md sm:px-gutter-lg lg:px-gutter-xl">
            <div className="flex min-w-0 items-center gap-gutter-md">
              <button
                type="button"
                aria-label="Toggle navigation sidebar"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((open) => !open)}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded border border-light-outline-variant bg-light-surface-container-low text-light-primary transition-colors duration-150 ease-out hover:bg-light-surface-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-secondary lg:hidden"
              >
                <Icon name={menuOpen ? "close" : "menu"} className="text-headline-sm" />
              </button>

              <h1 className="truncate font-headline text-headline-sm text-light-primary sm:text-headline-md">
                {title}
              </h1>
            </div>

            <div className="flex shrink-0 items-center gap-gutter-sm sm:gap-gutter-md">
              <Link
                href="/company/notifications"
                aria-label="View notifications"
                className="relative inline-flex h-10 w-10 items-center justify-center rounded border border-light-outline-variant bg-light-surface-container-low text-light-primary transition-colors duration-150 ease-out hover:bg-light-surface-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-secondary"
              >
                <Icon name="notifications" className="text-headline-sm" />
                <span
                  className="absolute right-2 top-2 h-2 w-2 rounded-full bg-light-secondary"
                  aria-hidden="true"
                />
              </Link>

              <div className="relative">
                <button
                  type="button"
                  aria-expanded={profileOpen}
                  onClick={() => setProfileOpen((open) => !open)}
                  className="flex items-center gap-gutter-sm rounded border border-light-outline-variant bg-light-surface px-gutter-sm py-1.5 transition-colors duration-150 ease-out hover:bg-light-surface-container-low focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-secondary"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-light-primary font-headline text-label-md text-light-on-primary">
                    {companyInitials}
                  </span>
                  <span className="hidden flex-col items-start text-left sm:flex">
                    <span className="font-label text-label-md text-light-primary">
                      {companyName}
                    </span>
                    <span className="font-body text-label-sm text-light-on-surface-variant">
                      Employer Account
                    </span>
                  </span>
                  <Icon
                    name="expand_more"
                    className="text-body-lg text-light-on-surface-variant"
                  />
                </button>

                {profileOpen ? (
                  <div className="absolute right-0 z-40 mt-2 w-48 rounded-md border border-light-outline-variant bg-light-surface py-1 shadow-md">
                    <Link
                      href="/company/profile"
                      className="block px-gutter-md py-2 font-body text-body-sm text-light-on-surface hover:bg-light-surface-container-low"
                      onClick={() => setProfileOpen(false)}
                    >
                      My Profile
                    </Link>
                    <Link
                      href="/company/settings"
                      className="block px-gutter-md py-2 font-body text-body-sm text-light-on-surface hover:bg-light-surface-container-low"
                      onClick={() => setProfileOpen(false)}
                    >
                      Settings
                    </Link>
                    <div className="my-1 border-t border-light-outline-variant" />
                    <Link
                      href="/"
                      className="block px-gutter-md py-2 font-body text-body-sm text-light-error hover:bg-light-error-container"
                    >
                      Logout
                    </Link>
                  </div>
                ) : null}
              </div>
            </div>
          </div>

          {menuOpen ? (
            <div className="border-t border-light-outline-variant bg-light-surface px-gutter-md py-gutter-md lg:hidden">
              <nav
                aria-label="Mobile company navigation"
                className="grid grid-cols-1 gap-gutter-xs sm:grid-cols-2"
              >
                {companyNav.map((item) => {
                  const isActive = item.section === active;
                  return (
                    <Link
                      key={item.section}
                      href={item.href}
                      onClick={() => setMenuOpen(false)}
                      className={`flex items-center gap-gutter-sm rounded px-gutter-md py-2.5 font-label text-label-md ${
                        isActive
                          ? "bg-light-primary text-light-on-primary"
                          : "text-light-on-surface-variant hover:bg-light-surface-container-low"
                      }`}
                    >
                      <Icon name={item.icon} className="text-body-lg" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
                <Link
                  href="/"
                  onClick={() => setMenuOpen(false)}
                  className="mt-gutter-xs flex items-center gap-gutter-sm rounded border-t border-light-outline-variant px-gutter-md py-2.5 pt-gutter-sm font-label text-label-md text-light-error hover:bg-light-error-container sm:col-span-2"
                >
                  <Icon name="logout" className="text-body-lg" />
                  <span>Logout</span>
                </Link>
              </nav>
            </div>
          ) : null}
        </header>

        <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-gutter-xl p-gutter-md sm:p-gutter-lg lg:p-gutter-xl">
          {children}
        </main>
      </div>
      <RoleChatbot role="company" />
    </div>
  );
}
