import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { PrismaClient } from "@prisma/client";

const scrypt = promisify(scryptCallback);
const prisma = new PrismaClient({
  datasources: {
    db: { url: process.env.DIRECT_URL || process.env.DATABASE_URL },
  },
});

async function withRetry(operation, attempts = 4) {
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      if (error?.code !== "P1001" && error?.code !== "P2024") throw error;
      await new Promise((resolve) => setTimeout(resolve, attempt * 1500));
    }
  }
  throw lastError;
}

function requireEnv(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Missing ${name}. Set it in .env (see .env.example) before running the seed.`,
    );
  }
  return value;
}

const DEMO_STUDENT_PASSWORD = requireEnv("DEMO_STUDENT_PASSWORD");
const DEMO_COMPANY_PASSWORD = requireEnv("DEMO_COMPANY_PASSWORD");

async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const derived = await scrypt(password, salt, 64);
  return `${salt}:${derived.toString("hex")}`;
}

async function verifyPassword(password, storedHash) {
  const [salt, key] = String(storedHash || "").split(":");
  if (!salt || !key) return false;
  try {
    const expected = Buffer.from(key, "hex");
    const actual = await scrypt(password, salt, expected.length);
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

function daysAgo(days) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

function daysFromNow(days) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

function at(date, time) {
  return new Date(`${date}T${time}:00Z`);
}

function isoDate(value) {
  return value.toISOString().slice(0, 10);
}

function svgAvatar(initials, background, foreground = "#ffffff") {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">` +
    `<rect width="256" height="256" rx="128" fill="${background}"/>` +
    `<text x="128" y="150" font-family="Arial, Helvetica, sans-serif" font-size="96" font-weight="700" ` +
    `text-anchor="middle" fill="${foreground}">${initials}</text>` +
    `</svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg, "utf8").toString("base64")}`;
}

function svgLogo(initials, background, foreground = "#ffffff") {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">` +
    `<rect width="256" height="256" rx="48" fill="${background}"/>` +
    `<text x="128" y="158" font-family="Arial, Helvetica, sans-serif" font-size="104" font-weight="700" ` +
    `text-anchor="middle" fill="${foreground}">${initials}</text>` +
    `</svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg, "utf8").toString("base64")}`;
}

function escapePdf(value) {
  return String(value).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function buildPdf(title, lines) {
  const content = ["BT", "/F1 18 Tf", "1 0 0 1 56 760 Tm", `(${escapePdf(title)}) Tj`];
  content.push("/F1 11 Tf");
  let y = 728;
  for (const line of lines) {
    content.push(`1 0 0 1 56 ${y} Tm`, `(${escapePdf(line)}) Tj`);
    y -= 18;
  }
  content.push("ET");
  const stream = content.join("\n");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${Buffer.byteLength(stream, "latin1")} >>\nstream\n${stream}\nendstream`,
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [];
  objects.forEach((body, index) => {
    offsets.push(Buffer.byteLength(pdf, "latin1"));
    pdf += `${index + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xrefStart = Buffer.byteLength(pdf, "latin1");
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) {
    pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  return Buffer.from(pdf, "latin1");
}

function cvDataUrl(profile) {
  const lines = [
    profile.fullName,
    profile.degreeProgram + " - " + profile.university,
    profile.currentSemester + " | Expected graduation " + profile.graduationYear,
    profile.city + " | " + profile.email + " | " + profile.phone,
    "",
    "CAREER OBJECTIVE",
    ...wrap(profile.careerObjective, 92),
    "",
    "TECHNICAL SKILLS",
    ...wrap(profile.skills, 92),
    "",
    "EXPERIENCE & PROJECTS",
    ...wrap(profile.experience, 92),
    "",
    "LINKS",
    profile.linkedin,
    profile.github,
  ];
  return `data:application/pdf;base64,${buildPdf("Curriculum Vitae", lines).toString("base64")}`;
}

function wrap(text, width) {
  const words = String(text || "").split(/\s+/).filter(Boolean);
  const lines = [];
  let current = "";
  for (const word of words) {
    if ((current + " " + word).trim().length > width) {
      if (current) lines.push(current.trim());
      current = word;
    } else {
      current = `${current} ${word}`;
    }
  }
  if (current.trim()) lines.push(current.trim());
  return lines.length ? lines : [""];
}

async function upsertUser({ email, role, password, avatarUrl = null, name = null, phone = null, address = null }) {
  const normalized = email.toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email: normalized } });
  if (existing) {
    const matches = await verifyPassword(password, existing.passwordHash);
    const data = { role, status: "active" };
    if (!matches) data.passwordHash = await hashPassword(password);
    if (avatarUrl) data.avatarUrl = avatarUrl;
    if (name) data.name = name;
    if (phone) data.phone = phone;
    if (address) data.address = address;
    return prisma.user.update({ where: { id: existing.id }, data });
  }
  return prisma.user.create({
    data: {
      email: normalized,
      role,
      passwordHash: await hashPassword(password),
      status: "active",
      avatarUrl,
      name,
      phone,
      address,
    },
  });
}

async function upsertStudentProfile(user, profile) {
  const email = user.email.toLowerCase();
  const cvBuffer = cvDataUrl(profile);
  const data = {
    userId: user.id,
    email,
    fullName: profile.fullName,
    phone: profile.phone,
    university: profile.university,
    degreeProgram: profile.degreeProgram,
    currentSemester: profile.currentSemester,
    graduationYear: profile.graduationYear,
    city: profile.city,
    registrationNo: profile.registrationNo ?? null,
    cgpa: profile.cgpa ?? null,
    careerObjective: profile.careerObjective,
    skills: profile.skills,
    experience: profile.experience,
    linkedin: profile.linkedin,
    github: profile.github,
    photoUrl: profile.photoUrl,
    cvDataUrl: cvBuffer,
    cvName: profile.cvName,
    cvSize: Buffer.byteLength(cvBuffer, "utf8"),
    cvUploadedAt: daysAgo(3),
  };
  const existing = await prisma.studentProfile.findFirst({
    where: { OR: [{ email }, { userId: user.id }] },
  });
  if (existing) {
    return prisma.studentProfile.update({ where: { id: existing.id }, data });
  }
  return prisma.studentProfile.create({ data: { id: user.id, ...data } });
}

