"use client";

import React from "react";
import { Bookmark, CheckCircle2, XCircle } from "lucide-react";
import type { Question } from "@/types/exam";
import { MathText } from "@/components/MathText";
import {
  compareSingleAnswer,
  parseTrueFalseSequence,
} from "@/lib/compare-answers";

export function QuestionSkeleton({ number }: { number: number }) {
  return (
    <div className="py-3.5 border-b border-neutral-100 last:border-b-0">
      <div className="flex items-center gap-2 mb-2.5">
        <span className="inline-flex items-center justify-center w-5 h-5 rounded-[3px] bg-[#b91c1c] text-white text-[10px] font-extrabold tracking-tighter shrink-0">
          AI
        </span>
        <span className="font-bold text-[15px] text-neutral-900">
          Câu {number}.
        </span>
        <span className="text-[13.5px] italic text-neutral-500">
          Đang viết...
        </span>
      </div>
      <div className="space-y-2 pl-1">
        <div className="h-3 w-full rounded tsa-skeleton" />
        <div className="h-3 w-[82%] rounded tsa-skeleton" />
        <div className="h-3 w-[56%] rounded tsa-skeleton" />
      </div>
    </div>
  );
}

interface QuestionCardProps {
  question: Question;
  userAnswer: string;
  onChangeAnswer: (questionId: number, value: string) => void;
  showAnswers: boolean;
  isGraded: boolean;
  isSaved?: boolean;
  onToggleSave?: () => void;
}

