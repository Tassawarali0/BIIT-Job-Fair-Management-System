import { Suspense } from "react";
import { connection } from "next/server";
import { SiteHeader } from "@/components/site-header";
import { HeroSection } from "@/components/hero-section";
import { StatsSection } from "@/components/stats-section";
import { FeaturedCompanies } from "@/components/featured-companies";
import { JobsSection } from "@/components/jobs-section";
import { HowItWorks } from "@/components/how-it-works";
import { SiteFooter } from "@/components/site-footer";
import { getLandingData, type LandingData } from "@/lib/landing-data";

function LandingContent({ data }: { data: LandingData }) {
  return (
    <div className="flex min-h-screen flex-col bg-light-surface">
      <SiteHeader />
      <main className="flex-1">
        <HeroSection />
        <StatsSection stats={data.stats} />
        <FeaturedCompanies companies={data.companies} />
        <JobsSection jobs={data.jobs} />
        <HowItWorks />
      </main>
      <SiteFooter />
    </div>
  );
}

function LandingFallback() {
  return (
    <LandingContent
      data={{
        stats: [
          { label: "Students", value: "0", icon: "groups" },
          { label: "Companies", value: "0", icon: "apartment" },
          { label: "Active Jobs", value: "0", icon: "work_outline" },
          { label: "Successful Applications", value: "0", icon: "task_alt" },
        ],
        companies: [],
        jobs: [],
        source: "fallback",
      }}
    />
  );
}

async function LandingWithData() {
  await connection();
  const data = await getLandingData();
  return <LandingContent data={data} />;
}

export default function Home() {
  return (
    <Suspense fallback={<LandingFallback />}>
      <LandingWithData />
    </Suspense>
  );
}