async function upsertCompanyProfile(user, company) {
  const email = user.email.toLowerCase();
  const data = {
    userId: user.id,
    companyName: company.companyName,
    officialEmail: email,
    contactNumber: company.contactNumber,
    industry: company.industry,
    website: company.website,
    companySize: company.companySize,
    establishedYear: company.establishedYear,
    address: company.address,
    description: company.description,
    location: company.location,
    linkedin: company.linkedin,
    github: company.github,
    twitter: company.twitter,
    about: company.about,
    logoUrl: company.logoUrl,
  };
  const existing = await prisma.companyProfile.findFirst({
    where: { OR: [{ officialEmail: { equals: email, mode: "insensitive" } }, { userId: user.id }] },
  });
  if (existing) {
    return prisma.companyProfile.update({ where: { id: existing.id }, data });
  }
  return prisma.companyProfile.create({ data: { id: user.id, ...data } });
}

async function upsertJob(companyProfile, job) {
  const id = `job-${job.slug}`;
  const deadline = daysFromNow(job.deadlineInDays);
  const data = {
    title: job.title,
    company: companyProfile.companyName,
    companyId: companyProfile.id,
    category: job.category,
    type: job.type,
    location: job.location,
    workMode: job.workMode,
    skills: job.skills,
    vacancies: job.vacancies,
    salaryRange: job.salaryRange,
    deadline,
    description: job.description,
    responsibilities: job.responsibilities,
    requirements: job.requirements,
    status: job.status,
    postedAt: daysAgo(job.postedDaysAgo),
  };
  return prisma.job.upsert({
    where: { id },
    update: data,
    create: { id, ...data },
  });
}

async function upsertApplication(studentProfile, job, status, appliedDaysAgo) {
  const appliedAt = daysAgo(appliedDaysAgo);
  return prisma.application.upsert({
    where: { studentId_jobId: { studentId: studentProfile.id, jobId: job.id } },
    update: { status, appliedAt },
    create: {
      studentId: studentProfile.id,
      jobId: job.id,
      status,
      appliedAt,
    },
  });
}

async function upsertInterview({ id, studentProfile, job, companyProfile, application, mode, location, notes, scheduledAt, status }) {
  const data = {
    studentId: studentProfile.id,
    applicationId: application?.id ?? null,
    jobId: job.id,
    companyId: companyProfile.id,
    jobTitle: job.title,
    company: companyProfile.companyName,
    mode,
    location,
    notes,
    scheduledAt,
    status,
  };
  return prisma.interview.upsert({
    where: { id },
    update: data,
    create: { id, ...data },
  });
}

async function ensureNotification(userId, title, message, icon, relatedId = null) {
  if (!userId) return;
  const existing = await prisma.notification.findFirst({ where: { userId, title } });
  if (existing) return existing;
  return prisma.notification.create({
    data: { userId, title, message, icon, relatedId },
  });
}

