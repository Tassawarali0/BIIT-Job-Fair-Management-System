import type { Prisma } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import { getPrisma } from "@/lib/database";
import { hashPassword, verifyPassword } from "@/lib/password";
import { createNotification, notifyStudent } from "@/lib/notifications";
import {
  initials,
  normalizeApplicationStatus,
  normalizeInterviewStatus,
  normalizeJobStatus,
  toUiApplicationStatus,
  toUiJobStatus,
} from "@/lib/workflow";

export type JobStatus = "Active" | "Draft" | "Closed";
export type ApplicationStatus =
  | "Pending"
  | "Shortlisted"
  | "Rejected"
  | "Accepted"
  | "Interview Scheduled";

export type Job = {
  id: string;
  title: string;
  jobType: string;
  vacancies: number;
  applications: number;
  postedDate: string;
  deadline: string;
  status: JobStatus;
};

export type Application = {
  id: string;
  name: string;
  initials: string;
  email: string;
  phone: string;
  jobTitle: string;
  university: string;
  program: string;
  gpa: string;
  appliedDate: string;
  status: ApplicationStatus;
  skills: string[];
  registrationNo: string;
  cgpa: number | null;
  cvFile: string;
  cvDataUrl: string | null;
  photoUrl: string | null;
  cvTagline: string;
  cvEducation: string;
  cvProject: string;
  cvExperience: string;
};

export type JobInput = {
  title: string;
  jobType: string;
  vacancies: number;
  deadline: string;
  status: JobStatus;
};

export type InterviewStatus = "Scheduled" | "Completed" | "Cancelled";
export type InterviewType = "Online" | "In-person";

export type Interview = {
  id: string;
  studentName: string;
  jobTitle: string;
  date: string;
  time: string;
  type: InterviewType;
  location: string;
  notes: string;
  status: InterviewStatus;
};

export type InterviewInput = Omit<Interview, "id" | "status">;

export type Notification = {
  id: string;
  title: string;
  message: string;
  icon: string;
  createdAt: string;
  read: boolean;
};

export type NotificationPrefs = {
  newApplications: boolean;
  interviewUpdates: boolean;
  jobStatus: boolean;
  email: boolean;
};

export type CompanySettings = {
  companyName: string;
  officialEmail: string;
  contactNumber: string;
  website: string;
  twoFactor: boolean;
  passwordHash: string | null;
  notifications: NotificationPrefs;
};

const defaultPrefs: NotificationPrefs = {
  newApplications: true,
  interviewUpdates: true,
  jobStatus: true,
  email: true,
};

async function currentCompanyId(): Promise<string | null> {
  const user = await requireRole("company");
  if (!user) return null;
  const profile = await getPrisma().companyProfile.findUnique({
    where: { userId: user.id },
    select: { id: true },
  });
  return profile?.id ?? null;
}

function requireCompanyId(id: string | null): string {
  if (!id) throw new Error("Company profile not found. Please sign in again.");
  return id;
}

function dateOnly(value: Date | null): string {
  return value ? value.toISOString().slice(0, 10) : "";
}

function timeOnly(value: Date): string {
  return value.toISOString().slice(11, 16);
}

function toJob(record: {
  id: string;
  title: string;
  type: string;
  vacancies: number;
  postedAt: Date;
  deadline: Date | null;
  status: string;
  _count: { applications: number };
}): Job {
  return {
    id: record.id,
    title: record.title,
    jobType: record.type,
    vacancies: record.vacancies,
    applications: record._count.applications,
    postedDate: dateOnly(record.postedAt),
    deadline: dateOnly(record.deadline),
    status: toUiJobStatus(record.status),
  };
}

function toApplication(record: {
  id: string;
  status: string;
  appliedAt: Date;
  student: {
    fullName: string;
    email: string;
    phone: string;
    university: string;
    degreeProgram: string;
    currentSemester: string;
    skills: string;
    cvName: string | null;
    cvDataUrl: string | null;
    photoUrl: string | null;
    registrationNo: string | null;
    cgpa: number | null;
    careerObjective: string | null;
  };
  job: { title: string };
}): Application {
  return {
    id: record.id,
    name: record.student.fullName,
    initials: initials(record.student.fullName),
    email: record.student.email,
    phone: record.student.phone,
    jobTitle: record.job.title,
    university: record.student.university,
    program: `${record.student.degreeProgram} (${record.student.currentSemester})`,
    gpa: record.student.cgpa !== null ? record.student.cgpa.toFixed(2) : "",
    appliedDate: dateOnly(record.appliedAt),
    status: toUiApplicationStatus(record.status),
    skills: record.student.skills
      .split(",")
      .map((skill) => skill.trim())
      .filter(Boolean),
    registrationNo: record.student.registrationNo ?? "",
    cgpa: record.student.cgpa,
    cvFile: record.student.cvName ?? "",
    cvDataUrl: record.student.cvDataUrl ?? null,
    photoUrl: record.student.photoUrl ?? null,
    cvTagline: record.student.careerObjective ?? "",
    cvEducation: record.student.university,
    cvProject: "",
    cvExperience: "",
  };
}

