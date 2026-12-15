"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icon";
import type { AppRole } from "@/lib/role-types";

type Msg = { id: string; role: "user" | "assistant"; content: string; at: number; error?: boolean };

const META: Record<AppRole, { label: string; accent: string; bubble: string; subtitle: string }> = {
  admin: { label: "Admin AI Assistant", accent: "bg-light-primary text-light-on-primary", bubble: "bg-light-primary text-light-on-primary", subtitle: "BIIT Job Fair admin help" },
  student: { label: "Student AI Assistant", accent: "bg-light-primary text-light-on-primary", bubble: "bg-light-primary text-light-on-primary", subtitle: "Jobs, CV & interview help" },
  company: { label: "Company AI Assistant", accent: "bg-light-primary text-light-on-primary", bubble: "bg-light-primary text-light-on-primary", subtitle: "Hiring & dashboard help" },
};

function uid() { return Math.random().toString(36).slice(2) + Date.now().toString(36); }
function keyFor(role: AppRole) { return "bjf_chat_" + role; }

export function RoleChatbot({ role }: { role: AppRole }) {
  const meta = META[role];
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [authRole, setAuthRole] = useState<string | null>(null);
  const [welcome, setWelcome] = useState("");
  const [tips, setTips] = useState<string[]>([]);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [, setNotice] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(keyFor(role));
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const restored = (parsed as Msg[]).filter(m=>m && (m.role==="user"||m.role==="assistant") && typeof m.content==="string").slice(-40);
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setMessages(restored);
        }
      }
    } catch {}
  }, [role]);

  useEffect(() => {
    try { localStorage.setItem(keyFor(role), JSON.stringify(messages.slice(-40))); } catch {}
  }, [messages, role]);

  useEffect(() => {
    fetch("/api/chat?role=" + encodeURIComponent(role), { cache: "no-store" })
      .then(r=>r.json())
      .then(d=>{ setConfigured(!!d.configured); setAuthRole(d.authenticatedRole ?? null); setWelcome(d.welcome || ""); setTips(Array.isArray(d.tips)?d.tips:[]); })
      .catch(()=>{ setConfigured(null); });
  }, [role]);

  useEffect(() => { if (open) listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" }); }, [open, messages, loading]);

  const canSend = input.trim().length > 0 && !loading;

  async function send(text?: string) {
    const content = (text ?? input).trim();
    if (!content || loading) return;
    setNotice(null);
    const userMsg: Msg = { id: uid(), role: "user", content, at: new Date().getTime() };
    const next = [...messages, userMsg];
    setMessages(next);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch("/api/chat", { method:"POST", headers:{ "Content-Type":"application/json" }, body: JSON.stringify({ role, messages: next.map(m=>({role:m.role, content:m.content})) }) });
      const data = await res.json().catch(()=>null);
      if (!res.ok || !data?.ok) {
        const err = data?.error || "Something went wrong. Please try again.";
        if (data?.notConfigured) {
          setNotice(err);
          setMessages(m=>[...m, { id: uid(), role:"assistant", content: err, at: Date.now(), error:true }]);
        } else {
          setMessages(m=>[...m, { id: uid(), role:"assistant", content: err, at: Date.now(), error:true }]);
        }
        setConfigured(data?.notConfigured ? false : configured);
      } else {
        setMessages(m=>[...m, { id: uid(), role:"assistant", content: String(data.reply), at: Date.now() }]);
      }
    } catch {
      setMessages(m=>[...m, { id: uid(), role:"assistant", content: "Network error. Please check your connection and try again.", at: Date.now(), error:true }]);
    } finally {
      setLoading(false);
    }
  }

  function clearChat() {
    if (!confirm("Clear this chat history?")) return;
    setMessages([]);
    setNotice(null);
    try { localStorage.removeItem(keyFor(role)); } catch {}
  }

  const showWelcome = messages.length === 0;

  return (
    <div className="fixed bottom-4 right-4 z-[60] sm:bottom-6 sm:right-6">
      {open && (
        <div className="mb-3 flex h-[min(32rem,calc(100vh-7rem))] w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-lg border border-light-outline-variant bg-light-surface shadow-2xl">
          <div className="flex items-center justify-between gap-3 border-b border-light-outline-variant bg-light-primary px-4 py-3 text-light-on-primary">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15">
                <Icon name="smart_toy" className="text-[20px]" />
              </span>
              <div className="min-w-0">
                <p className="truncate font-label text-label-md text-white">{meta.label}</p>
                <p className="truncate font-body text-[11px] text-white/80">{meta.subtitle}</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button type="button" onClick={clearChat} aria-label="Clear chat" title="Clear chat" className="inline-flex h-8 w-8 items-center justify-center rounded text-white/85 hover:bg-white/10 hover:text-white">
                <Icon name="delete_sweep" className="text-[18px]" />
              </button>
              <button type="button" onClick={()=>setOpen(false)} aria-label="Close chat" className="inline-flex h-8 w-8 items-center justify-center rounded text-white/85 hover:bg-white/10 hover:text-white">
                <Icon name="close" className="text-[18px]" />
              </button>
            </div>
          </div>

          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto bg-light-surface-container-low px-3 py-3">
            {configured === false && (
              <div className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 font-body text-body-sm text-amber-900">
                <p className="font-label text-label-sm">AI setup required</p>
                <p className="mt-1">Add <span className="font-mono">GEMINI_API_KEY</span> (or <span className="font-mono">AI_API_KEY</span>) to <span className="font-mono">.env</span> on the server and restart the app.</p>
              </div>
            )}
            {authRole && authRole !== role && (
              <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 font-body text-body-sm text-red-800">
                You are signed in as <b>{authRole}</b>. This {role} assistant is locked for {role} accounts.
              </div>
            )}
            {showWelcome && (
              <div className="flex gap-2">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-light-primary text-light-on-primary"><Icon name="smart_toy" className="text-[15px]" /></span>
                <div className="rounded-md rounded-tl-none border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-body-sm text-light-on-surface">
                  <p>{welcome || "How can I help you today?"}</p>
                  {tips.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {tips.map(t => (
                        <button key={t} type="button" onClick={()=>send(t)} className="rounded-full border border-light-outline-variant bg-light-surface-container-low px-2.5 py-1 font-label text-[11px] text-light-primary hover:border-light-primary hover:bg-light-secondary-container">
                          {t}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
            {messages.map(m => (
              <div key={m.id} className={m.role === "user" ? "flex justify-end" : "flex gap-2"}>
                {m.role === "assistant" && <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-light-primary text-light-on-primary"><Icon name="smart_toy" className="text-[15px]" /></span>}
                <div className={m.role === "user"
                  ? "max-w-[85%] rounded-md rounded-tr-none bg-light-primary px-3 py-2 font-body text-body-sm text-light-on-primary whitespace-pre-wrap"
                  : "max-w-[85%] rounded-md rounded-tl-none border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-body-sm text-light-on-surface whitespace-pre-wrap " + (m.error ? "border-red-200 bg-red-50 text-red-800" : "")}>
                  {m.content}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex gap-2">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-light-primary text-light-on-primary"><Icon name="smart_toy" className="text-[15px]" /></span>
                <div className="rounded-md rounded-tl-none border border-light-outline-variant bg-light-surface px-3 py-2">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-light-primary [animation-delay:0ms]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-light-primary [animation-delay:150ms]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-light-primary [animation-delay:300ms]" />
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="border-t border-light-outline-variant bg-light-surface p-3">
            <form onSubmit={(e)=>{e.preventDefault(); send();}} className="flex items-end gap-2">
              <label htmlFor={"chat-input-"+role} className="sr-only">Message</label>
              <textarea id={"chat-input-"+role} rows={1} value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>{ if(e.key==="Enter" && !e.shiftKey){ e.preventDefault(); send(); } }} placeholder="Ask a question..." className="max-h-28 min-h-[42px] flex-1 resize-y rounded-md border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-body-sm text-light-on-surface placeholder:text-light-on-surface-variant/60 focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary" />
              <button type="submit" disabled={!canSend} aria-label="Send message" className="inline-flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-md bg-light-primary text-light-on-primary transition-colors hover:bg-light-primary-container disabled:cursor-not-allowed disabled:opacity-50">
                <Icon name="send" className="text-[18px]" />
              </button>
            </form>
            <p className="mt-1.5 font-body text-[10px] text-light-on-surface-variant">Role-scoped assistant. No destructive actions are performed automatically.</p>
          </div>
        </div>
      )}

      <button type="button" onClick={()=>setOpen(v=>!v)} aria-label={open ? "Close assistant" : "Open AI assistant"} aria-expanded={open} className="ml-auto flex h-14 w-14 items-center justify-center rounded-full bg-light-primary text-light-on-primary shadow-lg transition-transform hover:scale-[1.03] hover:bg-light-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-secondary">
        <Icon name={open ? "close" : "smart_toy"} className="text-[26px]" />
      </button>
    </div>
  );
}
