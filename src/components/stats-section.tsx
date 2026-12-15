import { Icon } from "@/components/icon";
import type { Stat } from "@/data/landing";

function statSkeleton() {
  return (
    <div className="h-14 w-full rounded-md bg-light-surface-container-low/60 animate-pulse" />
  );
}

function statSkeletonIcon() {
  return (
    <div className="w-6 h-6 rounded bg-light-surface-container-low/60 animate-pulse" />
  );
}

export function StatsSection({ stats, isLoading }: { stats: Stat[]; isLoading?: boolean }) {
  if (isLoading) {
    return (
      <section
        aria-label="Portal statistics"
        className="border-b border-light-outline-variant/60 bg-light-surface-container-low py-gutter-xl"
      >
        <div className="mx-auto max-w-7xl px-gutter-md sm:px-gutter-lg lg:px-gutter-xl">
          <div className="grid grid-cols-2 gap-gutter-md lg:grid-cols-4 lg:gap-gutter-lg">
            {Array.from({ length: 4 }, statSkeleton).map((skeleton) => (
              <div
                key={Math.random()}
                className="flex flex-col gap-gutter-xs rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg"
              >
                <div className="flex items-center justify-between gap-gutter-sm">
                  {statSkeletonIcon()}
                  <span className="font-label text-label-md text-light-on-surface-variant">
                    {""}
                  </span>
                </div>
                <p className="font-display text-headline-lg-mobile tabular-nums text-light-primary md:text-headline-lg">
                  {""}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Portal statistics"
      className="border-b border-light-outline-variant/60 bg-light-surface-container-low py-gutter-xl"
    >
      <div className="mx-auto max-w-7xl px-gutter-md sm:px-gutter-lg lg:px-gutter-xl">
        <div className="grid grid-cols-2 gap-gutter-md lg:grid-cols-4 lg:gap-gutter-lg">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="flex flex-col gap-gutter-xs rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg"
            >
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-label text-label-md text-light-on-surface-variant">
                  {stat.label}
                </span>
                <Icon
                  name={stat.icon}
                  className="text-headline-sm text-light-secondary"
                />
              </div>
              <p className="font-display text-headline-lg-mobile tabular-nums text-light-primary md:text-headline-lg">
                {stat.value}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
