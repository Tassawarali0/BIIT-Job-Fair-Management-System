import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { CompanyShell } from "@/components/company-shell";
import { listNotifications } from "@/lib/company-store";
import { NotificationsClient } from "./notifications-client";

export const metadata: Metadata = {
  title: "Notifications — BIIT Job Fair",
};

async function NotificationsData() {
  await connection();
  const notifications = await listNotifications();
  return <NotificationsClient notifications={notifications} />;
}

export default function NotificationsPage() {
  return (
    <CompanyShell active="notifications" title="Notifications">
      <Suspense fallback={<p className="font-body text-body-md text-light-on-surface-variant">Loading notifications…</p>}>
        <NotificationsData />
      </Suspense>
    </CompanyShell>
  );
}
