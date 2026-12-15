import { listInterviews, createInterview, setInterviewStatus, updateInterview, type InterviewInput } from "@/lib/company-store";
import { requireRole, unauthorized } from "@/lib/auth";
import { jsonError, readJson, text } from "@/lib/api-helpers";

export async function GET() {
  const interviews = await listInterviews();
  if (!interviews.length && !(await requireRole("company"))) return unauthorized();
  return Response.json({ ok: true, interviews });
}

function toInput(body: Record<string, unknown>): InterviewInput | null {
  const studentName = text(body.studentName, "studentName", 160);
  const jobTitle = text(body.jobTitle, "jobTitle", 200);
  const date = text(body.date, "date", 20);
  const time = text(body.time, "time", 10);
  const type = text(body.type, "type", 20);
  const location = text(body.location, "location", 500);
  if (!studentName || !jobTitle || !date || !time || !type || !location) return null;
  if (type !== "Online" && type !== "In-person") return null;
  return {
    studentName,
    jobTitle,
    date,
    time,
    type,
    location,
    notes: typeof body.notes === "string" ? body.notes.slice(0, 4000) : "",
  };
}

export async function POST(request: Request) {
  if (!(await requireRole("company"))) return unauthorized();

  const body = await readJson(request);
  const input = body ? toInput(body) : null;
  if (!input) return jsonError(400, "Complete all required interview fields.");

  try {
    const interview = await createInterview(input);
    return Response.json({ ok: true, interview }, { status: 201 });
  } catch (error) {
    return jsonError(400, error instanceof Error ? error.message : "Could not schedule interview.");
  }
}

export async function PATCH(request: Request) {
  if (!(await requireRole("company"))) return unauthorized();

  const body = await readJson(request);
  const id = text(body?.id, "id", 100);
  if (!id) return jsonError(400, "Interview id is required.");

  try {
    if (body?.status) {
      const status = String(body.status);
      if (!["Scheduled", "Completed", "Cancelled"].includes(status)) {
        return jsonError(400, "Invalid interview status.");
      }
      const updated = await setInterviewStatus(id, status as "Scheduled" | "Completed" | "Cancelled");
      if (!updated) return jsonError(404, "Interview not found.");
      return Response.json({ ok: true });
    }

    const input = toInput(body ?? {});
    if (!input) return jsonError(400, "Complete all required interview fields.");
    const updated = await updateInterview(id, input);
    if (!updated) return jsonError(404, "Interview not found.");
    return Response.json({ ok: true, interview: updated });
  } catch (error) {
    return jsonError(400, error instanceof Error ? error.message : "Could not update interview.");
  }
}

export async function DELETE(request: Request) {
  if (!(await requireRole("company"))) return unauthorized();

  const body = await readJson(request);
  const id = text(body?.id, "id", 100);
  if (!id) return jsonError(400, "Interview id is required.");

  try {
    const updated = await setInterviewStatus(id, "Cancelled");
    if (!updated) return jsonError(404, "Interview not found.");
    return Response.json({ ok: true });
  } catch {
    return jsonError(500, "Could not cancel the interview.");
  }
}