function toInterview(record: {
  id: string;
  scheduledAt: Date;
  mode: string;
  location: string | null;
  notes: string | null;
  status: string;
  student: { fullName: string };
  job: { title: string } | null;
}): Interview {
  return {
    id: record.id,
    studentName: record.student.fullName,
    jobTitle: record.job?.title ?? "",
    date: dateOnly(record.scheduledAt),
    time: timeOnly(record.scheduledAt),
    type: record.mode === "Online" ? "Online" : "In-person",
    location: record.location ?? "",
    notes: record.notes ?? "",
    status: normalizeInterviewStatus(record.status) as InterviewStatus,
  };
}

function parsePrefs(value: unknown): NotificationPrefs {
  if (!value || typeof value !== "object") return defaultPrefs;
  const prefs = value as Partial<NotificationPrefs>;
  return {
    newApplications: prefs.newApplications !== false,
    interviewUpdates: prefs.interviewUpdates !== false,
    jobStatus: prefs.jobStatus !== false,
    email: prefs.email !== false,
  };
}

function scheduledAt(date: string, time: string): Date {
  return new Date(`${date}T${time}:00Z`);
}

export async function listJobs(): Promise<Job[]> {
  const companyId = await currentCompanyId();
  if (!companyId) return [];
  const records = await getPrisma().job.findMany({
    where: { companyId },
    orderBy: { postedAt: "desc" },
    include: { _count: { select: { applications: true } } },
  });
  return records.map(toJob);
}

export async function listApplications(): Promise<Application[]> {
  const companyId = await currentCompanyId();
  if (!companyId) return [];
  const records = await getPrisma().application.findMany({
    where: { job: { companyId } },
    orderBy: { appliedAt: "desc" },
    include: {
      student: true,
      job: { select: { title: true } },
    },
  });
  return records.map(toApplication);
}

export async function createJob(input: JobInput): Promise<Job> {
  const companyId = requireCompanyId(await currentCompanyId());
  const company = await getPrisma().companyProfile.findUnique({
    where: { id: companyId },
    select: { companyName: true },
  });
  const record = await getPrisma().job.create({
    data: {
      title: input.title,
      company: company?.companyName ?? "",
      companyId,
      type: input.jobType,
      location: "",
      workMode: "On-site",
      skills: [],
      vacancies: input.vacancies,
      deadline: input.deadline ? new Date(`${input.deadline}T00:00:00Z`) : null,
      status: normalizeJobStatus(input.status),
    },
    include: { _count: { select: { applications: true } } },
  });
  return toJob(record);
}

export async function updateJob(id: string, input: JobInput): Promise<Job | null> {
  const companyId = await currentCompanyId();
  if (!companyId) return null;
  const existing = await getPrisma().job.findFirst({ where: { id, companyId } });
  if (!existing) return null;
  const record = await getPrisma().job.update({
    where: { id },
    data: {
      title: input.title,
      type: input.jobType,
      vacancies: input.vacancies,
      deadline: input.deadline ? new Date(`${input.deadline}T00:00:00Z`) : null,
      status: normalizeJobStatus(input.status),
    },
    include: { _count: { select: { applications: true } } },
  });
  return toJob(record);
}

export async function setJobStatus(id: string, status: JobStatus): Promise<boolean> {
  const companyId = await currentCompanyId();
  if (!companyId) return false;
  const result = await getPrisma().job.updateMany({
    where: { id, companyId },
    data: { status: normalizeJobStatus(status) },
  });
  return result.count > 0;
}

export async function deleteJob(id: string): Promise<boolean> {
  const companyId = await currentCompanyId();
  if (!companyId) return false;
  const result = await getPrisma().job.deleteMany({ where: { id, companyId } });
  return result.count > 0;
}

export async function setApplicationStatus(
  id: string,
  status: ApplicationStatus,
): Promise<boolean> {
  const companyId = await currentCompanyId();
  if (!companyId) return false;
  const application = await getPrisma().application.findFirst({
    where: { id, job: { companyId } },
    include: {
      student: { select: { userId: true, fullName: true } },
      job: { select: { title: true } },
    },
  });
  if (!application) return false;

  await getPrisma().application.update({
    where: { id },
    data: { status: normalizeApplicationStatus(status) },
  });
  if (application.student.userId) {
    await createNotification({
      userId: application.student.userId,
      title: "Application status updated",
      message: `Your application for ${application.job.title} is now ${status.toLowerCase()}.`,
      icon: "fact_check",
      relatedId: id,
    });
  }
  return true;
}