const companies = [
  {
    slug: "systemsltd",
    email: process.env.DEMO_COMPANY_EMAIL || "talent@systemsltd.com",
    password: DEMO_COMPANY_PASSWORD,
    companyName: "Systems Limited",
    contactNumber: "+92 51 111 797 836",
    industry: "Information Technology & Software Services",
    website: "https://www.systemsltd.com",
    companySize: "5,000+ Employees",
    establishedYear: 1977,
    address: "Plot 21, Sector I-9/3, Industrial Area, Islamabad, Pakistan",
    location: "Islamabad, Pakistan",
    linkedin: "https://www.linkedin.com/company/systemsltd",
    github: "https://github.com/systemsltd-engineering",
    twitter: "https://x.com/systemsltd",
    description:
      "Pakistan's leading global technology and business process outsourcing company, delivering enterprise software engineering, cloud modernization, and data analytics solutions across North America, Europe, and the Middle East.",
    about:
      "At Systems Limited, we invest heavily in emerging tech talent through our structured Graduate Trainee and Summer Internship programs at BIIT. Fresh graduates join cross-functional engineering squads working on full-stack web applications, AI-driven analytics, and enterprise cloud platforms with dedicated mentorship.",
    logo: { initials: "SL", background: "#001539" },
    jobs: [
      {
        slug: "systems-junior-software-engineer",
        title: "Junior Software Engineer",
        category: "Software Engineering",
        type: "Full-time",
        location: "Islamabad",
        workMode: "On-site",
        skills: [".NET", "C#", "SQL Server", "REST APIs", "React"],
        vacancies: 4,
        salaryRange: "PKR 95,000 - 120,000 / month",
        deadlineInDays: 21,
        postedDaysAgo: 6,
        status: "active",
        description:
          "Join our Graduate Engineering track and build enterprise-grade business applications used by banking and telecom clients across three continents.",
        responsibilities:
          "Develop and maintain ASP.NET Core services, implement React front-ends, write unit tests, and participate in code reviews with senior engineers.",
        requirements:
          "BS Computer Science or Software Engineering, solid OOP fundamentals, working knowledge of SQL, and a portfolio of academic or freelance projects.",
      },
      {
        slug: "systems-frontend-react-developer",
        title: "Frontend React Developer",
        category: "Frontend Engineering",
        type: "Full-time",
        location: "Islamabad",
        workMode: "Hybrid",
        skills: ["React", "TypeScript", "Tailwind CSS", "REST APIs", "Git"],
        vacancies: 2,
        salaryRange: "PKR 100,000 - 125,000 / month",
        deadlineInDays: 18,
        postedDaysAgo: 9,
        status: "active",
        description:
          "Craft accessible, responsive dashboards for a cloud-based HR platform serving more than 200 enterprise customers.",
        responsibilities:
          "Build reusable component libraries, integrate REST APIs, improve Lighthouse scores, and collaborate with designers on design-system updates.",
        requirements:
          "Strong JavaScript and TypeScript skills, hands-on React experience, understanding of responsive layouts and accessibility standards.",
      },
      {
        slug: "systems-qa-automation-intern",
        title: "QA Automation Intern",
        category: "Quality Engineering",
        type: "Internship",
        location: "Islamabad",
        workMode: "On-site",
        skills: ["Playwright", "JavaScript", "CI/CD", "Git"],
        vacancies: 3,
        salaryRange: "PKR 45,000 / month",
        deadlineInDays: 14,
        postedDaysAgo: 4,
        status: "active",
        description:
          "Spend 12 weeks with our Quality Engineering team writing automated end-to-end tests for a fintech onboarding platform.",
        responsibilities:
          "Author Playwright test suites, triage defects in Jira, and report coverage metrics in weekly sprint reviews.",
        requirements:
          "Final-year computing student, basic JavaScript knowledge, and an interest in test automation and software quality.",
      },
      {
        slug: "systems-associate-data-analyst",
        title: "Associate Data Analyst",
        category: "Data & Analytics",
        type: "Full-time",
        location: "Islamabad",
        workMode: "On-site",
        skills: ["SQL", "Python", "Power BI", "Excel"],
        vacancies: 2,
        salaryRange: "PKR 90,000 - 110,000 / month",
        deadlineInDays: 24,
        postedDaysAgo: 7,
        status: "active",
        description:
          "Turn operational data into decision-ready dashboards for our managed services division.",
        responsibilities:
          "Write SQL queries, maintain Power BI reports, automate recurring reports with Python, and present insights to delivery managers.",
        requirements:
          "Degree in Data Science, Computer Science or related field, strong SQL, and familiarity with at least one BI tool.",
      },
      {
        slug: "systems-cloud-support-engineer",
        title: "Cloud Support Engineer",
        category: "Cloud & Infrastructure",
        type: "Full-time",
        location: "Islamabad",
        workMode: "On-site",
        skills: ["AWS", "Docker", "Linux", "Terraform"],
        vacancies: 2,
        salaryRange: "PKR 100,000 - 125,000 / month",
        deadlineInDays: 27,
        postedDaysAgo: 11,
        status: "active",
        description:
          "Support mission-critical cloud workloads for enterprise clients and grow into a platform engineering role.",
        responsibilities:
          "Monitor AWS deployments, resolve incidents, automate infrastructure with Terraform, and document runbooks.",
        requirements:
          "Comfortable with Linux command line, basic networking, and at least one cloud certification or equivalent coursework.",
      },
      {
        slug: "systems-dotnet-backend-intern",
        title: ".NET Backend Intern",
        category: "Software Engineering",
        type: "Internship",
        location: "Islamabad",
        workMode: "On-site",
        skills: ["C#", "ASP.NET Core", "SQL Server"],
        vacancies: 3,
        salaryRange: "PKR 40,000 / month",
        deadlineInDays: 12,
        postedDaysAgo: 3,
        status: "active",
        description:
          "Work alongside senior backend engineers on internal tooling used by 400+ delivery staff.",
        responsibilities:
          "Implement API endpoints, write SQL migrations, and fix defects under mentorship.",
        requirements:
          "Penultimate or final-year student, understanding of C# and relational databases.",
      },
    ],
  },
  {
    slug: "arbisoft",
    email: "careers@arbisoft.com",
    password: DEMO_COMPANY_PASSWORD,
    companyName: "Arbisoft",
    contactNumber: "+92 42 3577 8234",
    industry: "Information Technology & Software Services",
    website: "https://arbisoft.com",
    companySize: "1,000 - 5,000 Employees",
    establishedYear: 2007,
    address: "Naseerabad, Ferozepur Road, Lahore, Pakistan",
    location: "Lahore, Pakistan",
    linkedin: "https://www.linkedin.com/company/arbisoft",
    github: "https://github.com/arbisoft",
    twitter: "https://x.com/arbisoft",
    description:
      "Arbisoft builds large-scale education technology platforms used by millions of learners worldwide, from adaptive courseware to analytics pipelines.",
    about:
      "We hire curious engineers who enjoy solving problems at scale. Our BIIT graduates work on open-source-based learning platforms, data platforms, and product design for global EdTech partners.",
    logo: { initials: "AR", background: "#1a7f5a" },
    jobs: [
      {
        slug: "arbisoft-junior-full-stack-developer",
        title: "Junior Full-Stack Developer",
        category: "Software Engineering",
        type: "Full-time",
        location: "Lahore",
        workMode: "Hybrid",
        skills: ["React", "Node.js", "PostgreSQL", "REST APIs"],
        vacancies: 3,
        salaryRange: "PKR 110,000 - 140,000 / month",
        deadlineInDays: 20,
        postedDaysAgo: 5,
        status: "active",
        description:
          "Help build the next generation of our learning management platform, from course authoring tools to real-time collaboration.",
        responsibilities:
          "Develop React features, build Node.js services, design PostgreSQL schemas, and participate in peer code review.",
        requirements:
          "Strong JavaScript fundamentals, experience with a modern front-end framework, and a deployed project you can walk us through.",
      },
      {
        slug: "arbisoft-react-native-intern",
        title: "React Native Intern",
        category: "Mobile Engineering",
        type: "Internship",
        location: "Lahore",
        workMode: "Remote",
        skills: ["React Native", "TypeScript", "REST APIs"],
        vacancies: 2,
        salaryRange: "PKR 50,000 / month",
        deadlineInDays: 16,
        postedDaysAgo: 2,
        status: "active",
        description:
          "Build and ship features for a mobile learning companion app used in 30+ countries.",
        responsibilities:
          "Implement UI screens, integrate APIs, and fix crashes reported through Sentry.",
        requirements:
          "Familiarity with React Native or React, strong TypeScript basics, and good communication skills.",
      },
      {
        slug: "arbisoft-associate-product-designer",
        title: "Associate Product Designer",
        category: "Product Design",
        type: "Full-time",
        location: "Lahore",
        workMode: "Hybrid",
        skills: ["Figma", "UI/UX", "Prototyping", "User Research"],
        vacancies: 1,
        salaryRange: "PKR 90,000 - 115,000 / month",
        deadlineInDays: 25,
        postedDaysAgo: 8,
        status: "active",
        description:
          "Shape learning experiences that are used by students and instructors every day.",
        responsibilities:
          "Create wireframes and high-fidelity prototypes, run usability tests, and maintain the design system in Figma.",
        requirements:
          "Portfolio showing end-to-end product design work, proficiency in Figma, and an eye for accessibility.",
      },
      {
        slug: "arbisoft-data-engineer",
        title: "Data Engineer",
        category: "Data & Analytics",
        type: "Full-time",
        location: "Lahore",
        workMode: "Hybrid",
        skills: ["Python", "Airflow", "BigQuery", "SQL"],
        vacancies: 2,
        salaryRange: "PKR 120,000 - 150,000 / month",
        deadlineInDays: 22,
        postedDaysAgo: 10,
        status: "active",
        description:
          "Build reliable data pipelines that power learning analytics for millions of course interactions.",
        responsibilities:
          "Design Airflow DAGs, model BigQuery datasets, monitor pipeline health, and partner with analysts on metrics definitions.",
        requirements:
          "Python proficiency, strong SQL, and understanding of batch data pipelines.",
      },
      {
        slug: "arbisoft-qa-engineer",
        title: "QA Engineer",
        category: "Quality Engineering",
        type: "Full-time",
        location: "Lahore",
        workMode: "On-site",
        skills: ["Selenium", "JavaScript", "Test Planning"],
        vacancies: 2,
        salaryRange: "PKR 85,000 - 105,000 / month",
        deadlineInDays: 19,
        postedDaysAgo: 6,
        status: "active",
        description:
          "Own quality for a portfolio of education products used in blended and remote classrooms.",
        responsibilities:
          "Write Selenium suites, maintain regression plans, and work with product teams on acceptance criteria.",
        requirements:
          "Understanding of test design, experience with Selenium or similar, and attention to detail.",
      },
      {
        slug: "arbisoft-devops-intern",
        title: "DevOps Intern",
        category: "Cloud & Infrastructure",
        type: "Internship",
        location: "Lahore",
        workMode: "Remote",
        skills: ["Docker", "Kubernetes", "GitHub Actions"],
        vacancies: 2,
        salaryRange: "PKR 45,000 / month",
        deadlineInDays: 13,
        postedDaysAgo: 1,
        status: "active",
        description:
          "Learn modern delivery practices while supporting a multi-tenant Kubernetes platform.",
        responsibilities:
          "Maintain CI pipelines, containerize services, and document deployment procedures.",
        requirements:
          "Basic Linux and Git skills, curiosity about cloud infrastructure, and final-year enrollment.",
      },
    ],
  },
  {
    slug: "netsol",
    email: "jobs@netsoltech.com",
    password: DEMO_COMPANY_PASSWORD,
    companyName: "NetSol Technologies",
    contactNumber: "+92 42 111 638 765",
    industry: "FinTech & Banking",
    website: "https://www.netsoltech.com",
    companySize: "1,000 - 5,000 Employees",
    establishedYear: 1996,
    address: "NetSol IT Village, Lahore Ring Road, Lahore, Pakistan",
    location: "Lahore, Pakistan",
    linkedin: "https://www.linkedin.com/company/netsol-technologies",
    github: "https://github.com/netsol-technologies",
    twitter: "https://x.com/netsoltech",
    description:
      "NetSol Technologies provides asset finance and leasing software to banks and financial institutions across 30+ countries.",
    about:
      "Our BIIT hires work on enterprise Java and cloud platforms that power vehicle leasing, equipment finance, and digital lending for global financial institutions.",
    logo: { initials: "NS", background: "#0b4f9c" },
    jobs: [
      {
        slug: "netsol-associate-software-engineer",
        title: "Associate Software Engineer",
        category: "Software Engineering",
        type: "Full-time",
        location: "Lahore",
        workMode: "On-site",
        skills: ["Java", "Spring Boot", "SQL", "REST APIs"],
        vacancies: 4,
        salaryRange: "PKR 95,000 - 120,000 / month",
        deadlineInDays: 23,
        postedDaysAgo: 7,
        status: "active",
        description:
          "Build core modules of our asset finance platform used by banks in Asia, Europe and North America.",
        responsibilities:
          "Implement Spring Boot services, write JPA queries, and support UAT cycles with business analysts.",
        requirements:
          "BS Computer Science, solid Java and OOP fundamentals, and knowledge of relational databases.",
      },
      {
        slug: "netsol-frontend-developer",
        title: "Frontend Developer",
        category: "Frontend Engineering",
        type: "Full-time",
        location: "Lahore",
        workMode: "Hybrid",
        skills: ["Angular", "TypeScript", "RxJS"],
        vacancies: 2,
        salaryRange: "PKR 90,000 - 115,000 / month",
        deadlineInDays: 17,
        postedDaysAgo: 5,
        status: "active",
        description:
          "Deliver responsive banking dashboards with complex forms and data grids.",
        responsibilities:
          "Build Angular components, integrate APIs, and optimize rendering for large datasets.",
        requirements:
          "Strong TypeScript, Angular experience, and an understanding of reactive programming.",
      },
      {
        slug: "netsol-business-analyst",
        title: "Business Analyst",
        category: "Business Analysis",
        type: "Full-time",
        location: "Lahore",
        workMode: "On-site",
        skills: ["SQL", "Excel", "Jira", "Requirements Gathering"],
        vacancies: 2,
        salaryRange: "PKR 80,000 - 100,000 / month",
        deadlineInDays: 26,
        postedDaysAgo: 9,
        status: "active",
        description:
          "Translate leasing business requirements into clear specifications for engineering teams.",
        responsibilities:
          "Gather requirements, write user stories, analyze data in SQL, and support sprint planning.",
        requirements:
          "BBA or computing degree, strong communication, and analytical mindset.",
      },
      {
        slug: "netsol-cloud-engineer",
        title: "Cloud Engineer",
        category: "Cloud & Infrastructure",
        type: "Full-time",
        location: "Lahore",
        workMode: "Hybrid",
        skills: ["Azure", "Terraform", "Linux", "Docker"],
        vacancies: 2,
        salaryRange: "PKR 110,000 - 135,000 / month",
        deadlineInDays: 28,
        postedDaysAgo: 12,
        status: "active",
        description:
          "Operate and automate the Azure estate that hosts our multi-tenant finance platform.",
        responsibilities:
          "Manage Azure resources with Terraform, improve observability, and automate deployments.",
        requirements:
          "Linux fundamentals, IaC experience, and an Azure or equivalent cloud certification.",
      },
      {
        slug: "netsol-qa-analyst-intern",
        title: "QA Analyst Intern",
        category: "Quality Engineering",
        type: "Internship",
        location: "Lahore",
        workMode: "On-site",
        skills: ["Manual Testing", "Postman", "SQL"],
        vacancies: 3,
        salaryRange: "PKR 35,000 / month",
        deadlineInDays: 11,
        postedDaysAgo: 2,
        status: "active",
        description:
          "Learn enterprise QA practices while testing leasing workflows and API integrations.",
        responsibilities:
          "Execute test cases, log defects, and validate API responses in Postman.",
        requirements:
          "Final-year student with attention to detail and basic SQL knowledge.",
      },
      {
        slug: "netsol-data-analyst",
        title: "Data Analyst",
        category: "Data & Analytics",
        type: "Full-time",
        location: "Lahore",
        workMode: "On-site",
        skills: ["Power BI", "SQL", "Python", "Excel"],
        vacancies: 1,
        salaryRange: "PKR 85,000 - 105,000 / month",
        deadlineInDays: 15,
        postedDaysAgo: 4,
        status: "active",
        description:
          "Support portfolio reporting and risk analytics for finance clients.",
        responsibilities:
          "Build Power BI dashboards, write SQL models, and automate reporting with Python.",
        requirements:
          "Data-focused degree, strong SQL, and a portfolio dashboard you can present.",
      },
    ],
  },
  {
    slug: "curemd",
    email: "talent@curemd.com",
    password: DEMO_COMPANY_PASSWORD,
    companyName: "CureMD",
    contactNumber: "+92 51 111 287 362",
    industry: "Engineering & Manufacturing",
    website: "https://www.curemd.com",
    companySize: "1,000 - 5,000 Employees",
    establishedYear: 1997,
    address: "Evacuee Trust Complex, Agha Khan Road, Islamabad, Pakistan",
    location: "Islamabad, Pakistan",
    linkedin: "https://www.linkedin.com/company/curemd",
    github: "https://github.com/curemd",
    twitter: "https://x.com/curemd",
    description:
      "CureMD provides electronic health records, practice management and healthcare analytics software to clinics and hospitals across the United States.",
    about:
      "Our engineering teams at BIIT work on cloud-native healthcare platforms that process millions of clinical transactions while meeting HIPAA-grade security standards.",
    logo: { initials: "CM", background: "#b4232a" },
    jobs: [
      {
        slug: "curemd-junior-dotnet-developer",
        title: "Junior .NET Developer",
        category: "Software Engineering",
        type: "Full-time",
        location: "Islamabad",
        workMode: "On-site",
        skills: [".NET Core", "C#", "SQL Server", "Entity Framework"],
        vacancies: 3,
        salaryRange: "PKR 90,000 - 115,000 / month",
        deadlineInDays: 21,
        postedDaysAgo: 6,
        status: "active",
        description:
          "Contribute to clinical modules used by thousands of healthcare providers every day.",
        responsibilities:
          "Develop .NET Core features, write EF Core migrations, and resolve production defects.",
        requirements:
          "BS Computer Science, C# fundamentals, and understanding of relational databases.",
      },
      {
        slug: "curemd-ui-ux-design-intern",
        title: "UI/UX Design Intern",
        category: "Product Design",
        type: "Internship",
        location: "Islamabad",
        workMode: "On-site",
        skills: ["Figma", "Prototyping", "Wireframing"],
        vacancies: 2,
        salaryRange: "PKR 40,000 / month",
        deadlineInDays: 12,
        postedDaysAgo: 3,
        status: "active",
        description:
          "Redesign clinical workflows to reduce clicks and improve provider productivity.",
        responsibilities:
          "Create wireframes and prototypes, assist usability sessions, and document design decisions.",
        requirements:
          "Design portfolio, Figma proficiency, and interest in healthcare usability.",
      },
      {
        slug: "curemd-healthcare-data-analyst",
        title: "Healthcare Data Analyst",
        category: "Data & Analytics",
        type: "Full-time",
        location: "Islamabad",
        workMode: "Hybrid",
        skills: ["SQL", "Python", "Tableau", "Statistics"],
        vacancies: 2,
        salaryRange: "PKR 95,000 - 120,000 / month",
        deadlineInDays: 24,
        postedDaysAgo: 8,
        status: "active",
        description:
          "Analyze clinical and revenue-cycle data to help practices improve outcomes and efficiency.",
        responsibilities:
          "Build Tableau dashboards, write SQL analyses, and present findings to product managers.",
        requirements:
          "Data Science or related degree, strong SQL, and statistical reasoning.",
      },
      {
        slug: "curemd-qa-automation-engineer",
        title: "QA Automation Engineer",
        category: "Quality Engineering",
        type: "Full-time",
        location: "Islamabad",
        workMode: "On-site",
        skills: ["Selenium", "C#", "API Testing"],
        vacancies: 2,
        salaryRange: "PKR 85,000 - 110,000 / month",
        deadlineInDays: 18,
        postedDaysAgo: 5,
        status: "active",
        description:
          "Automate regression coverage for clinical documentation and billing modules.",
        responsibilities:
          "Write Selenium and API test suites, maintain CI test jobs, and triage failures.",
        requirements:
          "Test automation experience, C# or Java proficiency, and strong debugging skills.",
      },
      {
        slug: "curemd-devops-engineer",
        title: "DevOps Engineer",
        category: "Cloud & Infrastructure",
        type: "Full-time",
        location: "Islamabad",
        workMode: "Hybrid",
        skills: ["AWS", "Jenkins", "Docker", "Linux"],
        vacancies: 1,
        salaryRange: "PKR 115,000 - 140,000 / month",
        deadlineInDays: 29,
        postedDaysAgo: 13,
        status: "active",
        description:
          "Keep our HIPAA-aligned cloud platform secure, observable and highly available.",
        responsibilities:
          "Maintain Jenkins pipelines, harden AWS environments, and improve deployment automation.",
        requirements:
          "Linux, Docker and CI/CD experience plus a security-first mindset.",
      },
      {
        slug: "curemd-it-support-intern",
        title: "IT Support Intern",
        category: "IT Operations",
        type: "Internship",
        location: "Islamabad",
        workMode: "On-site",
        skills: ["Windows Server", "Networking", "Troubleshooting"],
        vacancies: 2,
        salaryRange: "PKR 35,000 / month",
        deadlineInDays: 10,
        postedDaysAgo: 1,
        status: "active",
        description:
          "Support internal IT operations for a 1,500-seat healthcare technology campus.",
        responsibilities:
          "Troubleshoot hardware and network issues, document resolutions, and assist onboarding.",
        requirements:
          "Final-year student with basic networking and Windows administration knowledge.",
      },
    ],
  },
];

