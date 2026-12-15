import {
  databaseNotConfiguredMessage,
  describeDatabaseError,
  getPrisma,
  isDatabaseConfigured,
} from "@/lib/database";
import { getCurrentUser } from "@/lib/auth";
import { notifyCompany } from "@/lib/notifications";
import {
  computeProfileCompletion,
  getCompletionHint,
  getInitials,
  validateStudentProfile,
  type ActionResult,
  type DashboardApplication,
  type DashboardInterview,
  type DashboardJob,
  type StudentDashboardData,
  type StudentProfileData,
  type StudentProfileInput,
} from "@/lib/profile-types";

export const STUDENT_EMAIL = "ayesha.khan@biit.edu.pk";

function daysAgo(days: number) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

function formatDate(value: Date) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(value);
}

function formatTime(value: Date) {
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(value);
}

function companyInitials(company: string) {
  const words = company
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

const emptyStudentProfile: StudentProfileInput = {
  fullName: "",
  email: "",
  phone: "",
  university: "Barani Institute of Information Technology (BIIT)",
  degreeProgram: "BS Software Engineering",
  currentSemester: "8th Semester",
  graduationYear: 2027,
  city: "",
  registrationNo: "",
  cgpa: null,
  careerObjective: "",
  skills: "",
  experience: "",
  linkedin: "",
  github: "",
  photoUrl: null,
  cvDataUrl: null,
  cvName: "",
  cvSize: null,
  cvUploadedAt: null,
};

const demoStudentProfile: StudentProfileInput = {
  ...emptyStudentProfile,
  fullName: "Ayesha Khan",
  email: STUDENT_EMAIL,
  phone: "+92 312 512 555 0194",
  city: "Rawalpindi",
  careerObjective:
    "Final-year BS Software Engineering student at BIIT seeking an entry-level Frontend or Full-Stack Developer role where I can build accessible, high-performance web applications with React, TypeScript, and modern APIs.",
  skills: "React, TypeScript, Node.js, Tailwind CSS, Python, PostgreSQL",
  experience:
    "Frontend Developer Intern - TechValley Islamabad (June 2026 - August 2026): Built responsive dashboard modules in React and collaborated with backend engineers on REST API integration.",
  linkedin: "https://www.linkedin.com/in/ayesha-khan-biit",
  github: "https://github.com/ayeshakhan-dev",
  photoUrl: null,
  cvDataUrl: null,
  cvName: "Ayesha_Khan_CV_2026.pdf",
  cvSize: 430080,
  cvUploadedAt: daysAgo(5).toISOString(),
};

function withCompletion(profile: StudentProfileInput): StudentProfileData {
  return {
    ...profile,
    completion: computeProfileCompletion(profile),
  };
}

type StudentRecord = {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  university: string;
  degreeProgram: string;
  currentSemester: string;
  graduationYear: number;
  city: string;
  registrationNo: string | null;
  cgpa: number | null;
  careerObjective: string;
  skills: string;
  experience: string;
  linkedin: string;
  github: string;
  photoUrl: string | null;
  cvDataUrl: string | null;
  cvName: string | null;
  cvSize: number | null;
  cvUploadedAt: Date | null;
};

function toStudentInput(record: StudentRecord): StudentProfileInput {
  return {
    fullName: record.fullName,
    email: record.email,
    phone: record.phone,
    university: record.university,
    degreeProgram: record.degreeProgram,
    currentSemester: record.currentSemester,
    graduationYear: record.graduationYear,
    city: record.city,
    registrationNo: record.registrationNo ?? "",
    cgpa: record.cgpa,
    careerObjective: record.careerObjective,
    skills: record.skills,
    experience: record.experience,
    linkedin: record.linkedin,
    github: record.github,
    photoUrl: record.photoUrl,
    cvDataUrl: record.cvDataUrl,
    cvName: record.cvName ?? "",
    cvSize: record.cvSize,
    cvUploadedAt: record.cvUploadedAt?.toISOString() ?? null,
  };
}

async function currentStudent(): Promise<StudentRecord | null> {
  const user = await getCurrentUser();
  if (!user || user.role !== "student") return null;
  return getPrisma().studentProfile.findUnique({ where: { userId: user.id } });
}

const demoDashboard: StudentDashboardData = {
  preview: true,
  profile: {
    fullName: "Ayesha Khan",
    initials: "AK",
    semester: "8th Semester",
    university: "Barani Institute of Information Technology (BIIT)",
    degreeProgram: "BS Software Engineering",
    completion: 85,
    nextStep: "Add your GitHub link to reach 100%.",
  },
  stats: {
    availableJobs: 48,
    appliedJobs: 6,
    shortlisted: 3,
    interviews: 2,
    availableJobsNote: "12 new this week",
    appliedJobsNote: "2 under review",
    shortlistedNote: "50% shortlist rate",
    interviewsNote: "Next: Dec 16",
  },
  recommendedJobs: [
    {
      id: "demo-systems-ase",
      title: "Associate Software Engineer",
      company: "Systems Limited",
      type: "Full-time",
      location: "Islamabad",
      workMode: "On-site",
      initials: "SL",
    },
    {
      id: "demo-10pearls-uiux",
      title: "Junior UI/UX Designer",
      company: "10Pearls Pakistan",
      type: "Internship",
      location: "Rawalpindi",
      workMode: "Hybrid",
      initials: "1P",
    },
    {
      id: "demo-netsol-qa",
      title: "Junior QA Automation Engineer",
      company: "Netsol Technologies",
      type: "Full-time",
      location: "Islamabad",
      workMode: "On-site",
      initials: "NT",
    },
  ],
  applications: [
    {
      id: "demo-app-1",
      title: "Frontend Developer",
      company: "Systems Limited",
      appliedDate: "Dec 11, 2026",
      status: "Shortlisted",
    },
    {
      id: "demo-app-2",
      title: "Backend Engineer Intern",
      company: "Netsol Technologies",
      appliedDate: "Dec 09, 2026",
      status: "Interview Scheduled",
    },
    {
      id: "demo-app-3",
      title: "Mobile App Developer",
      company: "JazzCash",
      appliedDate: "Dec 07, 2026",
      status: "Under Review",
    },
    {
      id: "demo-app-4",
      title: "Cloud Support Analyst",
      company: "Nayatel",
      appliedDate: "Dec 04, 2026",
      status: "Shortlisted",
    },
  ],
  interviews: [
    {
      id: "demo-interview-1",
      title: "Frontend Developer",
      company: "Systems Limited",
      mode: "Online",
      location: null,
      date: "Dec 16, 2026",
      time: "10:30 AM",
    },
    {
      id: "demo-interview-2",
      title: "Backend Engineer Intern",
      company: "Netsol Technologies",
      mode: "In-person",
      location: "BIIT Hall B",
      date: "Dec 18, 2026",
      time: "02:00 PM",
    },
  ],
};

export async function getStudentProfile(): Promise<{
  profile: StudentProfileData;
  preview: boolean;
}> {
  if (!isDatabaseConfigured()) {
    return { profile: withCompletion(demoStudentProfile), preview: true };
  }

  const user = await getCurrentUser();
  if (!user || user.role !== "student") {
    return { profile: withCompletion(emptyStudentProfile), preview: false };
  }

  const record = await currentStudent();
  if (record) {
    return { preview: false, profile: withCompletion(toStudentInput(record)) };
  }

  // Authenticated student without a saved profile yet: keep the form empty
  // but prefill the identity we know from the account record.
  return {
    preview: false,
    profile: withCompletion({ ...emptyStudentProfile, email: user.email }),
  };
}

export async function getStudentDashboard(): Promise<StudentDashboardData> {
  if (!isDatabaseConfigured()) {
    return demoDashboard;
  }

  const user = await getCurrentUser();
  if (!user) return demoDashboard;

  const prisma = getPrisma();
  const now = new Date();
  const student = user.role === "student" ? await currentStudent() : null;

  const [activeJobs, availableJobs, newThisWeek] = await Promise.all([
    prisma.job.findMany({
      where: { status: "active" },
      orderBy: { postedAt: "desc" },
      take: 3,
    }),
    prisma.job.count({ where: { status: "active" } }),
    prisma.job.count({
      where: { status: "active", postedAt: { gte: daysAgo(7) } },
    }),
  ]);

  const studentWithData = student
    ? await prisma.studentProfile.findUnique({
        where: { id: student.id },
        include: {
          applications: {
            orderBy: { appliedAt: "desc" },
            take: 4,
            include: { job: true },
          },
          interviews: {
            where: { scheduledAt: { gte: now }, status: "Scheduled" },
            orderBy: { scheduledAt: "asc" },
            take: 2,
          },
        },
      })
    : null;

  const profileSource = student ? toStudentInput(student) : emptyStudentProfile;

  const [appliedJobs, shortlisted, underReview, upcomingInterviews] = student
    ? await Promise.all([
        prisma.application.count({ where: { studentId: student.id } }),
        prisma.application.count({
          where: { studentId: student.id, status: "Shortlisted" },
        }),
        prisma.application.count({
          where: { studentId: student.id, status: "Under Review" },
        }),
        prisma.interview.count({
          where: { studentId: student.id, scheduledAt: { gte: now }, status: "Scheduled" },
        }),
      ])
    : [0, 0, 0, 0];

  const shortlistRate =
    appliedJobs > 0 ? Math.round((shortlisted / appliedJobs) * 100) : 0;

  const applications: DashboardApplication[] =
    studentWithData?.applications.map((application) => ({
      id: application.id,
      title: application.job.title,
      company: application.job.company,
      appliedDate: formatDate(application.appliedAt),
      status: application.status,
    })) ?? [];

  const interviews: DashboardInterview[] =
    studentWithData?.interviews.map((interview) => ({
      id: interview.id,
      title: interview.jobTitle,
      company: interview.company,
      mode: interview.mode,
      location: interview.location,
      date: formatDate(interview.scheduledAt),
      time: formatTime(interview.scheduledAt),
    })) ?? [];

  const recommendedJobs: DashboardJob[] = activeJobs.map((job) => ({
    id: job.id,
    title: job.title,
    company: job.company,
    type: job.type,
    location: job.location,
    workMode: job.workMode,
    initials: companyInitials(job.company),
  }));

  return {
    preview: false,
    profile: {
      fullName: profileSource.fullName,
      initials: getInitials(profileSource.fullName),
      semester: profileSource.currentSemester,
      university: profileSource.university,
      degreeProgram: profileSource.degreeProgram,
      completion: computeProfileCompletion(profileSource),
      nextStep: getCompletionHint(profileSource),
    },
    stats: {
      availableJobs,
      appliedJobs,
      shortlisted,
      interviews: upcomingInterviews,
      availableJobsNote:
        newThisWeek > 0 ? `${newThisWeek} new this week` : "No new jobs this week",
      appliedJobsNote:
        underReview > 0 ? `${underReview} under review` : "No applications under review",
      shortlistedNote: `${shortlistRate}% shortlist rate`,
      interviewsNote:
        interviews[0]?.date ? `Next: ${interviews[0].date}` : "No interviews scheduled",
    },
    recommendedJobs,
    applications,
    interviews,
  };
}

export async function saveStudentProfile(
  input: StudentProfileInput,
): Promise<ActionResult> {
  const validationError = validateStudentProfile(input);
  if (validationError) {
    return { ok: false, message: validationError };
  }

  if (!isDatabaseConfigured()) {
    return { ok: false, message: databaseNotConfiguredMessage() };
  }

  const user = await getCurrentUser();
  if (!user || user.role !== "student") {
    return { ok: false, message: "Please sign in as a student to save your profile." };
  }

  const data = {
    email: input.email.trim().toLowerCase(),
    fullName: input.fullName.trim(),
    phone: input.phone.trim(),
    university: input.university.trim(),
    degreeProgram: input.degreeProgram.trim(),
    currentSemester: input.currentSemester.trim(),
    graduationYear: input.graduationYear,
    city: input.city.trim(),
    registrationNo: input.registrationNo.trim() || null,
    cgpa: input.cgpa,
    careerObjective: input.careerObjective.trim(),
    skills: input.skills.trim(),
    experience: input.experience.trim(),
    linkedin: input.linkedin.trim(),
    github: input.github.trim(),
    photoUrl: input.photoUrl,
    cvDataUrl: input.cvDataUrl,
    cvName: input.cvName.trim() || null,
    cvSize: input.cvSize,
    cvUploadedAt: input.cvUploadedAt ? new Date(input.cvUploadedAt) : null,
  };

  try {
    const prisma = getPrisma();
    const student = await currentStudent();
    if (!student) {
      return { ok: false, message: "Student profile not found. Please sign in again." };
    }
    await prisma.$transaction([
      prisma.studentProfile.update({ where: { id: student.id }, data }),
      prisma.user.update({ where: { id: user.id }, data: { email: data.email } }),
    ]);
  } catch (error) {
    return { ok: false, message: describeDatabaseError(error) };
  }

  return { ok: true, message: "Student profile saved to the database." };
}

export async function applyToJob(jobId: string): Promise<ActionResult> {
  if (!isDatabaseConfigured()) {
    return { ok: false, message: databaseNotConfiguredMessage() };
  }

  const user = await getCurrentUser();
  if (!user || user.role !== "student") {
    return { ok: false, message: "Please sign in as a student to apply." };
  }

  const prisma = getPrisma();

  try {
    const job = await prisma.job.findUnique({ where: { id: jobId } });
    if (!job || job.status.toLowerCase() !== "active") {
      return { ok: false, message: "This job is no longer accepting applications." };
    }

    const student = await currentStudent();
    if (!student) {
      return { ok: false, message: "Student profile not found. Please sign in again." };
    }

    const application = await prisma.application.create({
      data: {
        studentId: student.id,
        jobId: job.id,
        status: "Under Review",
      },
    });

    if (job.companyId) {
      await notifyCompany(job.companyId, {
        title: "New job application received",
        message: `${student.fullName} applied for ${job.title}.`,
        icon: "person_add",
        relatedId: application.id,
      });
    }

    return {
      ok: true,
      message: `Application submitted to ${job.company} for ${job.title}.`,
    };
  } catch (error) {
    if (
      error instanceof Error &&
      "code" in error &&
      (error as { code?: string }).code === "P2002"
    ) {
      return { ok: false, message: "You have already applied to this job." };
    }
    return { ok: false, message: describeDatabaseError(error) };
  }
}
