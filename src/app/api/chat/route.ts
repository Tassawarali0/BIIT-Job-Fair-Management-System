import { NextResponse } from "next/server";
import { getAuthenticatedRole, type AppRole } from "@/lib/role-session";
import { getStudentDashboard, getStudentProfile } from "@/lib/student-data";
import { getCompanyProfile } from "@/lib/company-profile";
import { listApplications, listInterviews, listJobs, listNotifications, getCompanySettings } from "@/lib/company-store";
import { getPrisma, isDatabaseConfigured } from "@/lib/database";

type ChatMessage = { role: "user" | "assistant"; content: string };

const ROLE_META: Record<AppRole, { title: string; welcome: string; tips: string[]; scope: string }> = {
  admin: {
    title: "Admin Assistant",
    welcome: "Hi! I'm the BIIT Job Fair Admin Assistant. I can help with students, companies, jobs, applications, interviews, reports, and how to use the admin panel.",
    tips: ["Show dashboard overview", "How do I review companies?", "How to manage interviews?"],
    scope: "You assist the BIIT Job Fair administrator. You may discuss admin panel features, student/company/job/application/interview management, dashboard stats, and report guidance. Never expose passwords, secrets, API keys, or private credentials. Never perform destructive database operations; if asked, explain the steps and require explicit confirmation in the UI. Only use the provided context; do not invent records.",
  },
  student: {
    title: "Student Assistant",
    welcome: "Hi! I'm your BIIT Job Fair Student Assistant. I can help you find jobs, understand applications, improve your CV, and prepare for interviews.",
    tips: ["Find jobs that fit me", "How do I apply?", "Help me prepare for an interview"],
    scope: "You assist the logged-in BIIT student only. Use only the student's own permitted data from context. Never reveal other students' private records. Help with job search, eligibility, applications, CV/resume content, interview prep, career guidance, and using the student dashboard. Do not claim to apply/submit/change data unless the app provides that action; give clear steps instead.",
  },
  company: {
    title: "Company Assistant",
    welcome: "Hi! I'm the BIIT Job Fair Company Assistant. I can help with job postings, applicants, interview scheduling, and using the company dashboard.",
    tips: ["How to post a job?", "Summarize applicants", "Interview scheduling tips"],
    scope: "You assist the logged-in company account only. Use only this company's own data from context. Never reveal another company's private records. Help with creating/managing job postings, understanding applicants/applications, interview schedules, recruitment guidance, and using the company dashboard. Do not perform destructive actions; require explicit confirmation and give UI steps.",
  },
};

function getProvider() {
  const gemini = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  const openai = process.env.AI_API_KEY || process.env.OPENAI_API_KEY;
  const groq = process.env.GROQ_API_KEY;
  if (gemini) return { kind: "gemini" as const, key: gemini };
  if (openai) return { kind: "openai" as const, key: openai };
  if (groq) return { kind: "groq" as const, key: groq };
  return null;
}

export async function GET(req: Request) {
  const role = (new URL(req.url).searchParams.get("role") as AppRole) || "student";
  const meta = ROLE_META[role] ?? ROLE_META.student;
  const authed = await getAuthenticatedRole();
  const configured = Boolean(getProvider());
  return NextResponse.json({ ok: true, configured, authenticatedRole: authed, role, title: meta.title, welcome: meta.welcome, tips: meta.tips });
}


