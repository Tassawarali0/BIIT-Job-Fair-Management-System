import {
  databaseNotConfiguredMessage,
  describeDatabaseError,
  getPrisma,
  isDatabaseConfigured,
} from "@/lib/database";
import { getCurrentUser } from "@/lib/auth";
import {
  validateCompanyProfile,
  type ActionResult,
  type CompanyProfileData,
} from "@/lib/profile-types";

export const defaultCompanyProfile: CompanyProfileData = {
  companyName: "",
  officialEmail: "talent@systemsltd.com",
  contactNumber: "+92 51 111 797 836",
  industry: "Information Technology & Software Services",
  website: "https://www.systemsltd.com",
  companySize: "5,000+ Employees",
  establishedYear: 1977,
  address: "Plot 21, Sector I-9/3, Industrial Area, Islamabad, Pakistan",
  description:
    "Pakistan's leading global technology and business process outsourcing company, delivering enterprise software engineering, cloud modernization, and data analytics solutions across North America, Europe, and the Middle East.",
  location: "Islamabad, Pakistan",
  linkedin: "https://www.linkedin.com/company/systemsltd",
  github: "https://github.com/systemsltd-engineering",
  twitter: "https://x.com/systemsltd",
  about:
    "At Systems Limited, we invest heavily in emerging tech talent through our structured Graduate Trainee and Summer Internship programs at BIIT. Fresh graduates join cross-functional engineering squads working on full-stack web applications, AI-driven analytics, and enterprise cloud platforms with dedicated mentorship.",
  logoUrl: null,
};

const emptyCompanyProfile: CompanyProfileData = {
  companyName: "",
  officialEmail: "",
  contactNumber: "",
  industry: "",
  website: "",
  companySize: "",
  establishedYear: new Date().getFullYear(),
  address: "",
  description: "",
  location: "",
  linkedin: "",
  github: "",
  twitter: "",
  about: "",
  logoUrl: null,
};

export async function getCompanyProfile(): Promise<{
  profile: CompanyProfileData;
  preview: boolean;
}> {
  if (!isDatabaseConfigured()) {
    return { profile: defaultCompanyProfile, preview: true };
  }

  const user = await getCurrentUser();
  if (!user || user.role !== "company") {
    return { profile: emptyCompanyProfile, preview: false };
  }

  const record = await getPrisma().companyProfile.findUnique({
    where: { userId: user.id },
  });

  if (!record) {
    // Authenticated company without a saved profile yet: keep the form empty
    // but prefill the identity we know from the account record.
    return {
      profile: { ...emptyCompanyProfile, officialEmail: user.email },
      preview: false,
    };
  }

  return {
    preview: false,
    profile: {
      companyName: record.companyName,
      officialEmail: record.officialEmail,
      contactNumber: record.contactNumber,
      industry: record.industry,
      website: record.website,
      companySize: record.companySize,
      establishedYear: record.establishedYear,
      address: record.address,
      description: record.description,
      location: record.location,
      linkedin: record.linkedin,
      github: record.github,
      twitter: record.twitter,
      about: record.about,
      logoUrl: record.logoUrl,
    },
  };
}

export async function saveCompanyProfile(
  input: CompanyProfileData,
): Promise<ActionResult> {
  const validationError = validateCompanyProfile(input);
  if (validationError) {
    return { ok: false, message: validationError };
  }

  if (!isDatabaseConfigured()) {
    return { ok: false, message: databaseNotConfiguredMessage() };
  }

  const data = {
    companyName: input.companyName.trim(),
    officialEmail: input.officialEmail.trim(),
    contactNumber: input.contactNumber.trim(),
    industry: input.industry.trim(),
    website: input.website.trim(),
    companySize: input.companySize.trim(),
    establishedYear: input.establishedYear,
    address: input.address.trim(),
    description: input.description.trim(),
    location: input.location.trim(),
    linkedin: input.linkedin.trim(),
    github: input.github.trim(),
    twitter: input.twitter.trim(),
    about: input.about.trim(),
    logoUrl: input.logoUrl,
  };

  const user = await getCurrentUser();
  if (!user || user.role !== "company") {
    return { ok: false, message: "Please sign in as a company to save your profile." };
  }

  try {
    await getPrisma().companyProfile.update({
      where: { userId: user.id },
      data,
    });
  } catch (error) {
    return { ok: false, message: describeDatabaseError(error) };
  }

  return { ok: true, message: "Company profile saved to the database." };
}
