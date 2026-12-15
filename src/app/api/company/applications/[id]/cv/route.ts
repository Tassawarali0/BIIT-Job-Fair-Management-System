import { currentCompanyProfile } from "@/lib/company-api";
import { getPrisma } from "@/lib/database";

function decodeDataUrl(dataUrl: string | null): { bytes: Buffer; mime: string } | null {
  if (!dataUrl) return null;
  const match = /^data:([^;]+);base64,([\s\S]*)$/.exec(dataUrl);
  if (!match) return null;
  try {
    return { mime: match[1], bytes: Buffer.from(match[2], "base64") };
  } catch {
    return null;
  }
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const company = await currentCompanyProfile();
  if (!company) {
    return Response.json({ ok: false, message: "Please sign in first." }, { status: 401 });
  }

  const { id } = await params;

  const application = await getPrisma().application.findFirst({
    where: { id, job: { companyId: company.id } },
    include: { student: { select: { cvDataUrl: true, cvName: true, fullName: true } } },
  });
  if (!application) {
    return Response.json({ ok: false, message: "Application not found." }, { status: 404 });
  }

  const decoded = decodeDataUrl(application.student.cvDataUrl);
  if (!decoded) {
    return Response.json(
      { ok: false, message: "This applicant has not uploaded a CV." },
      { status: 404 },
    );
  }

  const fileName = application.student.cvName || `${application.student.fullName}-CV.pdf`;
  return new Response(new Uint8Array(decoded.bytes), {
    status: 200,
    headers: {
      "Content-Type": decoded.mime || "application/pdf",
      "Content-Disposition": `attachment; filename="${fileName.replace(/["\\]/g, "")}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