const students = [
  {
    email: process.env.DEMO_STUDENT_EMAIL || "ayesha.khan@biit.edu.pk",
    password: DEMO_STUDENT_PASSWORD,
    fullName: "Ayesha Khan",
    phone: "+92 312 555 0194",
    university: "Barani Institute of Information Technology (BIIT)",
    degreeProgram: "BS Software Engineering",
    currentSemester: "8th Semester",
    graduationYear: 2027,
    city: "Rawalpindi",
    registrationNo: "22-ARID-4102",
    cgpa: 3.78,
    careerObjective:
      "Final-year software engineering student seeking a frontend engineering role where I can build accessible, high-performance web applications and grow into a product-focused engineer.",
    skills: "React, TypeScript, Node.js, Tailwind CSS, Git, REST APIs",
    experience:
      "Frontend intern at a local startup building React dashboards; led the university ACM web team; built a campus event platform used by 1,200 students.",
    linkedin: "https://www.linkedin.com/in/ayesha-khan-biit",
    github: "https://github.com/ayesha-khan-dev",
    photo: { initials: "AK", background: "#6d28d9" },
    cvName: "Ayesha-Khan-CV.pdf",
  },
  {
    email: "hamza.tariq@biit.edu.pk",
    password: DEMO_STUDENT_PASSWORD,
    fullName: "Hamza Tariq",
    phone: "+92 333 777 4421",
    university: "Barani Institute of Information Technology (BIIT)",
    degreeProgram: "BS Computer Science",
    currentSemester: "8th Semester",
    graduationYear: 2026,
    city: "Islamabad",
    registrationNo: "22-ARID-4098",
    cgpa: 3.52,
    careerObjective:
      "Backend-focused computer science graduate looking for .NET or Java roles where I can apply my API development and database skills to enterprise systems.",
    skills: ".NET, C#, ASP.NET Core, SQL Server, Azure, Entity Framework",
    experience:
      "Backend intern at a fintech company maintaining ASP.NET Core services; built a library management system as a final-year project; solved 300+ problems on LeetCode.",
    linkedin: "https://www.linkedin.com/in/hamza-tariq-biit",
    github: "https://github.com/hamza-tariq-dev",
    photo: { initials: "HT", background: "#0f766e" },
    cvName: "Hamza-Tariq-CV.pdf",
  },
  {
    email: "zainab.noor@biit.edu.pk",
    password: DEMO_STUDENT_PASSWORD,
    fullName: "Zainab Noor",
    phone: "+92 345 220 1188",
    university: "Barani Institute of Information Technology (BIIT)",
    degreeProgram: "BS Artificial Intelligence",
    currentSemester: "6th Semester",
    graduationYear: 2028,
    city: "Rawalpindi",
    registrationNo: "24-ARID-1187",
    cgpa: 3.91,
    careerObjective:
      "AI undergraduate passionate about machine learning and data engineering, seeking an internship where I can build production data pipelines and applied ML models.",
    skills: "Python, TensorFlow, Pandas, SQL, Data Visualization, Git",
    experience:
      "Research assistant in the BIIT AI lab; built a crop-disease classifier with 94% accuracy; interned with a data analytics startup on ETL scripts.",
    linkedin: "https://www.linkedin.com/in/zainab-noor-ai",
    github: "https://github.com/zainab-noor-ai",
    photo: { initials: "ZN", background: "#be185d" },
    cvName: "Zainab-Noor-CV.pdf",
  },
  {
    email: "bilal.ahmed@biit.edu.pk",
    password: DEMO_STUDENT_PASSWORD,
    fullName: "Bilal Ahmed",
    phone: "+92 300 664 9902",
    university: "Barani Institute of Information Technology (BIIT)",
    degreeProgram: "BS Data Science",
    currentSemester: "7th Semester",
    graduationYear: 2027,
    city: "Islamabad",
    registrationNo: "23-ARID-2264",
    cgpa: 3.64,
    careerObjective:
      "Data science student seeking a business or data analyst role where I can turn messy operational data into clear, actionable dashboards.",
    skills: "SQL, Python, Power BI, Excel, Data Modeling, Statistics",
    experience:
      "Data analyst intern at a retail group building Power BI dashboards; led a student analytics club project on enrollment trends; freelance dashboard work for two SMEs.",
    linkedin: "https://www.linkedin.com/in/bilal-ahmed-data",
    github: "https://github.com/bilal-ahmed-data",
    photo: { initials: "BA", background: "#b45309" },
    cvName: "Bilal-Ahmed-CV.pdf",
  },
];

