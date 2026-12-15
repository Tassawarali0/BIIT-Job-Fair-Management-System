import { getPrisma } from "@/lib/database";
import { verifyPassword } from "@/lib/password";
import { setAuthSession } from "@/lib/role-session";
import { logAdminActivity } from "@/lib/admin-activity";
import { isEmail, isRole, jsonError, readJson, text } from "@/lib/api-helpers";

export async function POST(request: Request) {
  const body = await readJson(request);
  if (!body) return jsonError(400, "Invalid request body.");

  const role = body.role;
  const emailValue = text(body.email, "email", 254);
  const password = typeof body.password === "string" ? body.password : "";

  if (!isRole(role) || !emailValue || !isEmail(emailValue) || !password) {
    return jsonError(400, "Valid role, email and password are required.");
  }

  try {
    const user = await getPrisma().user.findUnique({ where: { email: emailValue.toLowerCase() } });
    if (!user || user.status !== "active" || user.role !== role) {
      return jsonError(401, "Invalid email or password.");
    }
    if (!(await verifyPassword(password, user.passwordHash))) {
      return jsonError(401, "Invalid email or password.");
    }

    await setAuthSession({ role: user.role as "admin" | "student" | "company", userId: user.id });
    if (user.role === "admin") {
      await logAdminActivity({ adminId: user.id, action: "Admin signed in" });
    }

    return Response.json({
      ok: true,
      user: { id: user.id, email: user.email, role: user.role },
    });
  } catch {
    return jsonError(500, "Sign in failed. Please try again.");
  }
}
