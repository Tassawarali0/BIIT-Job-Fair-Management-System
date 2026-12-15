import { requireRole, unauthorized } from "@/lib/auth";
import { currentStudentProfile } from "@/lib/student-api";
import { getPrisma } from "@/lib/database";
import { jsonError, readJson } from "@/lib/api-helpers";

const MAX_CV_BYTES = 5 * 1024 * 1024;
const PDF_DATA_URL_PREFIX = "data:application/pdf;base64,";
const DATA_URL_PATTERN = /^data:([^;,]*);base64,([\s\S]*)$/;
const BASE64_PATTERN = /^[A-Za-z0-9+/]*={0,2}$/;
const PDF_MAGIC = "%PDF-";

function safeFileName(value: unknown): string {
  if (typeof value !== "string") return "resume.pdf";
  const name = value.trim().replace(/[\\/:*?"<>|]+/g, "-").slice(0, 120);
  if (!name) return "resume.pdf";
  return /\.pdf$/i.test(name) ? name : `${name}.pdf`;
}

export async function POST(request: Request) {
  const user = await requireRole("student");
  if (!user) return unauthorized();

  const profile = await currentStudentProfile();
  if (!profile) return jsonError(404, "Student profile not found.");

  const body = await readJson(request);
  if (!body) return jsonError(400, "Invalid request body.");

  const cvDataUrl = typeof body.cvDataUrl === "string" ? body.cvDataUrl : "";
  if (!cvDataUrl) return jsonError(400, "CV data URL is required.");

  const match = DATA_URL_PATTERN.exec(cvDataUrl);
  if (!match) return jsonError(400, "The CV must be a PDF file.");
  const mime = match[1].toLowerCase();
  const base64 = match[2].replace(/\s+/g, "");

  // Browsers do not always report a MIME type for PDFs (common on Windows),
  // so accept a missing or generic type only if the content is really a PDF.
  if (mime && mime !== "application/pdf" && mime !== "application/octet-stream") {
    return jsonError(400, "The CV must be a PDF file.");
  }
  if (!base64) return jsonError(400, "The uploaded CV file is empty.");
  if (!BASE64_PATTERN.test(base64)) {
    return jsonError(400, "The uploaded CV file is not valid base64 data.");
  }

  // Reject oversized payloads before decoding so a huge request cannot
  // allocate an enormous buffer.
  const maxEncodedLength = Math.ceil(MAX_CV_BYTES / 3) * 4;
  if (base64.length > maxEncodedLength) {
    return jsonError(400, "The CV must be 5 MB or smaller.");
  }

  const bytes = Buffer.from(base64, "base64");
  if (bytes.length === 0) return jsonError(400, "The uploaded CV file is empty.");
  if (bytes.length > MAX_CV_BYTES) {
    return jsonError(400, "The CV must be 5 MB or smaller.");
  }
  if (bytes.subarray(0, 1024).indexOf(PDF_MAGIC) === -1) {
    return jsonError(400, "The CV must be a PDF file.");
  }

  // Store a canonical data URL so every consumer (profile preview, admin and
  // company CV downloads) can decode it regardless of the browser's MIME type.
  const normalizedDataUrl = PDF_DATA_URL_PREFIX + base64;

  try {
    const prisma = getPrisma();
    const saved = await prisma.studentProfile.update({
      where: { id: profile.id },
      data: {
        cvDataUrl: normalizedDataUrl,
        cvName: safeFileName(body.cvName),
        cvSize: bytes.length,
        cvUploadedAt: new Date(),
      },
    });
    return Response.json({
      ok: true,
      message: profile.cvDataUrl ? "CV replaced successfully." : "CV uploaded successfully.",
      cvName: saved.cvName,
      cvSize: saved.cvSize,
      cvUploadedAt: saved.cvUploadedAt,
    });
  } catch {
    return jsonError(500, "Could not upload the CV.");
  }
}
