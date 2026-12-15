export const ACTIVE_JOB_STATUSES = ["active", "Active"] as const;

export function normalizeJobStatus(value: string): string {
  const status = value.trim().toLowerCase();
  if (status === "active") return "active";
  if (status === "draft") return "draft";
  if (status === "closed") return "closed";
  return "active";
}

export function toUiJobStatus(value: string): "Active" | "Draft" | "Closed" {
  const status = value.toLowerCase();
  if (status === "draft") return "Draft";
  if (status === "closed") return "Closed";
  return "Active";
}

export function normalizeApplicationStatus(value: string): string {
  const status = value.trim().toLowerCase();
  if (status === "shortlisted") return "Shortlisted";
  if (status === "rejected") return "Rejected";
  if (status === "accepted") return "Accepted";
  if (status === "interview scheduled") return "Interview Scheduled";
  return "Under Review";
}

export function toUiApplicationStatus(
  value: string,
): "Pending" | "Shortlisted" | "Rejected" | "Accepted" | "Interview Scheduled" {
  const status = value.toLowerCase();
  if (status === "shortlisted") return "Shortlisted";
  if (status === "rejected") return "Rejected";
  if (status === "accepted") return "Accepted";
  if (status === "interview scheduled") return "Interview Scheduled";
  return "Pending";
}

export function normalizeInterviewStatus(value: string): string {
  const status = value.trim().toLowerCase();
  if (status === "completed") return "Completed";
  if (status === "cancelled") return "Cancelled";
  return "Scheduled";
}

export function formatDate(value: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  }).format(value);
}

export function formatTime(value: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(value);
}

export function initials(value: string): string {
  const parts = value.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
