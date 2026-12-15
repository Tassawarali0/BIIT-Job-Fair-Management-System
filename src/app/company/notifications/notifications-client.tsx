"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/icon";
import type { Notification } from "@/lib/company-store";
import type { ActionResult } from "../manage-jobs/actions";
import {
  deleteNotificationAction,
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "./actions";

function formatDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function NotificationsClient({ notifications }: { notifications: Notification[] }) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"All" | "Unread" | "Read">("All");
  const [feedback, setFeedback] = useState<ActionResult | null>(null);
  const [isPending, startTransition] = useTransition();

  const unreadCount = notifications.filter((item) => !item.read).length;

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return notifications.filter((notification) => {
      const matchesSearch =
        !query ||
        notification.title.toLowerCase().includes(query) ||
        notification.message.toLowerCase().includes(query);
      const matchesFilter =
        filter === "All" || (filter === "Unread" ? !notification.read : notification.read);
      return matchesSearch && matchesFilter;
    });
  }, [notifications, search, filter]);

  function run(action: () => Promise<ActionResult>) {
    startTransition(async () => {
      const result = await action();
      setFeedback(result);
      if (result.ok) router.refresh();
    });
  }

  const filters: ("All" | "Unread" | "Read")[] = ["All", "Unread", "Read"];

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-gutter-lg">
      <div className="flex flex-col justify-between gap-gutter-md sm:flex-row sm:items-center">
        <div className="flex flex-col gap-gutter-xs">
          <div className="flex items-center gap-gutter-sm">
            <h2 className="font-display text-headline-lg-mobile text-light-primary md:text-headline-lg">
              Notifications
            </h2>
            <span className="inline-flex items-center rounded-full bg-light-secondary-container px-3 py-1 font-label text-label-sm tabular-nums text-light-on-secondary-container">
              {unreadCount} unread
            </span>
          </div>
          <p className="text-pretty font-body text-body-md text-light-on-surface-variant">
            Stay updated about your company activities.
          </p>
        </div>
        <button
          type="button"
          onClick={() => run(markAllNotificationsReadAction)}
          disabled={isPending || unreadCount === 0}
          className="inline-flex shrink-0 items-center justify-center gap-gutter-xs self-start rounded border border-light-outline-variant bg-light-surface px-gutter-md py-2.5 font-label text-label-md text-light-primary hover:border-light-primary hover:bg-light-surface-container-low disabled:cursor-not-allowed disabled:opacity-50 sm:self-auto"
        >
          <Icon name="done_all" className="text-body-lg" />
          <span>Mark All as Read</span>
        </button>
      </div>

      {feedback ? (
        <div
          role="status"
          className={`flex items-start gap-gutter-sm rounded-md border p-gutter-md font-body text-body-sm ${
            feedback.ok
              ? "border-light-secondary/40 bg-light-secondary-container text-light-on-secondary-container"
              : "border-light-error/40 bg-light-error-container text-light-on-error-container"
          }`}
        >
          <Icon name={feedback.ok ? "check_circle" : "error"} className="shrink-0 text-body-lg" />
          <span>{feedback.message}</span>
        </div>
      ) : null}

      <div className="flex flex-col justify-between gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-md md:flex-row md:items-center">
        <div className="relative flex max-w-md flex-1 items-center">
          <Icon name="search" className="pointer-events-none absolute left-3 text-body-lg text-light-on-surface-variant" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search notifications"
            aria-label="Search notifications"
            className="w-full rounded border border-light-outline-variant bg-light-surface-container-low py-2 pl-10 pr-gutter-md font-body text-body-sm text-light-on-surface placeholder:text-light-on-surface-variant/70 focus:border-light-secondary focus:ring-1 focus:ring-light-secondary focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap items-center gap-gutter-sm" role="group" aria-label="Filter notifications">
          {filters.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setFilter(value)}
              className={`rounded-full px-3.5 py-1.5 font-label text-label-md transition-colors duration-150 ease-out ${
                filter === value
                  ? "bg-light-primary text-light-on-primary"
                  : "border border-light-outline-variant bg-light-surface text-light-on-surface-variant hover:border-light-primary"
              }`}
            >
              {value}
            </button>
          ))}
        </div>
      </div>

      {filtered.length > 0 ? (
        <section aria-label="Activity notifications" className="flex flex-col gap-gutter-sm">
          {filtered.map((notification) => (
            <article
              key={notification.id}
              className={`flex flex-col justify-between gap-gutter-md rounded-md border p-gutter-lg transition-colors duration-150 ease-out sm:flex-row sm:items-start ${
                notification.read
                  ? "border-light-outline-variant bg-light-surface"
                  : "border-light-secondary/50 bg-light-surface"
              }`}
            >
              <div className="flex min-w-0 items-start gap-gutter-md">
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded ${notification.read ? "bg-light-surface-container text-light-primary" : "bg-light-secondary-container text-light-on-secondary-container"}`}>
                  <Icon name={notification.icon} className="text-headline-sm" />
                </div>
                <div className="flex min-w-0 flex-col gap-gutter-xs">
                  <div className="flex items-center gap-gutter-sm">
                    <h3 className="font-headline text-label-lg text-light-primary">{notification.title}</h3>
                    {!notification.read ? (
                      <span className="h-2 w-2 shrink-0 rounded-full bg-light-secondary" aria-label="Unread" />
                    ) : null}
                  </div>
                  <p className="font-body text-body-sm text-light-on-surface-variant">{notification.message}</p>
                  <span className="font-body text-label-sm tabular-nums text-light-on-surface-variant">
                    {formatDateTime(notification.createdAt)}
                  </span>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-gutter-xs self-end sm:self-center">
                {!notification.read ? (
                  <button
                    type="button"
                    onClick={() => run(() => markNotificationReadAction(notification.id))}
                    disabled={isPending}
                    className="rounded bg-light-secondary-container px-3 py-1.5 font-label text-label-sm text-light-on-secondary-container hover:bg-light-primary hover:text-light-on-primary disabled:opacity-50"
                  >
                    Mark as Read
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => run(() => deleteNotificationAction(notification.id))}
                  disabled={isPending}
                  aria-label="Delete notification"
                  title="Delete"
                  className="rounded bg-light-surface-container p-1.5 text-light-on-surface-variant hover:bg-light-error-container hover:text-light-on-error-container disabled:opacity-50"
                >
                  <Icon name="delete" className="text-body-md" />
                </button>
              </div>
            </article>
          ))}
        </section>
      ) : (
        <section className="flex flex-col items-center justify-center gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-xl text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-light-secondary-container text-light-on-secondary-container">
            <Icon name="notifications_off" className="text-headline-md" />
          </div>
          <div className="flex max-w-md flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-sm text-light-primary">No notifications</h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              You are all caught up. New student applications, interview updates, and job approval
              alerts will appear here.
            </p>
          </div>
          <button
            type="button"
            onClick={() => { setSearch(""); setFilter("All"); }}
            className="rounded border border-light-outline-variant bg-light-surface px-gutter-md py-2 font-label text-label-md text-light-primary hover:bg-light-surface-container-low"
          >
            Show All Notifications
          </button>
        </section>
      )}
    </div>
  );
}
