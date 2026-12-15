export type JobStatus = "published" | "draft";

export type JobFormValues = {
  title: string;
  category: string;
  jobType: string;
  location: string;
  vacancies: string;
  salaryRange: string;
  deadline: string;
  minQualification: string;
  minSemester: string;
  requiredSkills: string;
  description: string;
  responsibilities: string;
  requirements: string;
};

export type JobFormErrors = Partial<Record<keyof JobFormValues, string>>;

export const emptyJobForm: JobFormValues = {
  title: "",
  category: "",
  jobType: "",
  location: "",
  vacancies: "",
  salaryRange: "",
  deadline: "",
  minQualification: "",
  minSemester: "",
  requiredSkills: "",
  description: "",
  responsibilities: "",
  requirements: "",
};

const requiredWhenPublished: (keyof JobFormValues)[] = [
  "title",
  "category",
  "jobType",
  "location",
  "vacancies",
  "deadline",
  "minQualification",
  "minSemester",
  "requiredSkills",
  "description",
  "responsibilities",
  "requirements",
];

const labels: Partial<Record<keyof JobFormValues, string>> = {
  title: "Job title",
  category: "Job category",
  jobType: "Job type",
  location: "Location",
  vacancies: "Number of vacancies",
  deadline: "Application deadline",
  minQualification: "Minimum qualification",
  minSemester: "Minimum semester",
  requiredSkills: "Required skills",
  description: "Job description",
  responsibilities: "Responsibilities",
  requirements: "Requirements",
};

export function validateJobForm(
  values: JobFormValues,
  status: JobStatus,
): JobFormErrors {
  const errors: JobFormErrors = {};

  const required =
    status === "published" ? requiredWhenPublished : (["title"] as (keyof JobFormValues)[]);

  for (const key of required) {
    if (!values[key].trim()) {
      errors[key] = `${labels[key] ?? "This field"} is required.`;
    }
  }

  if (values.vacancies.trim()) {
    const count = Number(values.vacancies);
    if (!Number.isInteger(count) || count < 1) {
      errors.vacancies = "Enter a whole number of at least 1.";
    }
  }

  if (values.deadline.trim()) {
    const deadline = new Date(`${values.deadline}T00:00:00`);
    if (Number.isNaN(deadline.getTime())) {
      errors.deadline = "Enter a valid date.";
    } else if (status === "published") {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (deadline < today) {
        errors.deadline = "The deadline must be today or a future date.";
      }
    }
  }

  return errors;
}
