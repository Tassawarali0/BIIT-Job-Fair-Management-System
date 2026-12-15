export type ActionResult = {
  ok: boolean;
  message: string;
};

export type CompanyProfileInput = {
  companyName: string;
  officialEmail: string;
  contactNumber: string;
  industry: string;
  website: string;
  companySize: string;
  establishedYear: number;
  address: string;
  description: string;
  location: string;
  linkedin: string;
  github: string;
  twitter: string;
  about: string;
  logoUrl: string | null;
};

export type CompanyProfileData = CompanyProfileInput;

export type StudentProfileInput = {
  fullName: string;
  email: string;
  phone: string;
  university: string;
  degreeProgram: string;
  currentSemester: string;
  graduationYear: number;
  city: string;
  registrationNo: string;
  cgpa: number | null;
  careerObjective: string;
  skills: string;
  experience: string;
  linkedin: string;
  github: string;
  photoUrl: string | null;
  cvDataUrl: string | null;
  cvName: string;
  cvSize: number | null;
  cvUploadedAt: string | null;
};

export type StudentProfileData = StudentProfileInput & {
  completion: number;
};

export type DashboardProfile = {
  fullName: string;
  initials: string;
  semester: string;
  university: string;
  degreeProgram: string;
  completion: number;
  nextStep: string;
};

export type DashboardStats = {
  availableJobs: number;
  appliedJobs: number;
  shortlisted: number;
  interviews: number;
  availableJobsNote: string;
  appliedJobsNote: string;
  shortlistedNote: string;
  interviewsNote: string;
};

export type DashboardJob = {
  id: string;
  title: string;
  company: string;
  type: string;
  location: string;
  workMode: string;
  initials: string;
};

export type DashboardApplication = {
  id: string;
  title: string;
  company: string;
  appliedDate: string;
  status: string;
};

export type DashboardInterview = {
  id: string;
  title: string;
  company: string;
  mode: string;
  location: string | null;
  date: string;
  time: string;
};

export type StudentDashboardData = {
  preview: boolean;
  profile: DashboardProfile;
  stats: DashboardStats;
  recommendedJobs: DashboardJob[];
  applications: DashboardApplication[];
  interviews: DashboardInterview[];
};

export const COMPANY_INDUSTRIES = [
  "Information Technology & Software Services",
  "FinTech & Banking",
  "Telecommunications",
  "Cloud & Cybersecurity",
  "Data & Artificial Intelligence",
  "Engineering & Manufacturing",
] as const;

export const COMPANY_SIZES = [
  "1 - 50 Employees",
  "51 - 200 Employees",
  "201 - 1,000 Employees",
  "1,000 - 5,000 Employees",
  "5,000+ Employees",
] as const;

export const DEGREE_PROGRAMS = [
  "BS Software Engineering",
  "BS Computer Science",
  "BS Artificial Intelligence",
  "BS Data Science",
  "BS Information Technology",
] as const;

export const SEMESTERS = [
  "5th Semester",
  "6th Semester",
  "7th Semester",
  "8th Semester",
  "Graduated",
] as const;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function validateCompanyProfile(input: CompanyProfileInput): string | null {
  if (!input.companyName.trim()) return "Company name is required.";
  if (!EMAIL_PATTERN.test(input.officialEmail.trim()))
    return "Enter a valid official email address.";
  if (!input.contactNumber.trim()) return "Contact number is required.";
  if (!input.industry.trim()) return "Select an industry.";
  if (input.website.trim() && !isUrl(input.website.trim()))
    return "Enter a valid company website URL.";
  if (!Number.isInteger(input.establishedYear) || input.establishedYear < 1900 || input.establishedYear > 2026)
    return "Established year must be between 1900 and 2026.";
  if (!input.address.trim()) return "Company address is required.";
  if (!input.description.trim()) return "Company description is required.";
  if (input.linkedin.trim() && !isUrl(input.linkedin.trim()))
    return "Enter a valid LinkedIn URL.";
  if (input.github.trim() && !isUrl(input.github.trim()))
    return "Enter a valid GitHub URL.";
  if (input.twitter.trim() && !isUrl(input.twitter.trim()))
    return "Enter a valid X / Twitter URL.";
  return null;
}

export function validateStudentProfile(input: StudentProfileInput): string | null {
  if (!input.fullName.trim()) return "Full name is required.";
  if (!EMAIL_PATTERN.test(input.email.trim())) return "Enter a valid email address.";
  if (input.phone.trim() && input.phone.replace(/\D/g, "").length < 7)
    return "Enter a valid phone number.";
  if (!input.university.trim()) return "University is required.";
  if (!input.degreeProgram.trim()) return "Select a degree program.";
  if (!input.currentSemester.trim()) return "Select your current semester.";
  if (
    !Number.isInteger(input.graduationYear) ||
    input.graduationYear < 2020 ||
    input.graduationYear > 2032
  )
    return "Graduation year must be between 2020 and 2032.";
  if (!input.city.trim()) return "City is required.";
  if (input.registrationNo.trim().length > 40)
    return "Registration number must be 40 characters or fewer.";
  if (input.cgpa !== null && (typeof input.cgpa !== "number" || input.cgpa < 0 || input.cgpa > 4))
    return "CGPA must be between 0 and 4.";
  if (input.careerObjective.trim().length > 1200)
    return "Career objective must be 1200 characters or fewer.";
  if (input.skills.trim().length > 400) return "Skills must be 400 characters or fewer.";
  if (input.experience.trim().length > 2000)
    return "Experience must be 2000 characters or fewer.";
  if (input.linkedin.trim() && !isUrl(input.linkedin.trim()))
    return "Enter a valid LinkedIn URL.";
  if (input.github.trim() && !isUrl(input.github.trim()))
    return "Enter a valid GitHub URL.";
  if (input.cvDataUrl && !input.cvDataUrl.startsWith("data:application/pdf"))
    return "The uploaded CV must be a PDF file.";
  return null;
}

export function getInitials(fullName: string) {
  const parts = fullName
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function computeProfileCompletion(profile: StudentProfileInput) {
  const checks = [
    profile.phone,
    profile.university,
    profile.degreeProgram,
    profile.currentSemester,
    profile.graduationYear > 0 ? "set" : "",
    profile.city,
    profile.careerObjective,
    profile.skills,
    profile.experience,
    profile.linkedin,
    profile.github,
    profile.photoUrl,
    profile.cvName,
  ];
  const filled = checks.filter((value) => String(value ?? "").trim().length > 0).length;
  return Math.round(40 + (filled / checks.length) * 60);
}

export function getCompletionHint(profile: StudentProfileInput) {
  if (!profile.github.trim()) return "Add your GitHub link to reach 100%.";
  if (!profile.photoUrl) return "Upload a profile photo to reach 100%.";
  if (!profile.cvName.trim()) return "Upload your CV to reach 100%.";
  if (!profile.experience.trim()) return "Add your experience details to reach 100%.";
  return "Your profile is complete and visible to recruiters.";
}
