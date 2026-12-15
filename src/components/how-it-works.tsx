import { Icon } from "@/components/icon";

function useSteps() {
  return [
    {
      step: "Step 1",
      title: "Register",
      description:
        "Sign up with your BIIT university email, upload your CV, and add your degree program and technical skills.",
      icon: "person_add",
    },
    {
      step: "Step 2",
      title: "Explore Jobs",
      description:
        "Browse participating companies, filter openings by full-time or internship tracks, and review role requirements.",
      icon: "travel_explore",
    },
    {
      step: "Step 3",
      title: "Apply",
      description:
        "Submit your application in one click and receive interview slot updates directly from hiring teams.",
      icon: "send",
    },
  ];
}

export function HowItWorks() {
  const steps = useSteps();

  return (
    <section id="about" className="bg-light-surface py-section">
      <div
        id="how-it-works"
        className="mx-auto flex max-w-7el flex-col gap-gutter-xl px-gutter-md sm:px-gutter-lg lg:px-gutter-xl"
      >
        <div className="flex max-w-2xl flex-col gap-gutter-xs">
          <h2 className="font-headline text-headline-lg-mobile text-light-primary md:text-headline-lg">
            How It Works
          </h2>
          <p className="text-pretty font-body text-body-md text-light-on-surface-variant">
            From creating your student profile to attending on-campus interviews,
            the BIIT Job Fair portal keeps every step straightforward.
          </p>
        </div>

        <div className="grid grid-cols-1 items-stretch gap-gutter-lg md:grid-cols-3">
          {steps.map((step) => (
            <article
              key={step.title}
              className="flex h-full flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg shadow-sm"
            >
              <header className="flex items-center gap-gutter-md">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded bg-light-secondary-container text-light-on-secondary-container">
                  <Icon name={step.icon} className="text-headline-sm" />
                </div>
                <div>
                  <p className="font-label text-label-sm text-light-secondary">
                    {step.step}
                  </p>
                  <h3 className="font-headline text-headline-sm text-light-primary">
                    {step.title}
                  </h3>
                </div>
              </header>
              <p className="font-body text-body-md text-light-on-surface-variant">
                {step.description}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
