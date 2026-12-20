"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { PixelShiba } from "@/components/PixelShiba";
import { useAppStore } from "@/context/AppStoreContext";
import { SECTION_SHORT_LABELS } from "@/lib/curriculum";

export default function LichSuPage() {
  const { exams, userGoal, wrongQuestions } = useAppStore();

  const completedExams = useMemo(
    () =>
      exams
        .filter((e) => e.status === "completed")
        .sort((a, b) =>
          (b.completedAt ?? b.createdAt).localeCompare(
            a.completedAt ?? a.createdAt
          )
        ),
    [exams]
  );

  const stats = useMemo(() => {
    const totalQuestions = completedExams.reduce(
      (sum, e) => sum + e.totalQuestions,
      0
    );
    const totalCorrect = completedExams.reduce(
      (sum, e) => sum + (e.score ?? 0),
      0
    );
    const activeDates = new Set(
      completedExams.map((e) =>
        (e.completedAt ?? e.createdAt).slice(0, 10)
      )
    );
    const avgPct =
      totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;

    return {
      totalQuestions,
      totalCorrect,
      avgPct,
      activeDays: activeDates.size,
      activeDates,
    };
  }, [completedExams]);

  // Build 16 weeks (112 days) heatmap ending today
  const heatmapCells = useMemo(() => {
    const countsByDate: Record<string, number> = {};
    for (const e of completedExams) {
      const key = (e.completedAt ?? e.createdAt).slice(0, 10);
      countsByDate[key] = (countsByDate[key] ?? 0) + e.totalQuestions;
    }

    const cells: { date: string; count: number }[] = [];
    const today = new Date();
    for (let i = 111; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      cells.push({ date: key, count: countsByDate[key] ?? 0 });
    }
    return cells;
  }, [completedExams]);

  const unreviewedWrong = wrongQuestions.filter(
    (w) => w.status === "unreviewed"
  ).length;

  return (
    <AppShell title="Lịch sử làm bài">
      <div className="max-w-[1180px] w-full mx-auto px-5 sm:px-8 lg:px-10 py-8 sm:py-10 space-y-6">
        {/* Hero banner */}
        <div className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-gradient-to-br from-[#1C1B21] via-[#20181B] to-[#18181D] p-6 sm:p-7 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.055),0_18px_40px_-24px_rgba(0,0,0,0.85)] flex flex-wrap items-center justify-between gap-5">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -right-12 w-64 h-64 rounded-full bg-amber-500/[0.07] blur-3xl"
          />
          <div className="relative">
            <div className="text-[11px] font-medium uppercase tracking-[0.12em] text-amber-300/80 mb-2">
              Hành trình luyện thi
            </div>
            <h1 className="text-[26px] sm:text-[28px] font-bold tracking-tight text-white">
              Chào {userGoal.displayName}!
            </h1>
            <p className="text-[13.5px] text-zinc-400 mt-1.5 max-w-[540px] leading-relaxed">
              Xem lại các bài đã hoàn thành, theo dõi độ chính xác và duy trì nhịp luyện đề TSA mỗi ngày.
            </p>
          </div>
          <div className="relative rounded-2xl border border-white/[0.07] bg-[#141418]/75 p-1.5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)]">
            <PixelShiba compact mood={completedExams.length > 0 ? "happy" : "idle"} />
          </div>
        </div>

        {/* Heatmap + Stats */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.6fr_1fr] gap-5">
          <div className="tsa-card rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <h2 className="text-[15px] font-semibold text-white">
                Tiến độ học tập (16 tuần gần đây)
              </h2>
              <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                <span>Ít</span>
                <span className="w-2.5 h-2.5 rounded-[3px] bg-white/[0.06]" />
                <span className="w-2.5 h-2.5 rounded-[3px] bg-rose-400/50" />
                <span className="w-2.5 h-2.5 rounded-[3px] bg-amber-300/80" />
                <span className="w-2.5 h-2.5 rounded-[3px] bg-amber-100" />
                <span>Nhiều</span>
              </div>
            </div>

            <div className="grid grid-cols-16 gap-1.5">
              {heatmapCells.map((cell) => {
                const color =
                  cell.count === 0
                    ? "bg-white/[0.05]"
                    : cell.count <= 10
                    ? "bg-rose-400/55"
                    : cell.count <= 20
                    ? "bg-amber-300/80"
                    : "bg-amber-100";
                return (
                  <div
                    key={cell.date}
                    title={`${cell.date}: ${cell.count} câu`}
                    className={`aspect-square rounded-[4px] transition-colors ${color}`}
                  />
                );
              })}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-5 border-t border-white/[0.06] text-center">
              <div>
                <div className="text-[11px] uppercase tracking-[0.06em] text-zinc-500">
                  Ngày đã học
                </div>
                <div className="text-[19px] font-bold text-white mt-1 tabular-nums">
                  {stats.activeDays}
                </div>
              </div>
              <div>
                <div className="text-[11px] uppercase tracking-[0.06em] text-zinc-500">
                  Đề đã làm
                </div>
                <div className="text-[19px] font-bold text-white mt-1 tabular-nums">
                  {completedExams.length}
                </div>
              </div>
              <div>
                <div className="text-[11px] uppercase tracking-[0.06em] text-zinc-500">
                  Tổng câu
                </div>
                <div className="text-[19px] font-bold text-white mt-1 tabular-nums">
                  {stats.totalQuestions}
                </div>
              </div>
              <div>
                <div className="text-[11px] uppercase tracking-[0.06em] text-zinc-500">
                  Tỉ lệ đúng
                </div>
                <div className="text-[19px] font-bold text-amber-200 mt-1 tabular-nums">
                  {stats.avgPct}%
                </div>
              </div>
            </div>
          </div>

          <div className="tsa-card rounded-2xl p-6 flex flex-col justify-between">
            <div>
              <h2 className="text-[15px] font-semibold text-white mb-2.5">
                Nên luyện tiếp
              </h2>
              <p className="text-[13.5px] text-zinc-400 leading-relaxed">
                Bạn hiện có{" "}
                <strong className="text-rose-300 font-semibold tabular-nums">
                  {unreviewedWrong} câu sai
                </strong>{" "}
                chưa ôn trong Sổ câu sai. Hãy tạo đề ôn tập đẳng cấu để củng cố ngay!
              </p>
            </div>
            <div className="space-y-2.5 mt-6">
              <Link
                href="/so-cau-sai"
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-br from-amber-100 to-zinc-100 text-zinc-950 hover:from-amber-200 hover:to-white py-2.5 text-[13px] font-semibold shadow-sm transition"
              >
                Ôn Sổ câu sai <ChevronRight className="w-4 h-4" />
              </Link>
              <Link
                href="/tao-de"
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/[0.09] bg-white/[0.035] hover:bg-white/[0.075] py-2.5 text-[13px] font-medium text-zinc-200 transition"
              >
                Tạo đề mới
              </Link>
            </div>
          </div>
        </div>

        {/* Completed exams list */}
        <section>
          <div className="flex items-center justify-between mb-3.5">
            <h2 className="text-[16px] font-semibold text-white">
              Bài đã làm
            </h2>
            <span className="text-[12px] text-zinc-500 tabular-nums">
              {completedExams.length} đề
            </span>
          </div>

          {completedExams.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-white/[0.1] bg-[#16161B]/65 py-14 text-center text-[13.5px] text-zinc-400">
              Chưa có bài thi nào được nộp. Hãy vào mục{" "}
              <Link
                href="/tao-de"
                className="text-amber-200 hover:text-amber-100 underline underline-offset-4"
              >
                Tạo đề
              </Link>{" "}
              để bắt đầu!
            </div>
          ) : (
            <div className="space-y-3">
              {completedExams.map((exam) => {
                const pct =
                  exam.totalQuestions > 0
                    ? Math.round(((exam.score ?? 0) / exam.totalQuestions) * 100)
                    : 0;
                const barColor =
                  pct >= 80
                    ? "bg-emerald-400/90"
                    : pct >= 50
                    ? "bg-amber-300/90"
                    : "bg-rose-400/90";
                return (
                  <Link
                    key={exam.examCode}
                    href={`/de/${exam.examCode}?mode=result`}
                    className="group tsa-card tsa-card-hover rounded-2xl px-5 py-4 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="text-[14.5px] font-semibold text-zinc-100 group-hover:text-amber-200 transition-colors">
                        {SECTION_SHORT_LABELS[exam.section]}
                        <span className="mx-1.5 text-zinc-600">·</span>
                        <span className="font-mono text-[13px] text-zinc-300 group-hover:text-amber-200/90">
                          {exam.examCode}
                        </span>
                      </div>
                      <div className="text-[12px] text-zinc-500 mt-0.5 tabular-nums">
                        {new Date(
                          exam.completedAt ?? exam.createdAt
                        ).toLocaleString("vi-VN")}
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="w-36">
                        <div className="flex items-center justify-between text-[12px] mb-1.5 tabular-nums">
                          <span className="font-semibold text-zinc-100">
                            {exam.score ?? 0}/{exam.totalQuestions}
                          </span>
                          <span className="text-zinc-400">{pct}%</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-zinc-500 group-hover:text-amber-200 group-hover:translate-x-0.5 transition-all" />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
