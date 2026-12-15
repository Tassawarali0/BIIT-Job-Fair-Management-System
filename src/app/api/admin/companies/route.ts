import { requireRole, unauthorized } from "@/lib/auth";
import { getPrisma } from "@/lib/database";
import { jsonError, readJson, text } from "@/lib/api-helpers";
import { logAdminActivity } from "@/lib/admin-activity";

export async function GET() {
  const admin = await requireRole("admin");
  if (!admin) return unauthorized();

  try {
    const records = await getPrisma().companyProfile.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { email: true, status: true, createdAt: true } },
        _count: { select: { jobs: true } },
      },
    });
    return Response.json({
      ok: true,
      companies: records.map((record) => ({
        id: record.id,
        userId: record.userId,
        companyName: record.companyName,
        officialEmail: record.officialEmail,
        contactNumber: record.contactNumber,
        industry: record.industry,
        location: record.location,
        website: record.website,
        companySize: record.companySize,
        establishedYear: record.establishedYear,
        description: record.description,
        about: record.about,
        logoUrl: record.logoUrl,
        status: record.user?.status ?? "active",
        jobs: record._count.jobs,
        createdAt: record.createdAt.toISOString(),
      })),
    });
  } catch {
    return jsonError(500, "Could not load companies.");
  }
}

export async function PATCH(request: Request) {
  const admin = await requireRole("admin");
  if (!admin) return unauthorized();

  const body = await readJson(request);
  const id = text(body?.id, "id", 100);
  const status = text(body?.status, "status", 20);
  if (!id || !status || !["active", "suspended"].includes(status)) {
    return jsonError(400, "A valid company id and status are required.");
  }

  try {
    const company = await getPrisma().companyProfile.findUnique({ where: { id } });
    if (!company?.userId) return jsonError(404, "Company not found.");
    await getPrisma().user.update({ where: { id: company.userId }, data: { status } });
    await logAdminActivity({
      adminId: admin.id,
      action: `Company status changed to ${status}`,
      targetType: "company",
      targetId: id,
    });
    return Response.json({ ok: true });
  } catch {
    return jsonError(500, "Could not update the company.");
  }
}

export async function DELETE(request: Request) {
  const admin = await requireRole("admin");
  if (!admin) return unauthorized();

  const body = await readJson(request);
  const id = text(body?.id, "id", 100);
  if (!id) return jsonError(400, "Company id is required.");

  try {
    const company = await getPrisma().companyProfile.findUnique({ where: { id } });
    if (!company) return jsonError(404, "Company not found.");
    const prisma = getPrisma();
    await prisma.$transaction([
      prisma.job.deleteMany({ where: { companyId: id } }),
      prisma.companyProfile.delete({ where: { id } }),
      ...(company.userId ? [prisma.user.delete({ where: { id: company.userId } })] : []),
    ]);
    await logAdminActivity({
      adminId: admin.id,
      action: "Company deleted",
      targetType: "company",
      targetId: id,
    });
    return Response.json({ ok: true });
  } catch {
    return jsonError(500, "Could not delete the company.");
  }
}
