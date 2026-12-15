import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/icon";

export function HeroSection() {
  return (
    <section
      id="home"
      className="border-b border-light-outline-variant/60 bg-light-surface py-gutter-xl sm:py-section"
    >
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-gutter-xl px-gutter-md sm:px-gutter-lg lg:grid-cols-12 lg:px-gutter-xl">
        <div className="flex flex-col items-start gap-gutter-lg lg:col-span-6">
          <span
            role="status"
            className="inline-flex items-center gap-gutter-sm rounded-full bg-light-secondary-container px-3 py-1 font-label text-label-sm text-light-on-secondary-container"
          >
            <span
              className="h-2 w-2 rounded-full bg-light-secondary"
              aria-hidden="true"
            />
            <span>Spring 2026 Campus Recruitment</span>
          </span>

          <h1 className="text-balance font-display text-display-lg-mobile text-light-primary md:text-display-lg">
            Connect Your Talent With Opportunity
          </h1>

          <p className="max-w-prose text-pretty font-body text-body-lg text-light-on-surface-variant">
            BIIT Job Fair bridges university students and recent graduates with
            verified technology firms, software houses, and enterprise employers
            for internships and full-time careers.
          </p>

          <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs">
            <Link
              href="#jobs"
              className="inline-flex items-center justify-center gap-gutter-sm rounded bg-light-primary px-gutter-lg py-3 font-label text-label-lg text-light-on-primary transition-colors duration-150 ease-out hover:bg-light-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-secondary"
            >
              <Icon name="work" className="text-body-lg" />
              <span>Explore Jobs</span>
            </Link>

            <Link
              href="/company/register"
              className="inline-flex items-center justify-center gap-gutter-sm rounded border border-light-outline-variant bg-light-surface px-gutter-lg py-3 font-label text-label-lg text-light-primary transition-colors duration-150 ease-out hover:border-light-primary hover:bg-light-surface-container-low focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-secondary"
            >
              <span>Register as Company</span>
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="overflow-hidden rounded-lg border border-light-outline-variant bg-light-surface-container-low">
            <div className="relative aspect-[4/3] w-full">
              <Image
                src="/hero-job-fair.jpg"
                alt="Students and recruiters talking at a university career fair registration desk"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