export async function listInterviews(): Promise<Interview[]> {
  const companyId = await currentCompanyId();
  if (!companyId) return [];
  const records = await getPrisma().interview.findMany({
    where: { companyId },
    orderBy: { scheduledAt: "asc" },
    include: {
      student: { select: { fullName: true } },
      job: { select: { title: true } },
    },
  });
  return records.map(toInterview);
}

export type CompanyDashboardData = {
  companyName: string;
  stats: {
    jobs: number;
    activeJobs: number;
    applications: number;
    interviews: number;
    shortlisted: number;
  };
  recentJobs: Job[];
  recentApplications: Application[];
};

export async function getCompanyDashboardData(): Promise<CompanyDashboardData | null> {
  const companyId = await currentCompanyId();
  if (!companyId) return null;

  const prisma = getPrisma();
  const [company, jobs, activeJobs, applications, interviews, shortlisted] =
    await Promise.all([
      prisma.companyProfile.findUnique({
        where: { id: companyId },
        select: { companyName: true },
      }),
      prisma.job.count({ where: { companyId } }),
      prisma.job.count({ where: { companyId, status: "active" } }),
      prisma.application.count({ where: { job: { companyId } } }),
      prisma.interview.count({ where: { companyId } }),
      prisma.application.count({
        where: { job: { companyId }, status: "Shortlisted" },
      }),
    ]);

  const [jobRecords, applicationRecords] = await Promise.all([
    prisma.job.findMany({
      where: { companyId },
      orderBy: { postedAt: "desc" },
      take: 5,
      include: { _count: { select: { applications: true } } },
    }),
    prisma.application.findMany({
      where: { job: { companyId } },
      orderBy: { appliedAt: "desc" },
      take: 5,
      include: {
        student: {
          select: {
            fullName: true,
            email: true,
            phone: true,
            university: true,
            degreeProgram: true,
            currentSemester: true,
            skills: true,
            cvName: true,
            cvDataUrl: true,
            photoUrl: true,
            registrationNo: true,
            cgpa: true,
            careerObjective: true,
          },
        },
        job: { select: { title: true } },
      },
    }),
  ]);

  return {
    companyName: company?.companyName ?? "Your Company",
    stats: { jobs, activeJobs, applications, interviews, shortlisted },
    recentJobs: jobRecords.map(toJob),
    recentApplications: applicationRecords.map(toApplication),
  };
}

async function resolveInterviewRelations(input: InterviewInput, companyId: string) {
  const student = await getPrisma().studentProfile.findFirst({
    where: { fullName: { equals: input.studentName, mode: "insensitive" } },
    select: { id: true },
  });
  if (!student) throw new Error("Student not found.");

  const job = await getPrisma().job.findFirst({
    where: {
      companyId,
      title: { equals: input.jobTitle, mode: "insensitive" },
    },
    select: { id: true },
  });
  if (!job) throw new Error("Job not found.");

  const application = await getPrisma().application.findUnique({
    where: { studentId_jobId: { studentId: student.id, jobId: job.id } },
    select: { id: true },
  });

  return { studentId: student.id, jobId: job.id, applicationId: application?.id ?? null };
}

export async function createInterview(input: InterviewInput): Promise<Interview> {
  const companyId = requireCompanyId(await currentCompanyId());
  const relations = await resolveInterviewRelations(input, companyId);
  const companyProfile = await getPrisma().companyProfile.findUnique({
    where: { id: companyId },
    select: { companyName: true },
  });
  const record = await getPrisma().interview.create({
    data: {
      studentId: relations.studentId,
      jobId: relations.jobId,
      applicationId: relations.applicationId,
      companyId,
      jobTitle: input.jobTitle,
      company: companyProfile?.companyName ?? "",
      mode: input.type,
      location: input.location,
      notes: input.notes,
      scheduledAt: scheduledAt(input.date, input.time),
      status: "Scheduled",
    },
    include: {
      student: { select: { fullName: true } },
      job: { select: { title: true } },
    },
  });
  if (relations.applicationId) {
    await getPrisma().application.update({
      where: { id: relations.applicationId },
      data: { status: "Interview Scheduled" },
    });
  }
  await notifyStudent(relations.studentId, {
    title: "Interview scheduled",
    message: `Interview for ${input.jobTitle} scheduled on ${input.date} at ${input.time}.`,
    icon: "event_available",
    relatedId: record.id,
  });
  return toInterview(record);
}

