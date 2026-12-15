import Link from "next/link";
import { Icon } from "@/components/icon";

const navigationLinks = [
  { label: "Home", href: "/" },
  { label: "About", href: "/#about" },
  { label: "Companies", href: "/#companies" },
  { label: "Jobs", href: "/#jobs" },
];

const portalLinks = [
  { label: "Student Login", href: "/student/login" },
  { label: "Student Registration", href: "/student/register" },
  { label: "Register as Company", href: "/company/register" },
  { label: "Company Login", href: "/company/login" },
  { label: "Explore Jobs", href: "/#jobs" },
];

const mutedLink =
  "font-body text-body-sm text-light-on-primary-container transition-colors duration-150 ease-out hover:text-light-on-primary";

export function SiteFooter() {
  return (
    <footer
      id="contact"
      className="bg-light-primary py-gutter-xl text-light-on-primary sm:py-section"
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-gutter-xl px-gutter-md sm:px-gutter-lg lg:px-gutter-xl">
        <div className="grid grid-cols-1 gap-gutter-xl sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col gap-gutter-md">
            <div className="flex items-center gap-gutter-sm">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-light-on-primary text-light-primary">
                <Icon name="school" className="text-body-lg" />
              </span>
              <span className="font-headline text-headline-sm text-light-on-primary">
                BIIT JOB FAIR
              </span>
            </div>
            <p className="font-body text-body-sm text-light-on-primary-container">
              Official campus career portal of Barani Institute of Information
              Technology, connecting students with industry leaders.
            </p>
          </div>

          <div className="flex flex-col gap-gutter-sm">
            <h3 className="font-headline text-label-lg text-light-on-primary">
              Navigation
            </h3>
            <ul className="flex flex-col gap-gutter-xs">
              {navigationLinks.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} className={mutedLink}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col gap-gutter-sm">
            <h3 className="font-headline text-label-lg text-light-on-primary">
              Portals
            </h3>
            <ul className="flex flex-col gap-gutter-xs">
              {portalLinks.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} className={mutedLink}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col gap-gutter-sm">
            <h3 className="font-headline text-label-lg text-light-on-primary">
              Contact
            </h3>
            <ul className="flex flex-col gap-gutter-sm font-body text-body-sm text-light-on-primary-container">
              <li className="flex items-start gap-gutter-sm">
                <Icon name="location_on" className="shrink-0 text-body-lg" />
                <span>6th Road, Satellite Town, Rawalpindi</span>
              </li>
              <li className="flex items-center gap-gutter-sm">
                <Icon name="mail" className="shrink-0 text-body-lg" />
                <a href="mailto:careers@biitjobfair.edu.pk" className={mutedLink}>
                  careers@biitjobfair.edu.pk
                </a>
              </li>
              <li className="flex items-center gap-gutter-sm">
                <Icon name="call" className="shrink-0 text-body-lg" />
                <span className="tabular-nums">+92 (51) 485-0240</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-gutter-sm border-t border-light-on-primary-container/20 pt-gutter-lg sm:flex-row">
          <p className="font-body text-body-sm text-light-on-primary-container">
            © 2026 BIIT Job Fair. Career Placement Office.
          </p>
          <p className="font-body text-body-sm text-light-on-primary-container">
            Barani Institute of Information Technology
          </p>
        </div>
      </div>
    </footer>
  );
}
