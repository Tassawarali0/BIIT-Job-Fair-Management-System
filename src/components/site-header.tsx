"use client";

import { useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/icon";

const navLinks = [
  { label: "Home", href: "/" },
  { label: "About", href: "#about" },
  { label: "Companies", href: "#companies" },
  { label: "Jobs", href: "#jobs" },
  { label: "Contact", href: "#contact" },
];

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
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

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-gutter-lg md:flex"
        >
          {navLinks.map((link) => (
            <Link
              key={link.label}
              href={link.href}
              className={`font-label text-label-lg transition-colors duration-150 ease-out ${
                link.label === "Home"
                  ? "text-light-primary hover:text-light-secondary"
                  : "text-light-on-surface-variant hover:text-light-primary"
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden shrink-0 items-center gap-gutter-sm md:flex">
          <Link
            href="/student/login"
            className="inline-flex items-center justify-center gap-gutter-sm rounded border border-light-outline-variant bg-light-surface px-gutter-md py-2 font-label text-label-md text-light-primary transition-colors duration-150 ease-out hover:border-light-primary hover:bg-light-surface-container-low focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-secondary"
          >
            Login
          </Link>
          <Link
            href="/student/register"
            className="inline-flex items-center justify-center gap-gutter-sm rounded bg-light-primary px-gutter-md py-2 font-label text-label-md text-light-on-primary transition-colors duration-150 ease-out hover:bg-light-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-secondary"
          >
            Register
          </Link>
        </div>

        <button
          type="button"
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          onClick={() => setMenuOpen((open) => !open)}
          className="inline-flex h-10 w-10 items-center justify-center rounded border border-light-outline-variant bg-light-surface-container-low text-light-primary transition-colors duration-150 ease-out hover:bg-light-surface-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-secondary md:hidden"
        >
          <Icon name={menuOpen ? "close" : "menu"} className="text-headline-sm" />
        </button>
      </div>

      {menuOpen ? (
        <div
          id="mobile-menu"
          className="border-t border-light-outline-variant bg-light-surface px-gutter-md py-gutter-md md:hidden"
        >
          <nav
            aria-label="Mobile navigation"
            className="flex flex-col gap-gutter-sm"
          >
            {navLinks.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className={`rounded px-gutter-sm py-2 font-label text-label-lg ${
                  link.label === "Home"
                    ? "bg-light-surface-container-low text-light-primary"
                    : "text-light-on-surface-variant hover:bg-light-surface-container-low"
                }`}
              >
                {link.label}
              </Link>
            ))}
            <div className="grid grid-cols-2 gap-gutter-sm border-t border-light-outline-variant pt-gutter-sm">
              <Link
                href="/student/login"
                onClick={() => setMenuOpen(false)}
                className="inline-flex items-center justify-center rounded border border-light-outline-variant bg-light-surface px-gutter-md py-2.5 font-label text-label-md text-light-primary"
              >
                Login
              </Link>
              <Link
                href="/student/register"
                onClick={() => setMenuOpen(false)}
                className="inline-flex items-center justify-center rounded bg-light-primary px-gutter-md py-2.5 font-label text-label-md text-light-on-primary"
              >
                Register
              </Link>
            </div>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
