"use client";

import { LogOut, Snowflake } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

interface AppHeaderProps {
  role: "manager" | "employee";
  userName: string;
  subtitle?: string;
}

export function AppHeader({ role, userName, subtitle }: AppHeaderProps) {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  async function handleLogout() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0F4C5C] text-white shadow-xs">
            <Snowflake className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="truncate text-sm font-semibold tracking-tight text-slate-900 sm:text-base">
                Crystal People
              </span>
              <span className="rounded bg-cyan-50 px-1.5 py-0.5 text-[11px] font-semibold text-[#0E7490] border border-cyan-200">
                Lite
              </span>
            </div>
            <p className="truncate text-xs text-slate-500">
              {subtitle ?? "Crystal Group Cold-Chain Operations"}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <div className="hidden text-right sm:block">
            <p className="text-sm font-medium text-slate-800">{userName}</p>
            <p className="text-xs capitalize text-slate-500">{role} view</p>
          </div>
          <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 sm:hidden">
            {role === "manager" ? "Manager" : "Employee"}
          </span>
          <button
            type="button"
            onClick={handleLogout}
            disabled={signingOut}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>{signingOut ? "Signing out..." : "Switch Role"}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
