import { currentCompanyProfile } from "@/lib/company-api";
import { unauthorized } from "@/lib/auth";
import { getPrisma } from "@/lib/database";
import { jsonError, readJson } from "@/lib/api-helpers";
import { validateCompanyProfile, type CompanyProfileData } from "@/lib/profile-types";

function toData(profile: NonNullable<Awaited<ReturnType<typeof currentCompanyProfile>>>): CompanyProfileData {
  return {
    companyName: profile.companyName,
    officialEmail: profile.officialEmail,
    contactNumber: profile.contactNumber,
    industry: profile.industry,
    website: profile.website,
    companySize: profile.companySize,
    establishedYear: profile.establishedYear,
    address: profile.address,
    description: profile.description,
    location: profile.location,
    linkedin: profile.linkedin,
    github: profile.github,
    twitter: profile.twitter,
    about: profile.about,
    logoUrl: profile.logoUrl,
  };
}

export async function GET() {
  const profile = await currentCompanyProfile();
  if (!profile) return unauthorized();
  return Response.json({ ok: true, profile: toData(profile) });
}

export async function PATCH(request: Request) {
  const profile = await currentCompanyProfile();
  if (!profile) return unauthorized();

  const body = await readJson(request);
  if (!body) return jsonError(400, "Invalid request body.");
  const input = { ...toData(profile), ...body } as CompanyProfileData;
  const error = validateCompanyProfile(input);
  if (error) return jsonError(400, error);

  try {
    await getPrisma().companyProfile.update({
      where: { id: profile.id },
      data: {
        companyName: input.companyName.trim(),
        officialEmail: input.officialEmail.trim().toLowerCase(),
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
      },
    });
    return Response.json({ ok: true, message: "Company profile updated." });
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") {
      return jsonError(409, "That email is already in use.");
    }
    return jsonError(500, "Could not update the company profile.");
  }
}