const applicationPlan = [
  { student: "ayesha.khan@biit.edu.pk", job: "systems-frontend-react-developer", status: "Shortlisted", daysAgo: 5 },
  { student: "ayesha.khan@biit.edu.pk", job: "systems-qa-automation-intern", status: "Interview Scheduled", daysAgo: 4 },
  { student: "ayesha.khan@biit.edu.pk", job: "arbisoft-junior-full-stack-developer", status: "Under Review", daysAgo: 2 },
  { student: "ayesha.khan@biit.edu.pk", job: "curemd-ui-ux-design-intern", status: "Accepted", daysAgo: 9 },
  { student: "hamza.tariq@biit.edu.pk", job: "systems-junior-software-engineer", status: "Shortlisted", daysAgo: 6 },
  { student: "hamza.tariq@biit.edu.pk", job: "netsol-associate-software-engineer", status: "Interview Scheduled", daysAgo: 5 },
  { student: "hamza.tariq@biit.edu.pk", job: "systems-dotnet-backend-intern", status: "Under Review", daysAgo: 3 },
  { student: "hamza.tariq@biit.edu.pk", job: "curemd-junior-dotnet-developer", status: "Rejected", daysAgo: 8 },
  { student: "zainab.noor@biit.edu.pk", job: "arbisoft-data-engineer", status: "Interview Scheduled", daysAgo: 4 },
  { student: "zainab.noor@biit.edu.pk", job: "netsol-data-analyst", status: "Shortlisted", daysAgo: 3 },
  { student: "zainab.noor@biit.edu.pk", job: "curemd-healthcare-data-analyst", status: "Under Review", daysAgo: 2 },
  { student: "zainab.noor@biit.edu.pk", job: "arbisoft-react-native-intern", status: "Rejected", daysAgo: 7 },
  { student: "bilal.ahmed@biit.edu.pk", job: "netsol-business-analyst", status: "Under Review", daysAgo: 3 },
  { student: "bilal.ahmed@biit.edu.pk", job: "netsol-data-analyst", status: "Accepted", daysAgo: 10 },
  { student: "bilal.ahmed@biit.edu.pk", job: "systems-associate-data-analyst", status: "Interview Scheduled", daysAgo: 5 },
  { student: "bilal.ahmed@biit.edu.pk", job: "arbisoft-qa-engineer", status: "Shortlisted", daysAgo: 6 },
];