export async function updateInterview(
  id: string,
  input: InterviewInput,
): Promise<Interview | null> {
  const companyId = await currentCompanyId();
  if (!companyId) return null;
  const existing = await getPrisma().interview.findFirst({ where: { id, companyId } });
  if (!existing) return null;
  const relations = await resolveInterviewRelations(input, companyId);
  const record = await getPrisma().interview.update({
    where: { id },
    data: {
      studentId: relations.studentId,
      jobId: relations.jobId,
      applicationId: relations.applicationId,
      jobTitle: input.jobTitle,
      mode: input.type,
      location: input.location,
      notes: input.notes,
      scheduledAt: scheduledAt(input.date, input.time),
      status: "Scheduled",
    },
    include: {
      student: { select: { fullName: true } },
      job: { select: { title: true } },
    },
  });
  return toInterview(record);
}

export async function setInterviewStatus(
  id: string,
  status: InterviewStatus,
): Promise<boolean> {
  const companyId = await currentCompanyId();
  if (!companyId) return false;
  const result = await getPrisma().interview.updateMany({
    where: { id, companyId },
    data: { status },
  });
  return result.count > 0;
}

export async function listNotifications(): Promise<Notification[]> {
  const user = await requireRole("company");
  if (!user) return [];
  const records = await getPrisma().notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return records.map((record) => ({
    id: record.id,
    title: record.title,
    message: record.message,
    icon: record.icon,
    createdAt: record.createdAt.toISOString(),
    read: record.read,
  }));
}

export async function setNotificationRead(id: string, read: boolean): Promise<boolean> {
  const user = await requireRole("company");
  if (!user) return false;
  const result = await getPrisma().notification.updateMany({
    where: { id, userId: user.id },
    data: { read },
  });
  return result.count > 0;
}

export async function markAllNotificationsRead(): Promise<void> {
  const user = await requireRole("company");
  if (!user) return;
  await getPrisma().notification.updateMany({
    where: { userId: user.id },
    data: { read: true },
  });
}

export async function deleteNotification(id: string): Promise<boolean> {
  const user = await requireRole("company");
  if (!user) return false;
  const result = await getPrisma().notification.deleteMany({ where: { id, userId: user.id } });
  return result.count > 0;
}

export async function getCompanySettings(): Promise<CompanySettings> {
  const user = await requireRole("company");
  if (!user) {
    return {
      companyName: "",
      officialEmail: "",
      contactNumber: "",
      website: "",
      twoFactor: false,
      passwordHash: null,
      notifications: defaultPrefs,
    };
  }
  const profile = await getPrisma().companyProfile.findUnique({
    where: { userId: user.id },
  });
  return {
    companyName: profile?.companyName ?? "",
    officialEmail: profile?.officialEmail ?? user.email,
    contactNumber: profile?.contactNumber ?? "",
    website: profile?.website ?? "",
    twoFactor: profile?.twoFactor ?? false,
    passwordHash: null,
    notifications: parsePrefs(profile?.notificationPrefs),
  };
}

export async function updateCompanySettings(
  input: Pick<
    CompanySettings,
    "companyName" | "officialEmail" | "contactNumber" | "website" | "notifications"
  >,
): Promise<CompanySettings> {
  const user = await requireRole("company");
  if (!user) throw new Error("Unauthorized.");
  await getPrisma().companyProfile.update({
    where: { userId: user.id },
    data: {
      companyName: input.companyName,
      officialEmail: input.officialEmail,
      contactNumber: input.contactNumber,
      website: input.website,
      notificationPrefs: input.notifications as Prisma.InputJsonValue,
    },
  });
  return getCompanySettings();
}

export async function setTwoFactor(enabled: boolean): Promise<CompanySettings> {
  const user = await requireRole("company");
  if (!user) throw new Error("Unauthorized.");
  await getPrisma().companyProfile.update({
    where: { userId: user.id },
    data: { twoFactor: enabled },
  });
  return getCompanySettings();
}

export async function setPasswordHash(value: string): Promise<void> {
  const user = await requireRole("company");
  if (!user) throw new Error("Unauthorized.");
  await getPrisma().user.update({ where: { id: user.id }, data: { passwordHash: value } });
}

export async function hashNewPassword(password: string): Promise<string> {
  return hashPassword(password);
}

export async function verifyCurrentPassword(
  password: string,
  storedHash: string | null,
): Promise<boolean> {
  if (!storedHash) return false;
  return verifyPassword(password, storedHash);
}

export async function deleteCompanyAccount(): Promise<void> {
  const user = await requireRole("company");
  if (!user) throw new Error("Unauthorized.");
  const profile = await getPrisma().companyProfile.findUnique({
    where: { userId: user.id },
    select: { id: true },
  });
  if (profile) {
    await getPrisma().job.deleteMany({ where: { companyId: profile.id } });
    await getPrisma().companyProfile.delete({ where: { id: profile.id } });
  }
  await getPrisma().user.delete({ where: { id: user.id } });
}