async function buildContextSafe(role: AppRole) {
  try {
    if (role === "student") {
      const [dash, profileRes] = await Promise.all([getStudentDashboard(), getStudentProfile()]);
      const p = profileRes.profile;
      return {
        role,
        profile: { fullName:p.fullName,email:p.email,university:p.university,degreeProgram:p.degreeProgram,currentSemester:p.currentSemester,graduationYear:p.graduationYear,city:p.city,skills:p.skills,careerObjective:p.careerObjective,experience:p.experience,linkedin:p.linkedin,github:p.github,cvName:p.cvName,completion:p.completion },
        dashboard: dash,
      };
    }
    if (role === "company") {
      const [profileRes, applications, interviews, jobs, notifications, settings] = await Promise.all([
        getCompanyProfile(),
        listApplications().catch(()=>[]),
        listInterviews().catch(()=>[]),
        listJobs().catch(()=>[]),
        listNotifications().catch(()=>[]),
        getCompanySettings().catch(()=>null),
      ]);
      const safeSettings = settings ? { companyName: settings.companyName, officialEmail: settings.officialEmail, contactNumber: settings.contactNumber, website: settings.website, twoFactor: settings.twoFactor, notifications: settings.notifications } : null;
      return { role, profile: profileRes.profile, jobs: jobs.slice(0,50), applications: applications.slice(0,50).map(a=>({id:a.id,name:a.name,email:a.email,jobTitle:a.jobTitle,university:a.university,program:a.program,appliedDate:a.appliedDate,status:a.status,skills:a.skills})), interviews: interviews.slice(0,50), notifications: notifications.slice(0,20).map(n=>({title:n.title,message:n.message,read:n.read,createdAt:n.createdAt})), settings: safeSettings };
    }
    // admin
    const base: Record<string, unknown> = { role, adminScreens: ["Dashboard","Students","Companies","Jobs","Applications","Interviews","Reports","Settings","Profile"] };
    if (isDatabaseConfigured()) {
      const prisma = getPrisma();
      const [students, companies, jobs, applications, interviews] = await Promise.all([
        prisma.studentProfile.findMany({ take: 50, orderBy: { createdAt: "desc" }, select: { id:true,fullName:true,email:true,degreeProgram:true,currentSemester:true,graduationYear:true,city:true,skills:true,createdAt:true } }).catch(()=>[]),
        prisma.companyProfile.findMany({ take: 50, orderBy: { createdAt: "desc" }, select: { id:true,companyName:true,officialEmail:true,industry:true,location:true,website:true,companySize:true,createdAt:true } }).catch(()=>[]),
        prisma.job.findMany({ take: 50, orderBy: { postedAt: "desc" }, select: { id:true,title:true,company:true,type:true,location:true,workMode:true,status:true,postedAt:true } }).catch(()=>[]),
        prisma.application.findMany({ take: 50, orderBy: { appliedAt: "desc" }, select: { id:true,status:true,appliedAt:true,job:{select:{title:true,company:true}}, student:{select:{fullName:true,email:true,degreeProgram:true}} } }).catch(()=>[]),
        prisma.interview.findMany({ take: 50, orderBy: { scheduledAt: "desc" }, select: { id:true,jobTitle:true,company:true,mode:true,location:true,scheduledAt:true,status:true,student:{select:{fullName:true,email:true}} } }).catch(()=>[]),
      ]);
      base.counts = { students: students.length, companies: companies.length, jobs: jobs.length, applications: applications.length, interviews: interviews.length };
      base.students = students; base.companies = companies; base.jobs = jobs; base.applications = applications; base.interviews = interviews;
    } else {
      base.dbConfigured = false;
      base.note = "Database not configured; provide admin UI guidance and general system help.";
    }
    const [apps, interviewsStore, jobsStore] = await Promise.all([listApplications().catch(()=>[]), listInterviews().catch(()=>[]), listJobs().catch(()=>[])]);
    base.companyPortalSnapshot = { jobs: jobsStore.slice(0,30), applications: apps.slice(0,30).map((a: {name:string;jobTitle:string;status:string;appliedDate:string;program:string})=>({name:a.name,jobTitle:a.jobTitle,status:a.status,appliedDate:a.appliedDate,program:a.program})), interviews: interviewsStore.slice(0,30) };
    return base;
  } catch {
    return { role, contextError: "Some live data could not be loaded; answer from general BIIT Job Fair guidance." };
  }
}

