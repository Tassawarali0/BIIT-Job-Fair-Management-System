"use client";

import { useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/icon";
import type { CompanySettings } from "@/lib/company-store";
import type { ActionResult } from "../manage-jobs/actions";
import {
  deleteCompanyAccountAction,
  logoutAllDevicesAction,
  saveSettingsAction,
  toggleTwoFactorAction,
} from "./actions";

const inputClass =
  "w-full px-gutter-md py-2.5 rounded bg-light-surface border border-light-outline-variant text-light-on-surface font-body text-body-md placeholder:text-light-on-surface-variant/60 focus:border-light-secondary focus:ring-1 focus:ring-light-secondary focus:outline-none transition-colors duration-150 ease-out";

const prefRows: { key: keyof CompanySettings["notifications"]; label: string; help: string }[] = [
  { key: "newApplications", label: "New Application Alerts", help: "Get notified when a BIIT student applies to one of your open positions." },
  { key: "interviewUpdates", label: "Interview Updates", help: "Receive reminders and candidate confirmations for scheduled interviews." },
  { key: "jobStatus", label: "Job Status Updates", help: "Alerts when job postings are approved, expiring soon, or closed." },
  { key: "email", label: "Email Notifications", help: "Send daily digest summaries to your official company email address." },
];

export function SettingsClient({ settings }: { settings: Omit<CompanySettings, "passwordHash"> }) {
  const router = useRouter();
  const [account, setAccount] = useState({
    companyName: settings.companyName,
    officialEmail: settings.officialEmail,
    contactNumber: settings.contactNumber,
    website: settings.website,
  });
  const [prefs, setPrefs] = useState(settings.notifications);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [twoFactor, setTwoFactor] = useState(settings.twoFactor);
  const [feedback, setFeedback] = useState<ActionResult | null>(null);
  const [isPending, startTransition] = useTransition();

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    startTransition(async () => {
      const result = await saveSettingsAction({
        ...account,
        notifications: prefs,
        newPassword,
        confirmPassword,
      });
      setFeedback(result);
      if (result.ok) {
        setNewPassword("");
        setConfirmPassword("");
        router.refresh();
      }
    });
  }

  function toggleTwoFactor() {
    const next = !twoFactor;
    setTwoFactor(next);
    startTransition(async () => {
      const result = await toggleTwoFactorAction(next);
      if (!result.ok) setTwoFactor(!next);
      setFeedback(result);
      if (result.ok) router.refresh();
    });
  }

  function deleteAccount() {
    if (!window.confirm("Permanently delete this company account and all associated data? This cannot be undone.")) return;
    startTransition(async () => {
      await deleteCompanyAccountAction();
    });
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-gutter-lg">
      <div className="flex flex-col gap-gutter-xs">
        <h2 className="font-display text-headline-lg-mobile text-light-primary md:text-headline-lg">
          Company Settings
        </h2>
        <p className="text-pretty font-body text-body-md text-light-on-surface-variant">
          Manage your account credentials, notification preferences, and security controls.
        </p>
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

      <form onSubmit={save} className="flex flex-col gap-gutter-lg">
        <section aria-labelledby="account-settings-heading" className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg sm:p-gutter-xl">
          <div className="flex items-center gap-gutter-sm border-b border-light-outline-variant/60 pb-gutter-sm">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-light-secondary-container text-light-on-secondary-container">
              <Icon name="manage_accounts" className="text-body-lg" />
            </span>
            <h3 id="account-settings-heading" className="font-headline text-headline-sm text-light-primary">Account Settings</h3>
          </div>

          <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="company-name" className="font-label text-label-md text-light-primary">Company Name</label>
              <input id="company-name" value={account.companyName} onChange={(e) => setAccount({ ...account, companyName: e.target.value })} required className={inputClass} />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="official-email" className="font-label text-label-md text-light-primary">Official Email</label>
              <input id="official-email" type="email" value={account.officialEmail} onChange={(e) => setAccount({ ...account, officialEmail: e.target.value })} required className={inputClass} />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="contact-number" className="font-label text-label-md text-light-primary">Contact Number</label>
              <input id="contact-number" type="tel" value={account.contactNumber} onChange={(e) => setAccount({ ...account, contactNumber: e.target.value })} required className={inputClass} />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="website" className="font-label text-label-md text-light-primary">Website</label>
              <input id="website" type="url" value={account.website} onChange={(e) => setAccount({ ...account, website: e.target.value })} className={inputClass} />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="new-password" className="font-label text-label-md text-light-primary">Change Password</label>
              <div className="relative flex items-center">
                <input id="new-password" type={showNew ? "text" : "password"} autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Enter new password" className={`${inputClass} pr-10`} />
                <button type="button" onClick={() => setShowNew((value) => !value)} aria-label="Toggle new password visibility" className="absolute right-2.5 rounded p-1 text-light-on-surface-variant hover:text-light-primary">
                  <Icon name={showNew ? "visibility_off" : "visibility"} className="text-body-lg" />
                </button>
              </div>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="confirm-password" className="font-label text-label-md text-light-primary">Confirm New Password</label>
              <div className="relative flex items-center">
                <input id="confirm-password" type={showConfirm ? "text" : "password"} autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Confirm new password" className={`${inputClass} pr-10`} />
                <button type="button" onClick={() => setShowConfirm((value) => !value)} aria-label="Toggle confirm password visibility" className="absolute right-2.5 rounded p-1 text-light-on-surface-variant hover:text-light-primary">
                  <Icon name={showConfirm ? "visibility_off" : "visibility"} className="text-body-lg" />
                </button>
              </div>
            </div>
          </div>
        </section>

        <section aria-labelledby="notif-prefs-heading" className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg sm:p-gutter-xl">
          <div className="flex items-center gap-gutter-sm border-b border-light-outline-variant/60 pb-gutter-sm">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-light-secondary-container text-light-on-secondary-container">
              <Icon name="notifications_active" className="text-body-lg" />
            </span>
            <h3 id="notif-prefs-heading" className="font-headline text-headline-sm text-light-primary">Notification Preferences</h3>
          </div>

          <div className="divide-y divide-light-outline-variant/60">
            {prefRows.map((row) => (
              <div key={row.key} className="flex items-center justify-between gap-gutter-md py-3">
                <div>
                  <p className="font-label text-label-md text-light-primary">{row.label}</p>
                  <p className="font-body text-body-sm text-light-on-surface-variant">{row.help}</p>
                </div>
                <input
                  type="checkbox"
                  checked={prefs[row.key]}
                  onChange={(e) => setPrefs({ ...prefs, [row.key]: e.target.checked })}
                  aria-label={row.label}
                  className="h-5 w-5 shrink-0 rounded-sm border-light-outline-variant text-light-primary accent-light-primary focus:ring-light-secondary"
                />
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="security-heading" className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg sm:p-gutter-xl">
          <div className="flex items-center gap-gutter-sm border-b border-light-outline-variant/60 pb-gutter-sm">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-light-secondary-container text-light-on-secondary-container">
              <Icon name="shield" className="text-body-lg" />
            </span>
            <h3 id="security-heading" className="font-headline text-headline-sm text-light-primary">Security</h3>
          </div>

          <div className="flex items-center justify-between gap-gutter-md border-b border-light-outline-variant/60 pb-gutter-md">
            <div>
              <p className="font-label text-label-md text-light-primary">Two-Factor Authentication</p>
              <p className="font-body text-body-sm text-light-on-surface-variant">Require a verification code alongside your password when signing in.</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={twoFactor}
              aria-label="Toggle Two-Factor Authentication"
              onClick={toggleTwoFactor}
              disabled={isPending}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full p-0.5 transition-colors duration-150 ease-out disabled:opacity-60 ${twoFactor ? "bg-light-primary" : "bg-light-surface-container-highest"}`}
            >
              <span className={`inline-block h-5 w-5 rounded-full bg-light-on-primary transition-transform duration-150 ease-out ${twoFactor ? "translate-x-5" : "translate-x-0"}`} />
            </button>
          </div>

          <div className="flex flex-col gap-gutter-sm">
            <div className="flex flex-col justify-between gap-gutter-sm sm:flex-row sm:items-center">
              <h4 className="font-label text-label-md text-light-primary">Active Sessions</h4>
              <button
                type="button"
                onClick={() => startTransition(async () => { await logoutAllDevicesAction(); })}
                disabled={isPending}
                className="inline-flex items-center gap-gutter-xs self-start rounded border border-light-outline-variant bg-light-surface px-gutter-md py-1.5 font-label text-label-sm text-light-primary hover:border-light-primary hover:bg-light-surface-container-low disabled:opacity-60 sm:self-auto"
              >
                <Icon name="devices" className="text-body-md" />
                <span>Logout from All Devices</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-gutter-sm sm:grid-cols-2">
              <div className="flex items-center justify-between gap-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-low p-gutter-md">
                <div className="flex items-center gap-gutter-sm">
                  <Icon name="laptop_mac" className="text-headline-sm text-light-secondary" />
                  <div>
                    <p className="font-label text-label-sm text-light-primary">Chrome on Windows</p>
                    <p className="font-body text-label-sm text-light-on-surface-variant">Islamabad — Active now</p>
                  </div>
                </div>
                <span className="rounded-full bg-light-secondary-container px-2 py-0.5 font-label text-label-sm text-light-on-secondary-container">Current</span>
              </div>
              <div className="flex items-center gap-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-low p-gutter-md">
                <Icon name="smartphone" className="text-headline-sm text-light-on-surface-variant" />
                <div>
                  <p className="font-label text-label-sm text-light-primary">Safari on iPhone</p>
                  <p className="font-body text-label-sm text-light-on-surface-variant">Rawalpindi — 2 days ago</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="flex flex-col-reverse justify-end gap-gutter-sm sm:flex-row sm:items-center">
          <Link href="/company/dashboard" className="inline-flex items-center justify-center rounded border border-light-outline-variant bg-light-surface px-gutter-lg py-2.5 font-label text-label-lg text-light-primary hover:border-light-primary hover:bg-light-surface-container-low">
            Cancel
          </Link>
          <button type="submit" disabled={isPending} className="inline-flex items-center justify-center gap-gutter-sm rounded bg-light-primary px-gutter-lg py-2.5 font-label text-label-lg text-light-on-primary hover:bg-light-primary-container disabled:opacity-60">
            <Icon name="save" className="text-body-lg" />
            <span>{isPending ? "Saving..." : "Save Changes"}</span>
          </button>
        </div>

        <section aria-labelledby="danger-zone-heading" className="flex flex-col justify-between gap-gutter-md rounded-md border border-light-error/40 bg-light-surface p-gutter-lg sm:flex-row sm:items-center">
          <div className="flex flex-col gap-gutter-xs">
            <h3 id="danger-zone-heading" className="font-headline text-label-lg text-light-error">Delete Company Account</h3>
            <p className="font-body text-body-sm text-light-on-surface-variant">Permanently remove your company profile, active job postings, and application history.</p>
          </div>
          <button
            type="button"
            onClick={deleteAccount}
            disabled={isPending}
            className="inline-flex shrink-0 items-center justify-center gap-gutter-xs self-start rounded border border-light-error bg-light-surface px-gutter-md py-2.5 font-label text-label-md text-light-error hover:bg-light-error-container disabled:opacity-60 sm:self-auto"
          >
            <Icon name="delete_forever" className="text-body-lg" />
            <span>Delete Account</span>
          </button>
        </section>
      </form>
    </div>
  );
}