const interviewPlan = [
  {
    id: "interview-ayesha-systems-qa-automation-intern",
    student: "ayesha.khan@biit.edu.pk",
    job: "systems-qa-automation-intern",
    mode: "Online",
    location: "https://meet.google.com/biit-qa-intern",
    notes: "Panel: QA Lead and Engineering Manager. Expect a short automation exercise.",
    daysFromNow: 5,
    time: "10:30",
    status: "Scheduled",
  },
  {
    id: "interview-hamza-netsol-associate-software-engineer",
    student: "hamza.tariq@biit.edu.pk",
    job: "netsol-associate-software-engineer",
    mode: "In-person",
    location: "BIIT Hall B, Islamabad Campus",
    notes: "Technical interview with Java team; bring your laptop and a government ID.",
    daysFromNow: 7,
    time: "14:00",
    status: "Scheduled",
  },
  {
    id: "interview-zainab-arbisoft-data-engineer",
    student: "zainab.noor@biit.edu.pk",
    job: "arbisoft-data-engineer",
    mode: "Online",
    location: "https://meet.google.com/arbisoft-data",
    notes: "Focus on SQL and Python pipeline design.",
    daysFromNow: 3,
    time: "11:00",
    status: "Scheduled",
  },
  {
    id: "interview-bilal-systems-associate-data-analyst",
    student: "bilal.ahmed@biit.edu.pk",
    job: "systems-associate-data-analyst",
    mode: "In-person",
    location: "BIIT Booth 4, Job Fair Hall",
    notes: "Dashboard walkthrough expected; bring two printed copies of your CV.",
    daysFromNow: 10,
    time: "09:30",
    status: "Scheduled",
  },
  {
    id: "interview-ayesha-systems-frontend-react-developer",
    student: "ayesha.khan@biit.edu.pk",
    job: "systems-frontend-react-developer",
    mode: "Online",
    location: "https://meet.google.com/biit-frontend",
    notes: "Completed technical screen; feedback pending with hiring manager.",
    daysFromNow: -3,
    time: "15:00",
    status: "Completed",
  },
  {
    id: "interview-hamza-curemd-junior-dotnet-developer",
    student: "hamza.tariq@biit.edu.pk",
    job: "curemd-junior-dotnet-developer",
    mode: "In-person",
    location: "CureMD Islamabad Office",
    notes: "Cancelled by the hiring team after the role was filled internally.",
    daysFromNow: -2,
    time: "12:00",
    status: "Cancelled",
  },
];

