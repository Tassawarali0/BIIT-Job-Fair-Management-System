import Link from "next/link";
import { Icon } from "@/components/icon";
import type { Company } from "@/data/landing";

const toneClasses: Record<Company["tone"], string> = {
  primary: "bg-light-primary text-light-on-primary",
  "primary-container":
    "bg-light-primary-container text-light-on-primary-container",
  "secondary-container":
    "bg-light-secondary-container text-light-on-secondary-container",
};

function companySkeleton() {
  return (
    <div className="h-12 w-full rounded-md bg-light-surface-container-low/60 animate-pulse" />
  );
}

export function FeaturedCompanies({ companies, isLoading }: { companies: Company[]; isLoading?: boolean }) {
  if (isLoading) {
    return (
      <section id="companies" className="bg-light-surface py-section">
        <div className="mx-auto flex max-w-7xl flex-col gap-gutter-xl px-gutter-md sm:px-gutter-lg lg:px-gutter-xl">
          <div className="flex flex-col justify-between gap-gutter-md sm:flex-row sm:items-end">
            <div>
              <h2 className="font-headline text-headline-lg-mobile text-light-primary md:text-headline-lg">
                Featured Companies
              </h2>
              <p className="max-w-prose font-body text-body-md text-light-on-surface-variant">
                Verified employers recruiting BIIT talent for software engineering,
                data, and product roles.
              </p>
            </div>
            <Link
              href="#jobs"
              className="inline-flex shrink-0 items-center gap-gutter-xs font-label text-label-lg text-light-secondary transition-colors duration-150 ease-out hover:text-light-primary"
            >
              <span>View All Openings</span>
              <Icon name="arrow_forward" className="text-body-lg" />
            </Link>
          </div>
          <div className="grid grid-cols-1 items-stretch gap-gutter-lg sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }, companySkeleton).map((skeleton) => (
              <div
                key={Math.random()}
                className="flex h-full flex-col justify-between gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg transition-colors duration-150 ease-out hover:border-light-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-secondary"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded font-headline text-headline-sm bg-light-surface-container-low/60 animate-pulse" />
                <div />
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section id="companies" className="bg-light-surface py-section">
      <div className="mx-auto flex max-w-7xl flex-col gap-gutter-xl px-gutter-md sm:px-gutter-lg lg:px-gutter-xl">
        <div className="flex flex-col justify-between gap-gutter-md sm:flex-row sm:items-end">
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-lg-mobile text-light-primary md:text-headline-lg">
              Featured Companies
            </h2>
            <p className="max-w-prose font-body text-body-md text-light-on-surface-variant">
              Verified employers recruiting BIIT talent for software engineering,
              data, and product roles.
            </p>
          </div>
          <Link
            href="#jobs"
            className="inline-flex shrink-0 items-center gap-gutter-xs font-label text-label-lg text-light-secondary transition-colors duration-150 ease-out hover:text-light-primary"
          >
            <span>View All Openings</span>
            <Icon name="arrow_forward" className="text-body-lg" />
          </Link>
        </div>

        <div className="grid grid-cols-1 items-stretch gap-gutter-lg sm:grid-cols-2 lg:grid-cols-3">
          {companies.map((company) => (
            <Link
              key={company.name}
              href="#jobs"
              className="flex h-full flex-col justify-between gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg transition-colors duration-150 ease-out hover:border-light-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-secondary"
            >
              <header className="flex items-center gap-gutter-md">
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded font-headline text-headline-sm ${toneClasses[company.tone]}`}
                >
                  {company.initials}
                </div>
                <div>
                  <h3 className="font-headline text-headline-sm text-light-primary">
                    {company.name}
                  </h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    {company.category}
                  </p>
                </div>
              </header>
              <div className="flex items-center justify-between gap-gutter-sm border-t border-light-outline-variant/60 pt-gutter-sm">
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  {company.location}
                </span>
                <span className="font-label text-label-md tabular-nums text-light-secondary">
                  {company.roles}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
