"use client";

import React from "react";
import type { ExamSection, PassageData, Question } from "@/types/exam";
import { SECTION_LABELS, SECTION_TIME_MINUTES } from "@/lib/curriculum";
import { PassageBlock } from "@/components/PassageBlock";
import { QuestionCard, QuestionSkeleton } from "@/components/QuestionCard";

interface ExamSheetProps {
  examCode: string;
  section?: ExamSection;
  passages: Record<1 | 2, PassageData | null>;
  isGenerating: boolean;
  userAnswers: Record<number, string>;
  onChangeAnswer: (questionId: number, value: string) => void;
  showAnswers: boolean;
  isGraded: boolean;
  isQuestionSaved?: (questionId: number) => boolean;
  onToggleSaveQuestion?: (passage: PassageData, question: Question) => void;
}

const WATERMARK_ROWS = Array.from({ length: 14 }, (_, r) => r);
const WATERMARK_COLS = Array.from({ length: 4 }, (_, c) => c);

export function ExamSheet({
  examCode,
  section = "science",
  passages,
  isGenerating,
  userAnswers,
  onChangeAnswer,
  showAnswers,
  isGraded,
  isQuestionSaved,
  onToggleSaveQuestion,
}: ExamSheetProps) {
  return (
    <div className="print-sheet-wrapper py-6 px-3 sm:px-6 pb-28">
      <div className="print-sheet relative mx-auto max-w-[850px] min-h-[1120px] bg-white text-neutral-900 shadow-[0_24px_70px_rgba(0,0,0,0.65)] overflow-hidden">
        {/* Diagonal repeating watermark */}
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-0 overflow-hidden z-0"
        >
          <div className="absolute -inset-[200px] flex flex-col justify-between gap-16 opacity-[0.045]">
            {WATERMARK_ROWS.map((r) => (
              <div
                key={r}
                className="flex justify-around items-center"
                style={{
                  transform: `translateX(${r % 2 === 0 ? "0px" : "90px"})`,
                }}
              >
                {WATERMARK_COLS.map((c) => (
                  <div
                    key={c}
                    className="-rotate-[32deg] text-[34px] font-black tracking-widest text-[#a61b1b] whitespace-nowrap"
                  >
                    TSA.AI
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Sheet Content */}
        <div className="relative z-10">
          {/* Top crimson bar */}
          <div className="flex items-stretch h-12 border-b border-neutral-200 bg-white">
            <div className="bg-[#9f1919] text-white flex items-center px-5 font-extrabold text-[13px] sm:text-[15px] tracking-wide shrink-0">
              KÌ THI ĐÁNH GIÁ TƯ DUY ĐHBKHN 2027
            </div>
            <div className="w-40 bg-[#b91c1c]/85 tsa-header-stripes hidden sm:block shrink-0" />
            <div className="flex-1 flex items-center justify-end px-4 sm:px-6 bg-white">
              <div className="flex items-center gap-1.5 font-black text-[18px] sm:text-[21px] tracking-tight">
                <span className="text-[#9f1919]">TSA</span>
                <span className="text-neutral-900">.AI</span>
              </div>
            </div>
          </div>

          {/* Main 2-column crimson banner */}
          <div className="px-6 sm:px-10 pt-5 pb-4">
            <div className="bg-[#b52323] text-white grid grid-cols-1 sm:grid-cols-[240px_1fr] items-center rounded-[2px] shadow-sm">
              <div className="py-4 px-5 text-center sm:border-r border-white/35">
                <div className="font-bold text-[12.5px] uppercase tracking-wider">
                  Hệ thống giáo dục TSA AI
                </div>
                <div className="text-[11.5px] opacity-95 mt-0.5 uppercase tracking-wide">
                  Kì thi đánh giá tư duy
                </div>
                <div className="mt-2.5 inline-block border border-white/80 px-3 py-1 rounded-[2px] text-[12px] font-bold tracking-widest">
                  MÃ ĐỀ: {examCode || "------"}
                </div>
              </div>
              <div className="py-4 px-6 text-center">
                <div className="font-extrabold text-[17px] sm:text-[19px] uppercase tracking-wide">
                  Kì thi đánh giá tư duy 2027
                </div>
                <div className="text-[13px] mt-1 font-medium">
                  Phần thi: {SECTION_LABELS[section]}
                </div>
                <div className="text-[12.5px] mt-0.5 opacity-95">
                  Thời gian làm bài: {SECTION_TIME_MINUTES[section]} phút
                </div>
                <div className="text-[12.5px] mt-0.5 opacity-95">
                  Số câu: 10 câu
                </div>
              </div>
            </div>
          </div>

          {/* Body: Ngữ liệu 1 (Câu 1-5) & Ngữ liệu 2 (Câu 6-10) */}
          <div className="px-6 sm:px-10 pb-10 space-y-6">
            {([1, 2] as const).map((idx) => {
              const p = passages[idx];
              const qNumbers = idx === 1 ? [1, 2, 3, 4, 5] : [6, 7, 8, 9, 10];
              return (
                <div key={idx}>
                  <PassageBlock
                    passageIndex={idx}
                    passage={p}
                    isLoading={isGenerating && !p}
                  />
                  <div className="divide-y divide-neutral-200/80">
                    {!p
                      ? qNumbers.map((num) => (
                          <QuestionSkeleton key={num} number={num} />
                        ))
                      : p.questions.map((q) => (
                          <QuestionCard
                            key={q.id}
                            question={q}
                            userAnswer={userAnswers[q.id] ?? ""}
                            onChangeAnswer={onChangeAnswer}
                            showAnswers={showAnswers}
                            isGraded={isGraded}
                            isSaved={isQuestionSaved?.(q.id)}
                            onToggleSave={
                              onToggleSaveQuestion
                                ? () => onToggleSaveQuestion(p, q)
                                : undefined
                            }
                          />
                        ))}
                  </div>
                </div>
              );
            })}

            {/* Footer line */}
            <div className="pt-4 border-t-2 border-[#a61b1b] flex items-center justify-between text-[12px] text-neutral-600">
              <span className="font-semibold text-[#a61b1b]">
                KÌ THI ĐÁNH GIÁ TƯ DUY TSA 2027 — TƯ DUY KHOA HỌC
              </span>
              <span className="font-medium">
                Mã đề: <strong>{examCode || "------"}</strong> • Trang in A4
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
