"use client";

import React, { useState } from "react";
import { Menu } from "lucide-react";
import { Sidebar } from "@/components/Sidebar";

interface AppShellProps {
  children: React.ReactNode;
  title?: string;
}

export function AppShell({ children, title }: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="relative min-h-screen tsa-ambient-canvas text-zinc-100">
      {/* Subtle ambient aura */}
      <div
        aria-hidden="true"
        className="no-print pointer-events-none fixed inset-0 -z-0 overflow-hidden"
      >
        <div className="absolute -top-36 left-1/2 -translate-x-1/2 w-[780px] h-[360px] rounded-full bg-gradient-to-r from-red-900/10 via-amber-700/8 to-red-900/6 blur-[110px]" />
        <div className="absolute top-0 right-[8%] w-[360px] h-[240px] rounded-full bg-amber-600/6 blur-[100px]" />
      </div>

      <Sidebar
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      {/* Mobile top bar */}
      <div className="no-print lg:hidden sticky top-0 z-20 flex items-center justify-between h-14 px-4 bg-[#16161A]/85 backdrop-blur-xl border-b border-white/[0.06]">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="rounded-xl p-1.5 text-zinc-300 hover:text-white hover:bg-white/[0.06] transition"
            aria-label="Mở menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="font-semibold tracking-tight text-[15px] text-zinc-100 truncate">
            {title || "TSA.Ai"}
          </span>
        </div>
        <span className="text-[12px] font-bold tracking-tight">
          <span className="text-amber-300">TSA</span>
          <span className="text-rose-400">.Ai</span>
        </span>
      </div>

      {/* Main content area */}
      <main className="relative z-10 lg:pl-[264px] min-h-screen flex flex-col">
        {children}
      </main>
    </div>
  );
}
