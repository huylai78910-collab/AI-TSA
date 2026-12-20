"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckSquare,
  Eye,
  EyeOff,
  Plus,
  Printer,
  Sparkles,
} from "lucide-react";
import type { ExamSection } from "@/types/exam";
import { SECTION_LABELS } from "@/lib/curriculum";

interface TopBarProps {
  examCode: string;
  section?: ExamSection;
  isGenerating: boolean;
  hasFullExam: boolean;
  showAnswers: boolean;
  isGraded: boolean;
  score: { correct: number; total: number } | null;
  onToggleAnswers: () => void;
  onGrade: () => void;
  onPrint: () => void;
  onOpenConfig: () => void;
}

export function TopBar({
  examCode,
  section = "science",
  isGenerating,
  hasFullExam,
  showAnswers,
  isGraded,
  score,
  onToggleAnswers,
  onGrade,
  onPrint,
  onOpenConfig,
}: TopBarProps) {
  return (
    <header className="no-print sticky top-0 z-40 border-b border-white/10 bg-[#181818]/95 backdrop-blur-md">
      <div className="max-w-[1280px] mx-auto px-4 h-14 flex items-center justify-between gap-3">
        {/* Left: Back & Brand */}
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/tao-de"
            className="rounded-lg p-1.5 text-neutral-400 hover:text-white hover:bg-white/10 transition shrink-0"
            title="Quay lại danh sách đề"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="flex items-center gap-1 font-black text-[18px] tracking-tight shrink-0">
            <span className="text-amber-400">TSA</span>
            <span className="text-red-500">.Ai</span>
          </div>
          <div className="h-5 w-px bg-white/15 hidden sm:block" />
          <div className="min-w-0 hidden sm:block">
            <div className="text-[13px] font-semibold text-neutral-100 truncate">
              {SECTION_LABELS[section]}
            </div>
            <div className="text-[11px] text-neutral-400 truncate">
              Mã đề {examCode || "------"} •{" "}
              {isGenerating
                ? "Đang dàn trang..."
                : hasFullExam
                ? "Đã hoàn tất & sẵn sàng làm bài"
                : "Chưa tạo đề"}
            </div>
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {isGraded && score && (
            <div className="hidden md:flex items-center gap-1.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-1 text-[12px] font-semibold text-emerald-300">
              Điểm: {score.correct}/{score.total}
            </div>
          )}

          {hasFullExam && (
            <>
              <button
                type="button"
                onClick={onGrade}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 px-3 py-1.5 text-[12.5px] font-medium text-neutral-100 transition"
              >
                <CheckSquare className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Nộp & chấm</span>
              </button>
              <button
                type="button"
                onClick={onToggleAnswers}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 px-3 py-1.5 text-[12.5px] font-medium text-neutral-100 transition"
              >
                {showAnswers ? (
                  <>
                    <EyeOff className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Ẩn đáp án</span>
                  </>
                ) : (
                  <>
                    <Eye className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Đáp án</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={onPrint}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 px-3 py-1.5 text-[12.5px] font-medium text-neutral-100 transition"
              >
                <Printer className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Tải PDF</span>
              </button>
            </>
          )}

          <button
            type="button"
            disabled={isGenerating}
            onClick={onOpenConfig}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#B91C1C] hover:bg-[#991B1B] disabled:opacity-50 px-3.5 py-1.5 text-[12.5px] font-semibold text-white transition"
          >
            {isGenerating ? (
              <>
                <Sparkles className="w-3.5 h-3.5 animate-pulse" />
                <span>Đang tạo...</span>
              </>
            ) : (
              <>
                <Plus className="w-3.5 h-3.5" />
                <span>Đề mới</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