function redact(input: string) {
  return input.replace(/(api[_-]?key|password|secret|token|database_url|direct_url)\s*[:=]\s*\S+/ig, "$1=[redacted]");
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const role = (body?.role as AppRole) || "student";
    const meta = ROLE_META[role];
    if (!meta) return NextResponse.json({ ok:false, error:"Invalid role." }, { status: 400 });

    const authed = await getAuthenticatedRole();
    // Enforce backend authorization: only the authenticated role may use its chatbot.
    if (!authed) {
      return NextResponse.json({ ok:false, error:"Please log in to use this chatbot." }, { status: 401 });
    }
    if (authed !== role) {
      return NextResponse.json({ ok:false, error:"You do not have access to this chatbot." }, { status: 403 });
    }

    const messages: ChatMessage[] = Array.isArray(body?.messages)
      ? (body.messages as Array<{role?:string;content?:string}>).filter((m)=>m && (m.role==="user"||m.role==="assistant") && typeof m.content==="string")
          .slice(-12)
          .map((m)=>({ role: m.role as "user"|"assistant", content: redact(String(m.content)).slice(0, 4000) }))
      : [];
    const last = [...messages].reverse().find(m=>m.role==="user");
    if (!last) return NextResponse.json({ ok:false, error:"Message is required." }, { status: 400 });

    const provider = getProvider();
    if (!provider) {
      return NextResponse.json({
        ok:false,
        notConfigured:true,
        error: "AI is not configured. Add GEMINI_API_KEY (or AI_API_KEY / GROQ_API_KEY) to .env on the server, then restart the app.",
      }, { status: 503 });
    }

    const context = await buildContextSafe(role);
    const system = [
      meta.scope,
      "You are a helpful, concise assistant for the BIIT Job Fair Management system.",
      "Format answers clearly with short paragraphs or bullet points when useful.",
      "If the user asks to delete/remove sensitive data, refuse to do it and instruct them to use the app action with explicit confirmation.",
      "Context (JSON, role-scoped, may be partial):",
      JSON.stringify(context).slice(0, 12000),
    ].join("\n");

    let reply = "";

    if (provider.kind === "gemini") {
      const configuredModel = process.env.GEMINI_MODEL || process.env.AI_MODEL;
      const modelCandidates = [configuredModel, "gemini-3.5-flash-lite", "gemini-3-flash-preview", "gemini-flash-latest"].filter((m, i, a): m is string => Boolean(m) && a.indexOf(m) === i);
      let lastErr = "AI request failed.";
      let ok = false;
      for (const model of modelCandidates) {
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(provider.key)}`;
      const contents = messages.map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      }));
        const aiRes = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: system }] },
            contents,
            generationConfig: { temperature: 0.4, maxOutputTokens: 700 },
          }),
        });
        const raw = await aiRes.text();
        let data: Record<string, unknown> | null = null;
        try { data = JSON.parse(raw); } catch { /* ignore */ }
        if (!aiRes.ok) {
          const errObj = data?.error as { message?: string } | undefined;
          lastErr = errObj?.message || "AI request failed.";
          // try next model on model-not-found / unavailable
          if (aiRes.status === 404 || /no longer|not found|not supported/i.test(lastErr)) continue;
          return NextResponse.json({ ok:false, error: "AI service error: " + redact(String(lastErr)).slice(0,300) }, { status: 502 });
        }
        const candidates = data?.candidates as Array<{ content?: { parts?: Array<{ text?: string }> } }> | undefined;
        reply = (candidates?.[0]?.content?.parts || []).map((p) => p?.text || "").join("").trim();
        ok = true;
        break;
      }
      if (!ok) {
        return NextResponse.json({ ok:false, error: "AI service error: " + redact(String(lastErr)).slice(0,300) }, { status: 502 });
      }
    } else {
      const model = process.env.AI_MODEL || (provider.kind === "groq" ? "llama-3.1-8b-instant" : "gpt-4o-mini");
      const baseUrl = (process.env.AI_API_URL || (provider.kind === "groq" ? "https://api.groq.com/openai/v1" : "https://api.openai.com/v1")).replace(/\/$/, "");
      const endpoint = baseUrl.endsWith("/chat/completions") ? baseUrl : baseUrl + "/chat/completions";
      const aiRes = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": "Bearer " + provider.key },
        body: JSON.stringify({
          model,
          temperature: 0.4,
          max_tokens: 700,
          messages: [{ role: "system", content: system }, ...messages],
        }),
      });
      const raw = await aiRes.text();
      let data: Record<string, unknown> | null = null;
      try { data = JSON.parse(raw); } catch { /* ignore */ }
      if (!aiRes.ok) {
        const errObj = data?.error as {message?:string} | undefined;
        const msg = errObj?.message || (typeof data?.message === 'string' ? data.message : null) || "AI request failed.";
        return NextResponse.json({ ok:false, error: "AI service error: " + redact(String(msg)).slice(0,300) }, { status: 502 });
      }
      const choices = data?.choices as Array<{message?:{content?:unknown}}> | undefined;
      reply = choices?.[0]?.message?.content?.toString?.().trim?.() || "";
    }

    if (!reply) return NextResponse.json({ ok:false, error:"AI returned an empty response." }, { status: 502 });

    return NextResponse.json({ ok:true, reply });
  } catch {
    return NextResponse.json({ ok:false, error:"Unable to process chat request." }, { status: 500 });
  }
}
