"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Download,
  LayoutGrid,
  List,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ExamConfigModal } from "@/components/ExamConfigModal";
import { useAppStore } from "@/context/AppStoreContext";
import {
  SCOPE_BADGE_LABELS,
  SECTION_SHORT_LABELS,
} from "@/lib/curriculum";
import type { ExamConfig, ExamSection } from "@/types/exam";

const DEFAULT_MODAL_CONFIG: ExamConfig = {
  section: "science",
  scope: "full",
  selectedTopics: [],
  difficulty: "standard",
  mode: "standard",
  subjectFilter: "all",
};

function generateClientCode(): string {
  const chars = "0123456789ABCDEF";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function formatDateTime(iso: string): string {
  try {
    const d = new Date(iso);
    const hh = d.getHours().toString().padStart(2, "0");
    const mm = d.getMinutes().toString().padStart(2, "0");
    const dd = d.getDate().toString().padStart(2, "0");
    const mo = (d.getMonth() + 1).toString().padStart(2, "0");
    const yyyy = d.getFullYear();
    return `${hh}:${mm} ${dd}/${mo}/${yyyy}`;
  } catch {
    return iso;
  }
}

export default function TaoDePage() {
  const router = useRouter();
  const { exams, setPendingGeneration, deleteExam } = useAppStore();
  const [modalOpen, setModalOpen] = useState(false);
  const [config, setConfig] = useState<ExamConfig>(DEFAULT_MODAL_CONFIG);
  const [sectionFilter, setSectionFilter] = useState<"all" | ExamSection>("all");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  const filteredExams = useMemo(() => {
    if (sectionFilter === "all") return exams;
    return exams.filter((e) => e.section === sectionFilter);
  }, [exams, sectionFilter]);

  const handleStartCreateExam = () => {
    const examCode = generateClientCode();
    setPendingGeneration({
      examCode,
      config: { ...config, examCode },
    });
    setModalOpen(false);
    router.push(`/de/${examCode}?generate=1`);
  };

  return (
    <AppShell title="Tạo đề">
      <div className="max-w-[1220px] w-full mx-auto px-5 sm:px-8 lg:px-10 py-8 sm:py-10">
        {/* Header bar */}
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.12em] text-amber-300/80 mb-2">
              <Sparkles className="w-3 h-3" />
              Ngân hàng đề AI
            </div>
            <h1 className="text-[26px] sm:text-[28px] font-bold tracking-tight text-white">
              Tạo đề thi TSA
            </h1>
            <p className="text-[13.5px] text-zinc-400 mt-1">
              Sinh đề thi theo phần thi, chuyên đề hoặc chương SGK Lớp 10–12 bằng AI đa tác tử
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <select
              value={sectionFilter}
              onChange={(e) =>
                setSectionFilter(e.target.value as "all" | ExamSection)
              }
              className="tsa-control rounded-xl px-3.5 py-2 text-[13px]"
            >
              <option value="all">Tất cả phần thi</option>
              <option value="math">Tư duy Toán học</option>
              <option value="reading">Tư duy Đọc hiểu</option>
              <option value="science">Tư duy Khoa học</option>
            </select>

            <div className="flex items-center rounded-xl border border-white/[0.07] bg-[#16161B] p-1">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                aria-label="Hiển thị lưới"
                className={`rounded-lg p-1.5 transition ${
                  viewMode === "grid"
                    ? "bg-white/[0.09] text-amber-200 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)]"
                    : "text-zinc-500 hover:text-zinc-200"
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                aria-label="Hiển thị danh sách"
                className={`rounded-lg p-1.5 transition ${
                  viewMode === "list"
                    ? "bg-white/[0.09] text-amber-200 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)]"
                    : "text-zinc-500 hover:text-zinc-200"
                }`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Grid / List View */}
        <div
          className={
            viewMode === "grid"
              ? "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5"
              : "flex flex-col gap-3.5"
          }
        >
          {/* "+ Tạo đề" Hero Card */}
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className={`group relative overflow-hidden rounded-2xl border border-dashed border-white/[0.14] hover:border-amber-400/[0.45] bg-gradient-to-br from-[#1B1B20] via-[#1B191E] to-[#17161B] hover:from-[#211E1E] hover:to-[#1B1A1F] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)] transition-all duration-200 flex items-center justify-center text-center ${
              viewMode === "grid"
                ? "min-h-[240px] p-7 flex-col"
                : "py-5 px-6 flex-row gap-4 justify-start"
            }`}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-12 -right-12 w-32 h-32 rounded-full bg-amber-500/[0.07] blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"
            />
            <span className="relative w-12 h-12 rounded-2xl bg-gradient-to-br from-rose-500/[0.18] to-amber-500/[0.14] border border-amber-400/[0.25] flex items-center justify-center text-amber-200 group-hover:scale-105 group-hover:border-amber-300/[0.45] transition-all duration-200 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.1)]">
              <Plus className="w-5 h-5" />
            </span>
            <div className={viewMode === "grid" ? "relative mt-3.5" : "relative text-left"}>
              <div className="text-[16px] font-semibold text-zinc-100 group-hover:text-white transition">
                Tạo đề mới
              </div>
              <div className="text-[12.5px] text-zinc-400 mt-1">
                Chọn phần thi, khối lớp 10–12 & độ khó TSA
              </div>
            </div>
          </button>

          {/* Exam Cards */}
          {filteredExams.map((exam) => {
            const isCompleted = exam.status === "completed";
            const scopeLabel = SCOPE_BADGE_LABELS[exam.scope] ?? "Cấu trúc TSA";
            const sectionLabel =
              SECTION_SHORT_LABELS[exam.section] ?? "Tư duy Khoa học";

            return (
              <article
                key={exam.examCode}
                className="group tsa-card tsa-card-hover rounded-2xl p-5 sm:p-6 flex flex-col justify-between"
              >
                <div>
                  {/* Card title + Actions */}
                  <div className="flex items-start justify-between gap-3 mb-5">
                    <div className="min-w-0">
                      <h2 className="text-[15.5px] font-semibold text-zinc-100 leading-snug group-hover:text-white transition">
                        {sectionLabel}
                      </h2>
                      <div className="mt-1 inline-flex items-center gap-1.5 text-[11.5px] font-mono text-amber-300/90">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-400/70" />
                        Mã đề {exam.examCode}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          router.push(`/de/${exam.examCode}?print=1`)
                        }
                        title="Tải PDF / In đề"
                        className="rounded-lg p-1.5 text-zinc-400 hover:text-white hover:bg-white/[0.07] transition"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteExam(exam.examCode)}
                        title="Xóa đề"
                        className="opacity-0 group-hover:opacity-100 rounded-lg p-1.5 text-zinc-500 hover:text-rose-300 hover:bg-rose-500/[0.1] transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Metadata rows */}
                  <div className="space-y-2.5 text-[12.5px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-zinc-500">Phạm vi</span>
                      <span className="rounded-lg border border-teal-400/[0.2] bg-teal-500/[0.09] px-2.5 py-0.5 text-[11px] font-medium text-teal-200/95">
                        {scopeLabel}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-zinc-500">Trạng thái</span>
                      <span
                        className={`rounded-lg border px-2.5 py-0.5 text-[11px] font-medium ${
                          isCompleted
                            ? "border-emerald-400/[0.22] bg-emerald-500/[0.1] text-emerald-200/95"
                            : "border-white/[0.08] bg-white/[0.035] text-zinc-300"
                        }`}
                      >
                        {isCompleted ? "Đã làm" : "Chưa làm"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-zinc-500">Số câu</span>
                      <span className="font-medium text-zinc-200 tabular-nums">
                        {exam.totalQuestions} câu
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-zinc-500">Ngày tạo</span>
                      <span className="text-zinc-300 tabular-nums">
                        {formatDateTime(exam.createdAt)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Action buttons */}
                <div className="mt-5 pt-4 border-t border-white/[0.06] flex items-center justify-between gap-3">
                  {isCompleted ? (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          router.push(`/de/${exam.examCode}?mode=result`)
                        }
                        className="text-[12.5px] font-medium text-zinc-300 hover:text-amber-200 transition tabular-nums"
                      >
                        Xem kết quả ({exam.score ?? 0}/{exam.totalQuestions})
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          router.push(`/de/${exam.examCode}?retry=1`)
                        }
                        className="rounded-xl border border-white/[0.1] bg-zinc-100 text-zinc-950 hover:bg-amber-50 px-4 py-1.5 text-[12.5px] font-semibold transition"
                      >
                        Làm lại
                      </button>
                    </>
                  ) : (
                    <>
                      <span className="text-[11.5px] text-zinc-500">
                        Sẵn sàng
                      </span>
                      <button
                        type="button"
                        onClick={() => router.push(`/de/${exam.examCode}`)}
                        className="rounded-xl bg-gradient-to-br from-amber-100 to-zinc-100 text-zinc-950 hover:from-amber-200 hover:to-white px-4 py-1.5 text-[12.5px] font-semibold shadow-sm transition"
                      >
                        Bắt đầu
                      </button>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>

      <ExamConfigModal
        open={modalOpen}
        config={config}
        onChangeConfig={setConfig}
        onClose={() => setModalOpen(false)}
        onSubmit={handleStartCreateExam}
      />
    </AppShell>
  );
}
