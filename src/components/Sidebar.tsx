"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bookmark,
  BookX,
  FilePlus2,
  History,
  MessageSquarePlus,
  PanelLeftClose,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useAppStore } from "@/context/AppStoreContext";

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    chatSessions,
    wrongQuestions,
    savedQuestions,
    userGoal,
    deleteChatSession,
  } = useAppStore();
  const [search, setSearch] = useState("");

  const unreviewedCount = useMemo(
    () => wrongQuestions.filter((w) => w.status === "unreviewed").length,
    [wrongQuestions]
  );

  const filteredSessions = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return chatSessions;
    return chatSessions.filter((s) => s.title.toLowerCase().includes(q));
  }, [chatSessions, search]);

  const navItems = [
    {
      href: "/chat",
      label: "Cuộc trò chuyện mới",
      icon: MessageSquarePlus,
      badge: null,
    },
    {
      href: "/tao-de",
      label: "Tạo đề",
      icon: FilePlus2,
      badge: null,
    },
    {
      href: "/so-cau-sai",
      label: "Sổ câu sai",
      icon: BookX,
      badge: unreviewedCount > 0 ? unreviewedCount : null,
      badgeColor:
        "bg-rose-500/[0.12] text-rose-300 border-rose-400/[0.22]",
    },
    {
      href: "/cau-da-luu",
      label: "Câu đã lưu",
      icon: Bookmark,
      badge: savedQuestions.length > 0 ? savedQuestions.length : null,
      badgeColor:
        "bg-amber-500/[0.12] text-amber-200 border-amber-400/[0.22]",
    },
    {
      href: "/lich-su",
      label: "Lịch sử làm bài",
      icon: History,
      badge: null,
    },
  ];

  const handleOpenChat = (sessionId: string) => {
    router.push(`/chat?id=${sessionId}`);
    onCloseMobile();
  };

  const content = (
    <div className="flex h-full flex-col bg-[#16161A]/95 backdrop-blur-xl border-r border-white/[0.06] text-zinc-200 shadow-[1px_0_0_0_rgba(255,255,255,0.02)]">
      {/* Brand header */}
      <div className="flex items-center justify-between px-5 h-16 border-b border-white/[0.05] shrink-0">
        <Link
          href="/chat"
          onClick={onCloseMobile}
          className="group flex items-center gap-2.5"
        >
          <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#A61C24] to-[#D97706] p-[1px] shadow-md shadow-red-950/40 shrink-0">
            <span className="flex h-full w-full items-center justify-center rounded-[7px] bg-[#16161A]/85">
              <Sparkles className="w-3.5 h-3.5 text-amber-300 group-hover:scale-110 transition-transform duration-200" />
            </span>
          </span>
          <span className="flex items-baseline gap-0.5 font-extrabold text-[18.5px] tracking-tight">
            <span className="text-amber-300">TSA</span>
            <span className="text-rose-400">.Ai</span>
          </span>
        </Link>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden rounded-lg p-1.5 text-zinc-400 hover:text-white hover:bg-white/[0.06] transition"
          aria-label="Đóng thanh bên"
        >
          <PanelLeftClose className="w-4 h-4" />
        </button>
      </div>

      {/* Primary navigation */}
      <nav className="px-3 py-4 space-y-1 shrink-0">
        <div className="px-2.5 pb-1.5 text-[10.5px] font-medium uppercase tracking-[0.1em] text-zinc-500">
          Không gian học
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            pathname === item.href ||
            (item.href !== "/chat" && pathname?.startsWith(item.href));

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onCloseMobile}
              className={`group relative flex items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-[13.5px] transition-all duration-200 ${
                isActive
                  ? "bg-gradient-to-r from-amber-500/[0.11] via-rose-500/[0.06] to-white/[0.03] text-white font-semibold border border-white/[0.09] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]"
                  : "text-zinc-400 font-medium hover:text-zinc-100 hover:bg-white/[0.04] border border-transparent"
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full bg-gradient-to-b from-amber-300 to-rose-500 shadow-[0_0_10px_rgba(245,158,11,0.55)]"
                />
              )}
              <span className="flex items-center gap-2.5 min-w-0 pl-0.5">
                <Icon
                  className={`w-[16px] h-[16px] shrink-0 transition-colors duration-200 ${
                    isActive
                      ? "text-amber-300"
                      : "text-zinc-500 group-hover:text-zinc-300"
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge !== null && (
                <span
                  className={`shrink-0 rounded-full border px-2 py-0.5 text-[10.5px] font-semibold leading-none tabular-nums ${item.badgeColor}`}
                >
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Subtle divider */}
      <div className="mx-4 border-t border-white/[0.05]" />

      {/* Recent chats */}
      <div className="flex-1 min-h-0 flex flex-col px-3 pt-4">
        <div className="flex items-center justify-between px-2.5 mb-2.5">
          <span className="text-[10.5px] font-medium uppercase tracking-[0.1em] text-zinc-500">
            Trò chuyện gần đây
          </span>
          {chatSessions.length > 0 && (
            <span className="text-[10.5px] text-zinc-600 tabular-nums">
              {chatSessions.length}
            </span>
          )}
        </div>

        <div className="relative mb-3 px-0.5">
          <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm lịch sử chat..."
            className="tsa-control w-full rounded-xl pl-8 pr-7 py-2 text-[12px] text-zinc-200 placeholder:text-zinc-600"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-200 transition"
              aria-label="Xóa tìm kiếm"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="tsa-scroll flex-1 overflow-y-auto space-y-0.5 pr-1 pb-2">
          {filteredSessions.length === 0 ? (
            <div className="px-3 py-6 text-[12px] text-zinc-600 text-center leading-relaxed">
              {search
                ? "Không tìm thấy cuộc trò chuyện phù hợp"
                : "Chưa có lịch sử trò chuyện"}
            </div>
          ) : (
            filteredSessions.map((session) => (
              <div
                key={session.id}
                className="group flex items-center justify-between gap-1 rounded-xl px-2.5 py-2 hover:bg-white/[0.045] transition-colors duration-150"
              >
                <button
                  type="button"
                  onClick={() => handleOpenChat(session.id)}
                  className="flex-1 text-left text-[12.5px] text-zinc-400 group-hover:text-zinc-100 truncate transition-colors"
                >
                  {session.title}
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteChatSession(session.id);
                  }}
                  title="Xóa cuộc trò chuyện"
                  className="opacity-0 group-hover:opacity-100 rounded-md p-1 text-zinc-500 hover:text-rose-300 hover:bg-rose-500/10 transition shrink-0"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Polished footer profile card */}
      <div className="p-3.5 border-t border-white/[0.05] shrink-0">
        <div className="rounded-2xl border border-white/[0.07] bg-gradient-to-br from-[#1C1C22] to-[#17171B] p-3 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)] flex items-center gap-3">
          <div className="relative shrink-0">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#A61C24] via-[#C2410C] to-[#EAB308] p-[1.5px] shadow-md shadow-red-950/35">
              <div className="w-full h-full rounded-full bg-[#1C1818] flex items-center justify-center text-[13px] font-bold text-amber-200">
                {(userGoal.displayName || "B").slice(0, 1).toUpperCase()}
              </div>
            </div>
            <span
              aria-hidden="true"
              className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-[#19191E]"
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[13px] font-semibold text-zinc-100 truncate">
              {userGoal.displayName}
            </div>
            <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-amber-300/85 truncate">
              <span className="truncate">
                Mục tiêu {userGoal.targetScore} điểm TSA
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="no-print hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-[264px]">
        {content}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={onCloseMobile}
          />
          <div className="relative w-[276px] max-w-[85vw] h-full z-10">
            {content}
          </div>
        </div>
      )}
    </>
  );
}
