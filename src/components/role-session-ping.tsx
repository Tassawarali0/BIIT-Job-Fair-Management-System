"use client";
import { useEffect } from "react";
import type { AppRole } from "@/lib/role-types";

export function RoleSessionPing({ role }: { role: AppRole }) {
  useEffect(() => {
    fetch("/api/auth/role", { method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify({ role }) }).catch((err) => console.error("[RoleSessionPing]", err));
  }, [role]);
  return null;
}
