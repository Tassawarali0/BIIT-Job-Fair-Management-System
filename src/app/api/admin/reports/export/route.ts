import { requireRole, unauthorized } from "@/lib/auth";
import { getPrisma } from "@/lib/database";
import { jsonError } from "@/lib/api-helpers";

export async function GET(request: Request) {
  const admin = await requireRole("admin");
  if (!admin) return unauthorized();

  try {
    const prisma = getPrisma();

    // Get query params for date filtering and category filtering
    const url = new URL(request.url);
    const dateFrom = url.searchParams.get("dateFrom") || "";
    const dateTo = url.searchParams.get("dateTo") || "";
    const deptFilter = url.searchParams.get("deptFilter") || "all";
    const companyFilter = url.searchParams.get("companyFilter") || "all";

    // Build Prisma where conditions for company filter
    var companyWhere: any = {};
    if (companyFilter && companyFilter !== "all") {
      companyWhere = { companyName: companyFilter };
    }

    // Build Prisma where conditions for department filter
    var deptWhere: any = {};
    if (deptFilter && deptFilter !== "all") {
      deptWhere = { degreeProgram: deptFilter };
    }

    // Build Prisma where conditions for date filters
    var appDateWhere: any = {};
    var interviewDateWhere: any = {};
    var notificationDateWhere: any = {};
    function parseFrom(value: string) {
      return new Date(value);
    }
    function parseTo(value: string) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        const end = new Date(value);
        end.setUTCHours(23, 59, 59, 999);
        return end;
      }
      return new Date(value);
    }
    if (dateFrom || dateTo) {
      appDateWhere = {};
      interviewDateWhere = {};
      notificationDateWhere = {};
      if (dateFrom) {
        appDateWhere.appliedAt = { gte: parseFrom(dateFrom) };
        interviewDateWhere.scheduledAt = { gte: parseFrom(dateFrom) };
        notificationDateWhere.createdAt = { gte: parseFrom(dateFrom) };
      }
      if (dateTo) {
        if (Object.keys(appDateWhere).length === 0) {
          appDateWhere.appliedAt = {};
        }
        ;(appDateWhere.appliedAt as any).lte = parseTo(dateTo);
        if (Object.keys(interviewDateWhere).length === 0) {
          interviewDateWhere.scheduledAt = {};
        }
        ;(interviewDateWhere.scheduledAt as any).lte = parseTo(dateTo);
        if (Object.keys(notificationDateWhere).length === 0) {
          notificationDateWhere.createdAt = {};
        }
        ;(notificationDateWhere.createdAt as any).lte = parseTo(dateTo);
      }
    }

    // Escape a value for CSV output
    function csvCell(value: unknown): string {
      var str = value === undefined || value === null ? "" : String(value);
      if (/[",\n\r]/.test(str)) {
        return '"' + str.replace(/"/g, '""') + '"';
      }
      return str;
    }

    // Helper to safely get a property as string
    function s(obj: any, key: string, def: string = ""): string {
      var v = obj[key];
      return v !== undefined && v !== null ? String(v) : def;
    }

    // Fetch all records with filters applied
    const [students, companies, jobs, applications, interviews, notifications] = await Promise.all([
      prisma.studentProfile.findMany({
        where: deptFilter && deptFilter !== "all" ? { degreeProgram: deptFilter } : undefined,
      }),
      prisma.companyProfile.findMany({
        where: companyFilter && companyFilter !== "all" ? { companyName: companyFilter } : undefined,
      }),
      prisma.job.findMany({
        where: companyFilter && companyFilter !== "all" ? { company: companyFilter } : undefined,
      }),
      prisma.application.findMany({
        where: dateFrom || dateTo ? appDateWhere : undefined,
        include: {
          student: { select: { fullName: true, degreeProgram: true } },
          job: { select: { title: true, company: true, category: true } },
        },
      }),
      prisma.interview.findMany({
        where: dateFrom || dateTo ? interviewDateWhere : undefined,
        select: {
          id: true,
          status: true,
          scheduledAt: true,
          jobTitle: true,
          company: true,
          student: { select: { fullName: true } },
          job: { select: { title: true } },
          companyProfile: { select: { companyName: true } },
        },
      }),
      prisma.notification.findMany({
        where: dateFrom || dateTo ? notificationDateWhere : undefined,
      }),
    ]);

    // Helper to safely get a number
    function n(obj: any, key: string, def: number = 0): number {
      var v = obj[key];
      return v !== undefined && v !== null ? Number(v) : def;
    }

    // Generate CSV for students
    function genStudentCSV(): string {
      var rows: string[] = [];
      rows.push("ID,Full Name,Email,Registration No,CGPA,Program,Created At");
      students.forEach(function (s: any) {
        rows.push([
          csvCell(s.id),
          csvCell(s.fullName),
          csvCell(s.email),
          csvCell(s.registrationNo),
          n(s, "cgpa"),
          csvCell(s.degreeProgram),
          csvCell(new Date(s.createdAt || Date.now()).toLocaleDateString()),
        ].join(","));
      });
      return rows.join("\n");
    }

    // Generate CSV for companies
    function genCompanyCSV(): string {
      var rows: string[] = [];
      rows.push("ID,Company Name,Email,Industry,Size,Created At");
      companies.forEach(function (c: any) {
        rows.push([
          csvCell(c.id),
          csvCell(c.companyName),
          csvCell(c.officialEmail),
          csvCell(c.industry),
          csvCell(c.companySize),
          csvCell(new Date(c.createdAt || Date.now()).toLocaleDateString()),
        ].join(","));
      });
      return rows.join("\n");
    }

    // Generate CSV for jobs
    function genJobCSV(): string {
      var rows: string[] = [];
      rows.push("ID,Title,Company,Category,Type,Salary,Posted At");
      jobs.forEach(function (j: any) {
        rows.push([
          csvCell(j.id),
          csvCell(j.title),
          csvCell(j.company),
          csvCell(j.category),
          csvCell(j.type),
          csvCell(j.salaryRange),
          csvCell(new Date(j.postedAt || Date.now()).toLocaleDateString()),
        ].join(","));
      });
      return rows.join("\n");
    }

    // Generate CSV for applications
    function genApplicationCSV(): string {
      var rows: string[] = [];
      rows.push("ID,Student,Job,Status,Applied At");
      applications.forEach(function (a: any) {
        rows.push([
          csvCell(a.id),
          csvCell(a.student?.fullName),
          csvCell(a.job?.title),
          csvCell(a.status),
          csvCell(new Date(a.appliedAt || Date.now()).toLocaleDateString()),
        ].join(","));
      });
      return rows.join("\n");
    }

    // Generate CSV for interviews
    function genInterviewCSV(): string {
      var rows: string[] = [];
      rows.push("ID,Student,Job,Company,Scheduled At");
      interviews.forEach(function (i: any) {
        rows.push([
          csvCell(i.id),
          csvCell(i.student?.fullName),
          csvCell(i.jobTitle || i.job?.title),
          csvCell(i.company || i.companyProfile?.companyName),
          csvCell(i.scheduledAt ? new Date(i.scheduledAt).toLocaleDateString() : ""),
        ].join(","));
      });
      return rows.join("\n");
    }

    // Generate CSV for notifications
    function genNotificationCSV(): string {
      var rows: string[] = [];
      rows.push("ID,Title,Message,Related ID,Created At");
      notifications.forEach(function (nt: any) {
        rows.push([
          csvCell(nt.id),
          csvCell(nt.title),
          csvCell((nt.message || "").toString().substring(0, 50)),
          csvCell(nt.relatedId),
          csvCell(new Date(nt.createdAt || Date.now()).toLocaleDateString()),
        ].join(","));
      });
      return rows.join("\n");
    }

    var fmt = url.searchParams.get("format") || "csv";
    if (fmt === "csv") {
      var csv = genStudentCSV() + "\n\n--- COMPANIES ---\n" + genCompanyCSV() + "\n\n--- JOBS ---\n" + genJobCSV() + "\n\n--- APPLICATIONS ---\n" + genApplicationCSV() + "\n\n--- INTERVIEWS ---\n" + genInterviewCSV() + "\n\n--- NOTIFICATIONS ---\n" + genNotificationCSV();
      return new Response(csv, {
        headers: {
          "Content-Disposition": `attachment; filename="biiit-analytics.csv"`,
          "Content-Type": "text/csv; charset=utf-8",
        },
      });
    } else if (fmt === "excel") {
      var csv = genStudentCSV() + "\n\n--- COMPANIES ---\n" + genCompanyCSV() + "\n\n--- JOBS ---\n" + genJobCSV() + "\n\n--- APPLICATIONS ---\n" + genApplicationCSV() + "\n\n--- INTERVIEWS ---\n" + genInterviewCSV() + "\n\n--- NOTIFICATIONS ---\n" + genNotificationCSV();
      return new Response(csv, {
        headers: {
          "Content-Disposition": `attachment; filename="biiit-analytics.xls"`,
          "Content-Type": "application/vnd.ms-excel; charset=utf-8",
        },
      });
} else if (fmt === "pdf") {
      // Generate a minimal but valid PDF document
      var objects: string[] = [];

      var title = "BIIT Job Fair Analytics Report";
      var dateRange = (dateFrom || "All time") + " - " + (dateTo || "Today");
      var summary =
        "Students: " + students.length + " | " +
        "Companies: " + companies.length + " | " +
        "Jobs: " + jobs.length + " | " +
        "Applications: " + applications.length + " | " +
        "Interviews: " + interviews.length + " | " +
        "Notifications: " + notifications.length;
      // Escape parentheses and backslashes for PDF text strings
      function escapePdfText(text: string): string {
        return text.replace(/[\\]/g, "\\\\").replace(/[()]/g, function (m) { return "\\" + m; });
      }
      var contentStream =
        "BT /F1 24 Tf 72 720 Td (" + escapePdfText(title) + ") Tj ET\n" +
        "BT /F1 14 Tf 72 690 Td (" + escapePdfText(dateRange) + ") Tj ET\n" +
        "BT /F1 12 Tf 72 660 Td (" + escapePdfText(summary) + ") Tj ET";

      // Object 1: Catalog
      objects.push("<< /Type /Catalog /Pages 2 0 R >>");
      // Object 2: Pages
      objects.push("<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
      // Object 3: Page
      objects.push("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>");
      // Object 4: Contents
      objects.push("<< /Length " + Buffer.byteLength(contentStream, "utf8") + " >>\nstream\n" + contentStream + "\nendstream");
      // Object 5: Font (Helvetica)
      objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");

      // Assemble the document, tracking byte offsets for the xref table
      var pdf = "%PDF-1.4\n";
      var offsets: number[] = [];
      objects.forEach(function (body, index) {
        offsets.push(Buffer.byteLength(pdf, "utf8"));
        pdf += (index + 1) + " 0 obj\n" + body + "\nendobj\n";
      });

      var xrefOffset = Buffer.byteLength(pdf, "utf8");
      pdf += "xref\n0 " + (objects.length + 1) + "\n";
      pdf += "0000000000 65535 f \n";
      offsets.forEach(function (offset) {
        pdf += ("0000000000" + offset).slice(-10) + " 00000 n \n";
      });
      pdf += "trailer\n<< /Size " + (objects.length + 1) + " /Root 1 0 R >>\n";
      pdf += "startxref\n" + xrefOffset + "\n";
      pdf += "%%EOF";

      return new Response(pdf, {
        headers: {
          "Content-Disposition": `attachment; filename="biit-analytics-report.pdf"`,
          "Content-Type": "application/pdf",
        },
      });
    }

    // Default: return CSV
    var csv = genStudentCSV() + "\n\n--- COMPANIES ---\n" + genCompanyCSV() + "\n\n--- JOBS ---\n" + genJobCSV() + "\n\n--- APPLICATIONS ---\n" + genApplicationCSV() + "\n\n--- INTERVIEWS ---\n" + genInterviewCSV() + "\n\n--- NOTIFICATIONS ---\n" + genNotificationCSV();
    return new Response(csv, {
      headers: {
        "Content-Disposition": `attachment; filename="students-report.csv"`,
        "Content-Type": "text/csv; charset=utf-8",
      },
    });
  } catch (error) {
    return jsonError(500, "Could not generate the report.");
  }
}