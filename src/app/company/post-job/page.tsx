import type { Metadata } from "next";
import { CompanyShell } from "@/components/company-shell";
import { PostJobForm } from "./post-job-form";

export const metadata: Metadata = {
  title: "Post a New Job — BIIT Job Fair",
};

export default function CompanyPostJobPage() {
  return (
    <CompanyShell active="post-job" title="Post a New Job">
      <PostJobForm />
    </CompanyShell>
  );
}