async function main() {
  const adminEmail = (process.env.ADMIN_EMAIL || "admin@biit.edu.pk").toLowerCase();
  const adminPassword = requireEnv("ADMIN_PASSWORD");

  const admin = await upsertUser({
    email: adminEmail,
    role: "admin",
    password: adminPassword,
    avatarUrl: svgAvatar("AD", "#001539"),
    name: "Dr. Sarah Ahmed",
    phone: "+92 51 924 0000",
    address: "Barani Institute of Information Technology, Rawalpindi, Pakistan",
  });

  const companyRecords = new Map();
  const jobRecords = new Map();
  for (const company of companies) {
    const user = await upsertUser({
      email: company.email,
      role: "company",
      password: company.password,
    });
    const profile = await upsertCompanyProfile(user, {
      ...company,
      logoUrl: svgLogo(company.logo.initials, company.logo.background),
    });
    companyRecords.set(company.slug, { user, profile });
    for (const job of company.jobs) {
      const record = await upsertJob(profile, job);
      jobRecords.set(job.slug, { job: record, company });
    }
  }

  const studentRecords = new Map();
  for (const student of students) {
    const user = await upsertUser({
      email: student.email,
      role: "student",
      password: student.password,
    });
    const profile = await upsertStudentProfile(user, {
      ...student,
      photoUrl: svgAvatar(student.photo.initials, student.photo.background),
    });
    studentRecords.set(student.email, { user, profile });
  }

  const applicationRecords = new Map();
  for (const entry of applicationPlan) {
    const student = studentRecords.get(entry.student);
    const jobEntry = jobRecords.get(entry.job);
    if (!student || !jobEntry) continue;
    const application = await upsertApplication(
      student.profile,
      jobEntry.job,
      entry.status,
      entry.daysAgo,
    );
    applicationRecords.set(`${entry.student}|${entry.job}`, application);
  }

  for (const entry of interviewPlan) {
    const student = studentRecords.get(entry.student);
    const jobEntry = jobRecords.get(entry.job);
    if (!student || !jobEntry) continue;
    const application = applicationRecords.get(`${entry.student}|${entry.job}`) ?? null;
    const scheduledAt = at(isoDate(daysFromNow(entry.daysFromNow)), entry.time);
    await upsertInterview({
      id: entry.id,
      studentProfile: student.profile,
      job: jobEntry.job,
      companyProfile: companyRecords.get(jobEntry.company.slug).profile,
      application,
      mode: entry.mode,
      location: entry.location,
      notes: entry.notes,
      scheduledAt,
      status: entry.status,
    });
  }

  for (const entry of applicationPlan) {
    const student = studentRecords.get(entry.student);
    const jobEntry = jobRecords.get(entry.job);
    if (!student || !jobEntry) continue;
    const application = applicationRecords.get(`${entry.student}|${entry.job}`);
    if (entry.status === "Interview Scheduled") {
      await ensureNotification(
        student.user.id,
        `Interview scheduled for ${jobEntry.job.title}`,
        `${jobEntry.company.companyName} has scheduled an interview for ${jobEntry.job.title}. Check your Interviews page for details.`,
        "event_available",
        application?.id ?? null,
      );
    } else if (entry.status === "Accepted") {
      await ensureNotification(
        student.user.id,
        `Offer received for ${jobEntry.job.title}`,
        `Congratulations! ${jobEntry.company.companyName} accepted your application for ${jobEntry.job.title}.`,
        "verified",
        application?.id ?? null,
      );
    } else if (entry.status === "Shortlisted") {
      await ensureNotification(
        student.user.id,
        `Shortlisted for ${jobEntry.job.title}`,
        `${jobEntry.company.companyName} shortlisted your application for ${jobEntry.job.title}.`,
        "star",
        application?.id ?? null,
      );
    }
    const companyUser = companyRecords.get(jobEntry.company.slug)?.user;
    if (companyUser && entry.status !== "Under Review") {
      await ensureNotification(
        companyUser.id,
        `Application update: ${jobEntry.job.title}`,
        `${student.profile.fullName}'s application for ${jobEntry.job.title} is marked ${entry.status}.`,
        "fact_check",
        application?.id ?? null,
      );
    }
  }

  for (const company of companies) {
    const record = companyRecords.get(company.slug);
    await ensureNotification(
      record.user.id,
      "Welcome to BIIT Job Fair 2026",
      `${company.companyName} is confirmed for the Spring 2026 BIIT Job Fair. Post roles and review applicants from your dashboard.`,
      "campaign",
    );
  }

  const [userCount, studentCount, companyCount, jobCount, applicationCount, interviewCount, notificationCount] =
    await withRetry(async () => {
      const counts = [];
      counts.push(await prisma.user.count());
      counts.push(await prisma.studentProfile.count());
      counts.push(await prisma.companyProfile.count());
      counts.push(await prisma.job.count());
      counts.push(await prisma.application.count());
      counts.push(await prisma.interview.count());
      counts.push(await prisma.notification.count());
      return counts;
    });

  console.log("Seed complete.");
  console.log(`Admin: ${admin.email}`);
  console.log(`Users: ${userCount} | Students: ${studentCount} | Companies: ${companyCount}`);
  console.log(`Jobs: ${jobCount} | Applications: ${applicationCount} | Interviews: ${interviewCount} | Notifications: ${notificationCount}`);
  console.log("Demo accounts (passwords are the ones set in ADMIN_PASSWORD, DEMO_STUDENT_PASSWORD and DEMO_COMPANY_PASSWORD):");
  console.log(`  admin    ${adminEmail}`);
  for (const student of students) {
    console.log(`  student  ${student.email}`);
  }
  for (const company of companies) {
    console.log(`  company  ${company.email}`);
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
