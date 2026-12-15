import { notFound } from "next/navigation";
import Link from "next/link";
import { CompanyShell, type CompanySection } from "@/components/company-shell";
import { Icon } from "@/components/icon";

const sections: Record<
  Exclude<CompanySection, "dashboard">,
  { title: string; description: string; icon: string }
> = {
  profile: {
    title: "My Company Profile",
    description: "Manage your company details, logo, and employer information.",
    icon: "apartment",
  },
  "post-job": {
    title: "Post a Job",
    description: "Create a new graduate role or internship for BIIT students.",
    icon: "add_box",
  },
  "manage-jobs": {
    title: "Manage Jobs",
    description: "Review, edit, and update your active and closed job postings.",
    icon: "work",
  },
  applications: {
    title: "Applications",
    description: "Review student applications and update their status.",
    icon: "group",
  },
  interviews: {
    title: "Interviews",
    description: "Schedule and track on-campus interview slots.",
    icon: "event",
  },
  notifications: {
    title: "Notifications",
    description: "Stay updated on applications, interviews, and fair announcements.",
    icon: "notifications",
  },
  settings: {
    title: "Settings",
    description: "Manage your account preferences and notification settings.",
    icon: "settings",
  },
};

export function generateStaticParams() {
  return Object.keys(sections).map((section) => ({ section }));
}

export default async function CompanySectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  const content = sections[section as keyof typeof sections];

  if (!content) notFound();

  return (
    <CompanyShell active={section as CompanySection} title={content.title}>
      <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg sm:p-gutter-xl">
        <span className="flex h-11 w-11 items-center justify-center rounded bg-light-secondary-container text-light-on-secondary-container">
          <Icon name={content.icon} className="text-headline-sm" />
        </span>
        <h2 className="font-headline text-headline-md text-light-primary">{content.title}</h2>
        <p className="max-w-prose font-body text-body-md text-light-on-surface-variant">
          {content.description}
        </p>
        <Link
          href="/company/dashboard"
          className="inline-flex w-fit items-center gap-gutter-xs rounded bg-light-primary px-gutter-md py-2 font-label text-label-md text-light-on-primary transition-colors duration-150 ease-out hover:bg-light-primary-container"
        >
          <Icon name="arrow_back" className="text-body-lg" />
          <span>Back to Dashboard</span>
        </Link>
      </section>
    </CompanyShell>
  );
}
