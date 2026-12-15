import { requireRole, unauthorized } from "@/lib/auth";
import { getPrisma } from "@/lib/database";
import { isEmail, jsonError, readJson, optionalText } from "@/lib/api-helpers";
import { hashPassword, verifyPassword } from "@/lib/password";

export async function GET() {
  const admin = await requireRole("admin");
  if (!admin) return unauthorized();

  const user = await getPrisma().user.findUnique({
    where: { id: admin.id },
    select: {
      id: true,
      email: true,
      name: true,
      phone: true,
      address: true,
      avatarUrl: true,
      createdAt: true,
    },
  });
  if (!user) return unauthorized();

  return Response.json({
    ok: true,
    profile: {
      id: user.id,
      email: user.email,
      name: user.name ?? "",
      phone: user.phone ?? "",
      address: user.address ?? "",
      avatarUrl: user.avatarUrl,
      createdAt: user.createdAt.toISOString(),
    },
  });
}

export async function PATCH(request: Request) {
  const admin = await requireRole("admin");
  if (!admin) return unauthorized();

  const body = await readJson(request);
  if (!body) return jsonError(400, "Invalid request body.");

  const data: Record<string, unknown> = {};

  if (body.email !== undefined) {
    const email = optionalText(body.email, 254);
    if (!email || !isEmail(email)) return jsonError(400, "Enter a valid email address.");
    data.email = email.toLowerCase();
  }
  if (body.name !== undefined) data.name = optionalText(body.name, 160);
  if (body.phone !== undefined) data.phone = optionalText(body.phone, 40);
  if (body.address !== undefined) data.address = optionalText(body.address, 2000);
  if (body.avatarUrl !== undefined) {
    if (body.avatarUrl === null || body.avatarUrl === "") {
      data.avatarUrl = null;
    } else if (
      typeof body.avatarUrl === "string" &&
      body.avatarUrl.startsWith("data:image/") &&
      body.avatarUrl.length < 2_000_000
    ) {
      data.avatarUrl = body.avatarUrl;
    } else {
      return jsonError(400, "Upload a valid image file smaller than 2 MB.");
    }
  }

  if (body.newPassword !== undefined) {
    const currentPassword = optionalText(body.currentPassword, 200) ?? "";
    const newPassword = optionalText(body.newPassword, 200) ?? "";
    if (newPassword.length < 8) {
      return jsonError(400, "New password must be at least 8 characters.");
    }
    const user = await getPrisma().user.findUnique({
      where: { id: admin.id },
      select: { passwordHash: true },
    });
    if (!user || !(await verifyPassword(currentPassword, user.passwordHash))) {
      return jsonError(400, "Your current password is incorrect.");
    }
    data.passwordHash = await hashPassword(newPassword);
  }

  if (Object.keys(data).length === 0) return jsonError(400, "Nothing to update.");

  try {
    await getPrisma().user.update({ where: { id: admin.id }, data });
    return Response.json({ ok: true, message: "Admin profile updated." });
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") {
      return jsonError(409, "That email is already in use.");
    }
    return jsonError(500, "Could not update the admin profile.");
  }
}
