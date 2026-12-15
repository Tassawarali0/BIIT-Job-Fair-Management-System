export type Stat = {
  label: string;
  value: string;
  icon: string;
};

export type Company = {
  initials: string;
  name: string;
  category: string;
  location: string;
  roles: string;
  tone: "primary" | "primary-container" | "secondary-container";
};

export type JobType = "Full-time" | "Internship";

export type Job = {
  id: string | number;
  title: string;
  company: string;
  location: string;
  type: JobType;
  description: string;
  salary: string;
};

export type Step = {
  step: string;
  title: string;
  description: string;
  icon: string;
};
