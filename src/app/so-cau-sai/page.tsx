"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpenCheck,
  Check,
  MessageSquare,
  RotateCcw,
  Sparkles,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { MathText } from "@/components/MathText";
import { useAppStore } from "@/context/AppStoreContext";
import { SECTION_SHORT_LABELS } from "@/lib/curriculum";
import type { ExamSection, WrongQuestionItem } from "@/types/exam";

function generateClientCode(): string {
  const chars = "0123456789ABCDEF";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export default function SoCauSaiPage() {
  const router = useRouter();
  const {
    wrongQuestions,
    markWrongQuestionStatus,
    deleteWrongQuestion,
    setPendingChatDraft,
    setPendingGeneration,
  } = useAppStore();

  const [tab, setTab] = useState<"unreviewed" | "understood" | "all">(
    "unreviewed"
  );
  const [sectionFilter, setSectionFilter] = useState<"all" | ExamSection>("all");
  const [subjectFilter, setSubjectFilter] = useState<string>("all");
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const subjects = useMemo(() => {
    const set = new Set<string>();
    for (const w of wrongQuestions) {
      if (w.subject) set.add(w.subject);
    }
    return Array.from(set);
  }, [wrongQuestions]);

  const counts = useMemo(
    () => ({
      unreviewed: wrongQuestions.filter((w) => w.status === "unreviewed").length,
      understood: wrongQuestions.filter((w) => w.status === "understood").length,
      all: wrongQuestions.length,
    }),
    [wrongQuestions]
  );

  const filtered = useMemo(() => {
    return wrongQuestions.filter((w) => {
      if (tab !== "all" && w.status !== tab) return false;
      if (sectionFilter !== "all" && w.section !== sectionFilter) return false;
      if (subjectFilter !== "all" && w.subject !== subjectFilter) return false;
      return true;
    });
  }, [sectionFilter, subjectFilter, tab, wrongQuestions]);

  const toggleExplain = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleAskShiba = (w: WrongQuestionItem) => {
    const optText =
      w.question.options.length > 0
        ? "\n" + w.question.options.map((o, i) => `- (${i + 1}) ${o}`).join("\n")
        : "";
    setPendingChatDraft({
      text: `Hãy giải thích thật dễ hiểu câu hỏi tôi làm sai sau đây và chỉ ra mẹo tránh bẫy:\n\n[${w.subject} - Đề ${w.examCode}]\n${w.question.content}${optText}\n\nĐáp án tôi chọn: ${w.userAnswer || "(Bỏ trống)"}\nĐáp án đúng: ${w.question.correctAnswer}`,
      skillId: w.section === "science" ? "tsa_science" : "tsa_strategy",
    });
    router.push("/chat");
  };

  const handleCreateReviewExam = () => {
    const pool = filtered.length > 0 ? filtered : wrongQuestions;
    if (pool.length === 0) return;
    const examCode = generateClientCode();
    const dominantSection = pool[0].section ?? "science";

    setPendingGeneration({
      examCode,
      config: {
        examCode,
        section: dominantSection,
        scope: "review_wrong",
        selectedTopics: ["Đề ôn tập đẳng cấu từ Sổ câu sai"],
        difficulty: "standard",
        mode: "standard",
        subjectFilter: "all",
        reviewQuestions: pool.slice(0, 10),
      },
    });
    router.push(`/de/${examCode}?generate=1`);
  };

  return (
    <AppShell title="Sổ câu sai">
      <div className="max-w-[1180px] w-full mx-auto px-5 sm:px-8 lg:px-10 py-8 sm:py-10">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4 mb-7">
          <div>
            <div className="text-[11px] font-medium uppercase tracking-[0.12em] text-rose-300/80 mb-2">
              Ôn tập trọng tâm
            </div>
            <h1 className="text-[26px] sm:text-[28px] font-bold tracking-tight text-white">
              Sổ câu sai
            </h1>
            <p className="text-[13.5px] text-zinc-400 mt-1">
              Tự động gom mọi câu làm sai & bỏ trống khi nộp bài để củng cố lại
            </p>
          </div>

          <button
            type="button"
            disabled={filtered.length === 0 && wrongQuestions.length === 0}
            onClick={handleCreateReviewExam}
            className="tsa-cta-crimson inline-flex items-center gap-2 rounded-xl disabled:opacity-40 disabled:cursor-not-allowed px-4.5 py-2.5 text-[13px] font-semibold text-white"
          >
            <Sparkles className="w-4 h-4 text-amber-200" />
            <span>Tạo đề ôn tập từ các câu sai này</span>
          </button>
        </div>

        {/* Tabs & Filters */}
        <div className="flex flex-wrap items-center gap-3 mb-6">
          <div className="inline-flex items-center rounded-xl border border-white/[0.07] bg-[#16161B] p-1 gap-1">
            {(
              [
                { id: "unreviewed", label: "Chưa ôn", count: counts.unreviewed },
                { id: "understood", label: "Đã hiểu", count: counts.understood },
                { id: "all", label: "Tất cả", count: counts.all },
              ] as const
            ).map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition ${
                    active
                      ? "bg-white/[0.09] text-white shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)]"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  <span>{item.label}</span>
                  <span
                    className={`text-[11px] tabular-nums ${
                      active ? "text-amber-200" : "text-zinc-600"
                    }`}
                  >
                    {item.count}
                  </span>
                </button>
              );
            })}
          </div>

          <select
            value={sectionFilter}
            onChange={(e) =>
              setSectionFilter(e.target.value as "all" | ExamSection)
            }
            className="tsa-control rounded-xl px-3.5 py-2 text-[12.5px]"
          >
            <option value="all">Tất cả phần thi</option>
            <option value="math">Tư duy Toán học</option>
            <option value="reading">Tư duy Đọc hiểu</option>
            <option value="science">Tư duy Khoa học</option>
          </select>

          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="tsa-control rounded-xl px-3.5 py-2 text-[12.5px]"
          >
            <option value="all">Tất cả môn học</option>
            {subjects.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        {/* Question cards */}
        {filtered.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-white/[0.1] bg-[#16161B]/65 py-20 px-6 text-center">
            <span className="w-14 h-14 rounded-2xl bg-emerald-500/[0.08] border border-emerald-400/[0.18] flex items-center justify-center mx-auto mb-4">
              <BookOpenCheck className="w-6 h-6 text-emerald-300/80" />
            </span>
            <div className="text-[15.5px] font-semibold text-zinc-200">
              Không có câu sai nào trong mục này
            </div>
            <p className="text-[13px] text-zinc-500 mt-1.5 max-w-[420px] mx-auto leading-relaxed">
              Làm đề thi và bấm &ldquo;Nộp & chấm&rdquo; để hệ thống tự động thống kê những câu cần ôn tập.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {filtered.map((w) => {
              const isOpen = Boolean(expandedIds[w.id]);
              const isBlank = !w.userAnswer.trim();

              return (
                <article
                  key={w.id}
                  className="tsa-card tsa-card-hover rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-3.5">
                      <div className="text-[12px] text-zinc-400 leading-snug">
                        <strong className="text-zinc-200 font-semibold">
                          {SECTION_SHORT_LABELS[w.section]}
                        </strong>
                        <span className="mx-1.5 text-zinc-600">·</span>
                        {w.subject}
                        <span className="mx-1.5 text-zinc-600">·</span>
                        Câu {w.question.id} ({w.examCode})
                      </div>
                      <span
                        className={`shrink-0 rounded-lg border px-2.5 py-0.5 text-[10.5px] font-medium ${
                          isBlank
                            ? "border-amber-400/[0.25] bg-amber-500/[0.1] text-amber-200"
                            : "border-rose-400/[0.25] bg-rose-500/[0.1] text-rose-200"
                        }`}
                      >
                        {isBlank ? "Bỏ trống" : "Làm sai"}
                      </span>
                    </div>

                    <div className="text-[14px] leading-relaxed text-zinc-100">
                      <MathText text={w.question.content} />
                    </div>

                    {w.question.options.length > 0 && (
                      <ul className="mt-3 space-y-1.5 text-[12.5px] text-zinc-400">
                        {w.question.options.map((opt, idx) => (
                          <li key={idx} className="leading-snug">
                            <MathText text={opt} />
                          </li>
                        ))}
                      </ul>
                    )}

                    <div className="mt-4 flex flex-wrap items-center gap-2.5 text-[12px]">
                      <span className="rounded-lg border border-rose-400/[0.16] bg-rose-500/[0.06] px-2.5 py-1 text-rose-200/90">
                        Bạn chọn:{" "}
                        <strong className="font-semibold">
                          {w.userAnswer || "(Trống)"}
                        </strong>
                      </span>
                      <span className="rounded-lg border border-emerald-400/[0.16] bg-emerald-500/[0.06] px-2.5 py-1 text-emerald-200/90">
                        Đáp án đúng:{" "}
                        <strong className="font-semibold">
                          {w.question.correctAnswer}
                        </strong>
                      </span>
                    </div>

                    {isOpen && (
                      <div className="mt-3.5 rounded-xl border border-emerald-400/[0.2] bg-emerald-950/[0.22] p-3.5 text-[12.5px] leading-relaxed text-zinc-200 animate-fade-in">
                        <strong className="text-emerald-300 font-semibold">
                          Lời giải:{" "}
                        </strong>
                        <MathText text={w.question.explanation} />
                      </div>
                    )}
                  </div>

                  {/* Card Actions */}
                  <div className="pt-3.5 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleExplain(w.id)}
                        className="rounded-xl border border-white/[0.08] bg-white/[0.04] hover:bg-white/[0.08] px-3 py-1.5 text-[12px] font-medium text-zinc-200 transition"
                      >
                        {isOpen ? "Ẩn lời giải" : "Lời giải"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAskShiba(w)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/[0.16] bg-amber-500/[0.06] hover:bg-amber-500/[0.12] px-3 py-1.5 text-[12px] font-medium text-amber-200 transition"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        Hỏi Shiba
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteWrongQuestion(w.id)}
                        title="Xóa khỏi sổ"
                        className="rounded-xl p-1.5 text-zinc-500 hover:text-rose-300 hover:bg-rose-500/[0.1] transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {w.status === "unreviewed" ? (
                      <button
                        type="button"
                        onClick={() => markWrongQuestionStatus(w.id, "understood")}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/[0.25] bg-emerald-500/[0.1] hover:bg-emerald-500/[0.18] px-3 py-1.5 text-[12px] font-medium text-emerald-200 transition"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Đã hiểu
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => markWrongQuestionStatus(w.id, "unreviewed")}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.04] hover:bg-white/[0.08] px-3 py-1.5 text-[12px] font-medium text-zinc-300 transition"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Ôn lại
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
