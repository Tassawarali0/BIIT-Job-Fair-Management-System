"use client";
import { RoleChatbot } from "@/components/role-chatbot";
import { RoleSessionPing } from "@/components/role-session-ping";

export function AdminPageFrame({ src, title }: { src: string; title: string }) {
  return (
    <main className="min-h-screen bg-white">
      <RoleSessionPing role="admin" />
      <iframe src={src} title={title} className="min-h-screen w-full border-0" style={{ height: "100vh" }} />
      <RoleChatbot role="admin" />
    </main>
  );
}
