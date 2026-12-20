"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Bookmark, BookmarkX, MessageSquare } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { MathText } from "@/components/MathText";
import { useAppStore } from "@/context/AppStoreContext";
import { SECTION_SHORT_LABELS } from "@/lib/curriculum";
import type { ExamSection, SavedQuestionItem } from "@/types/exam";

export default function CauDaLuuPage() {
  const router = useRouter();
  const { savedQuestions, toggleSaveQuestion, setPendingChatDraft } =
    useAppStore();
  const [sectionFilter, setSectionFilter] = useState<"all" | ExamSection>("all");
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const filtered = useMemo(() => {
    if (sectionFilter === "all") return savedQuestions;
    return savedQuestions.filter((s) => s.section === sectionFilter);
  }, [savedQuestions, sectionFilter]);

  const handleAskShiba = (item: SavedQuestionItem) => {
    setPendingChatDraft({
      text: `Phân tích giúp mình câu hỏi đã lưu này:\n\n[${item.subject} - Đề ${item.examCode}]\n${item.question.content}\n\nĐáp án đúng: ${item.question.correctAnswer}`,
      skillId: item.section === "science" ? "tsa_science" : "tsa_strategy",
    });
    router.push("/chat");
  };

  return (
    <AppShell title="Câu đã lưu">
      <div className="max-w-[1180px] w-full mx-auto px-5 sm:px-8 lg:px-10 py-8 sm:py-10">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-7">
          <div>
            <div className="text-[11px] font-medium uppercase tracking-[0.12em] text-amber-300/80 mb-2">
              Bộ sưu tập câu hay
            </div>
            <h1 className="text-[26px] sm:text-[28px] font-bold tracking-tight text-white">
              Câu đã lưu
            </h1>
            <p className="text-[13.5px] text-zinc-400 mt-1">
              {savedQuestions.length} câu hỏi được đánh dấu để xem lại nhanh trước kỳ thi
            </p>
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
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-white/[0.1] bg-[#16161B]/65 py-20 px-6 text-center">
            <span className="w-14 h-14 rounded-2xl bg-amber-500/[0.08] border border-amber-400/[0.18] flex items-center justify-center mx-auto mb-4">
              <Bookmark className="w-6 h-6 text-amber-300/80" />
            </span>
            <div className="text-[15.5px] font-semibold text-zinc-200">
              Chưa có câu hỏi nào được lưu
            </div>
            <p className="text-[13px] text-zinc-500 mt-1.5 max-w-[420px] mx-auto leading-relaxed">
              Trong tờ đề thi, bấm biểu tượng bookmark ở góc phải mỗi câu để lưu lại tại đây.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {filtered.map((item) => {
              const isOpen = Boolean(expandedIds[item.id]);
              return (
                <article
                  key={item.id}
                  className="tsa-card tsa-card-hover rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-3.5 text-[12px] text-zinc-400">
                      <span className="leading-snug">
                        <strong className="text-zinc-200 font-semibold">
                          {SECTION_SHORT_LABELS[item.section]}
                        </strong>
                        <span className="mx-1.5 text-zinc-600">·</span>
                        {item.subject}
                        <span className="mx-1.5 text-zinc-600">·</span>
                        Câu {item.question.id} ({item.examCode})
                      </span>
                      <span className="rounded-lg bg-amber-500/[0.1] border border-amber-400/[0.22] px-2.5 py-0.5 text-[10.5px] font-medium text-amber-200 shrink-0">
                        Đã lưu
                      </span>
                    </div>

                    <div className="text-[14px] leading-relaxed text-zinc-100">
                      <MathText text={item.question.content} />
                    </div>

                    {isOpen && (
                      <div className="mt-3.5 rounded-xl border border-emerald-400/[0.2] bg-emerald-950/[0.22] p-3.5 text-[12.5px] leading-relaxed text-zinc-200 animate-fade-in">
                        <div className="font-semibold text-emerald-300 mb-1">
                          Đáp án đúng: {item.question.correctAnswer}
                        </div>
                        <MathText text={item.question.explanation} />
                      </div>
                    )}
                  </div>

                  <div className="pt-3.5 border-t border-white/[0.06] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedIds((prev) => ({
                            ...prev,
                            [item.id]: !prev[item.id],
                          }))
                        }
                        className="rounded-xl border border-white/[0.08] bg-white/[0.04] hover:bg-white/[0.08] px-3 py-1.5 text-[12px] font-medium text-zinc-200 transition"
                      >
                        {isOpen ? "Ẩn lời giải" : "Lời giải"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAskShiba(item)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/[0.16] bg-amber-500/[0.06] hover:bg-amber-500/[0.12] px-3 py-1.5 text-[12px] font-medium text-amber-200 transition"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        Hỏi Shiba
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        toggleSaveQuestion({
                          examCode: item.examCode,
                          section: item.section,
                          subject: item.subject,
                          passageTitle: item.passageTitle,
                          passageContent: item.passageContent,
                          question: item.question,
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.03] hover:bg-rose-500/[0.12] hover:text-rose-200 hover:border-rose-400/[0.25] px-3 py-1.5 text-[12px] font-medium text-zinc-400 transition"
                    >
                      <BookmarkX className="w-3.5 h-3.5" />
                      Bỏ lưu
                    </button>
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