export function QuestionCard({
  question,
  userAnswer,
  onChangeAnswer,
  showAnswers,
  isGraded,
  isSaved = false,
  onToggleSave,
}: QuestionCardProps) {
  const reveal = showAnswers || isGraded;
  const evaluation =
    isGraded && userAnswer
      ? compareSingleAnswer(
          question.type,
          question.correctAnswer,
          userAnswer,
          question.type === "true_false" ? question.options.length : 0
        )
      : null;

  const correctTfSeq =
    question.type === "true_false"
      ? parseTrueFalseSequence(question.correctAnswer)
      : [];

  const userTfValues = React.useMemo(() => {
    if (question.type !== "true_false") return [] as string[];
    const parts = userAnswer ? userAnswer.split(",").map((s) => s.trim()) : [];
    return question.options.map((_, i) => parts[i] ?? "");
  }, [question.options, question.type, userAnswer]);

  const handleTfToggle = (idx: number, val: "Đúng" | "Sai") => {
    const next = [...userTfValues];
    next[idx] = val;
    onChangeAnswer(question.id, next.join(", "));
  };

  return (
    <article className="py-4 border-b border-neutral-200/80 last:border-b-0 print-break-inside-avoid">
      {/* Stem */}
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="text-[15px] leading-relaxed text-neutral-900 flex-1">
          <span className="inline-flex items-center justify-center w-5 h-5 rounded-[3px] bg-[#b91c1c] text-white text-[10px] font-extrabold tracking-tighter mr-2 align-text-bottom">
            A
          </span>
          <span className="font-bold text-[#a61b1b] mr-1.5">
            Câu {question.id}.
          </span>
          <MathText text={question.content} />
          {isGraded && (
            <span className="ml-2 inline-flex items-center gap-1 align-middle no-print">
              {evaluation?.match ? (
                <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Đúng
                </span>
              ) : (
                <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-red-700 bg-red-50 border border-red-200 px-1.5 py-0.5 rounded">
                  <XCircle className="w-3.5 h-3.5" />{" "}
                  {userAnswer ? "Sai" : "Chưa làm"}
                </span>
              )}
            </span>
          )}
        </div>
        {onToggleSave && (
          <button
            type="button"
            onClick={onToggleSave}
            title={isSaved ? "Bỏ lưu câu hỏi" : "Lưu câu hỏi vào mục Câu đã lưu"}
            className={`no-print shrink-0 rounded-md p-1.5 border transition ${
              isSaved
                ? "border-amber-400 bg-amber-50 text-amber-600"
                : "border-neutral-200 bg-white text-neutral-400 hover:text-amber-600 hover:border-amber-300"
            }`}
          >
            <Bookmark
              className="w-3.5 h-3.5"
              fill={isSaved ? "currentColor" : "none"}
            />
          </button>
        )}
      </div>

      {/* Multiple Choice */}
      {question.type === "multiple_choice" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pl-1">
          {question.options.map((opt, idx) => {
            const letter = ["A", "B", "C", "D"][idx] ?? String(idx + 1);
            const cleanedOpt = opt.replace(/^[ABCD][.)]\s*/i, "").trim();
            const isSelected = userAnswer.toUpperCase() === letter;
            const isCorrectOpt =
              question.correctAnswer.trim().toUpperCase().startsWith(letter);

            let ringClass = "border-neutral-300 bg-white";
            let labelClass = "text-neutral-800 hover:bg-neutral-50 border-transparent";
            if (reveal && isCorrectOpt) {
              ringClass = "border-emerald-600 bg-emerald-600 text-white";
              labelClass = "border-emerald-300 bg-emerald-50/80 text-emerald-950";
            } else if (isGraded && isSelected && !isCorrectOpt) {
              ringClass = "border-red-600 bg-red-600 text-white";
              labelClass = "border-red-300 bg-red-50/80 text-red-950";
            } else if (isSelected) {
              ringClass = "border-[#a61b1b] bg-[#a61b1b]";
              labelClass = "border-[#a61b1b]/40 bg-red-50/40 text-neutral-900";
            }

            return (
              <button
                key={letter}
                type="button"
                onClick={() => onChangeAnswer(question.id, letter)}
                className={`flex items-start gap-2.5 text-left px-2.5 py-2 rounded-md border transition ${labelClass}`}
              >
                <span
                  className={`mt-0.5 w-4 h-4 rounded-full border-2 shrink-0 flex items-center justify-center ${ringClass}`}
                >
                  {isSelected && !reveal && (
                    <span className="w-1.5 h-1.5 rounded-full bg-white" />
                  )}
                </span>
                <span className="text-[14.5px] leading-snug">
                  <strong className="font-semibold mr-1">{letter}.</strong>
                  <MathText text={cleanedOpt} />
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* True / False table matching TSA printed exam format */}
      {question.type === "true_false" && (
        <div className="pl-1">
          <table className="w-full border-collapse border border-neutral-400 text-[14px]">
            <thead>
              <tr className="bg-neutral-50">
                <th className="border border-neutral-400 px-3 py-1.5 text-left font-semibold text-neutral-800">
                  Phát biểu
                </th>
                <th className="border border-neutral-400 px-3 py-1.5 w-16 text-center font-semibold text-neutral-800">
                  Đúng
                </th>
                <th className="border border-neutral-400 px-3 py-1.5 w-16 text-center font-semibold text-neutral-800">
                  Sai
                </th>
              </tr>
            </thead>
            <tbody>
              {question.options.map((stmt, idx) => {
                const chosen = userTfValues[idx];
                const expectedBool = correctTfSeq[idx];
                const expectedStr =
                  expectedBool === true
                    ? "Đúng"
                    : expectedBool === false
                    ? "Sai"
                    : "";

                return (
                  <tr key={idx} className="bg-white">
                    <td className="border border-neutral-400 px-3 py-2 text-neutral-900">
                      <MathText text={stmt} />
                    </td>
                    {(["Đúng", "Sai"] as const).map((choice) => {
                      const isPicked = chosen === choice;
                      const isExpected = reveal && expectedStr === choice;
                      return (
                        <td
                          key={choice}
                          className={`border border-neutral-400 text-center align-middle ${
                            isExpected ? "bg-emerald-50" : ""
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => handleTfToggle(idx, choice)}
                            aria-label={`Mệnh đề ${idx + 1}: ${choice}`}
                            className={`mx-auto w-5 h-5 rounded-full border-2 flex items-center justify-center transition ${
                              isExpected
                                ? "border-emerald-600 bg-emerald-600"
                                : isPicked
                                ? isGraded && expectedStr && !isExpected
                                  ? "border-red-600 bg-red-600"
                                  : "border-[#a61b1b] bg-[#a61b1b]"
                                : "border-neutral-300 bg-neutral-100 hover:border-neutral-500"
                            }`}
                          >
                            {(isPicked || isExpected) && (
                              <span className="w-1.5 h-1.5 rounded-full bg-white" />
                            )}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Fill in the blank */}
      {question.type === "fill_blank" && (
        <div className="pl-1 flex flex-wrap items-center gap-3">
          <span className="text-[14.5px] font-medium text-neutral-700">
            Điền đáp án:
          </span>
          <input
            type="text"
            value={userAnswer}
            onChange={(e) => onChangeAnswer(question.id, e.target.value)}
            placeholder="Nhập đáp án..."
            className="border-b-2 border-[#a61b1b] bg-transparent px-2 py-0.5 text-[15px] font-semibold text-neutral-900 focus:outline-none focus:border-red-800 w-44"
          />
          {reveal && (
            <span className="text-[13.5px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
              Đáp án: <MathText text={question.correctAnswer} />
            </span>
          )}
        </div>
      )}

      {/* Explanation Panel */}
      {reveal && question.explanation && (
        <div className="mt-3 ml-1 rounded-md border border-emerald-200 bg-emerald-50/60 px-3.5 py-2.5 text-[13.5px] leading-relaxed text-neutral-800">
          <div className="font-bold text-emerald-900 mb-1">
            Đáp án đúng:{" "}
            <span className="underline decoration-emerald-500">
              {question.correctAnswer}
            </span>
          </div>
          <div className="text-neutral-800">
            <strong className="text-neutral-900">Lời giải: </strong>
            <MathText text={question.explanation} />
          </div>
        </div>
      )}
    </article>
  );
}
