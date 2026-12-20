"use client";

import React from "react";
import type { PassageData } from "@/types/exam";
import { RichScientificContent } from "@/components/MathText";

interface PassageBlockProps {
  passageIndex: 1 | 2;
  passage: PassageData | null;
  isLoading: boolean;
}

export function PassageBlock({
  passageIndex,
  passage,
  isLoading,
}: PassageBlockProps) {
  return (
    <section className="mb-4">
      {/* Full-width crimson header bar matching printed TSA style */}
      <div className="bg-[#a61b1b] text-white text-center font-bold text-[15px] py-1.5 px-4 tracking-wide rounded-[2px] flex items-center justify-center relative">
        <span>Ngữ liệu {passageIndex}</span>
        {passage && (
          <span className="absolute right-3 text-[11px] font-medium bg-white/15 px-2 py-0.5 rounded-sm">
            {passage.subject}
          </span>
        )}
      </div>

      {!passage ? (
        <div className="pt-3 pb-4 px-1">
          <div className="text-[13.5px] italic text-neutral-500 mb-3">
            {isLoading ? "Đang viết ngữ liệu..." : "Chờ khởi tạo ngữ liệu..."}
          </div>
          <div className="space-y-2.5">
            <div className="h-3 w-full rounded tsa-skeleton" />
            <div className="h-3 w-[95%] rounded tsa-skeleton" />
            <div className="h-3 w-[88%] rounded tsa-skeleton" />
            <div className="h-3 w-[92%] rounded tsa-skeleton" />
          </div>
        </div>
      ) : (
        <div className="pt-4 pb-3 px-1">
          <p className="text-[13.5px] italic text-neutral-600 mb-2">
            Dựa vào thông tin dưới đây và trả lời các câu hỏi từ câu{" "}
            {passageIndex === 1 ? "1 đến câu 5" : "6 đến câu 10"}:
          </p>
          <h2 className="text-center font-extrabold text-[17px] uppercase text-[#a61b1b] tracking-tight mb-3">
            {passage.title}
          </h2>
          <RichScientificContent content={passage.passage} />
          <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] text-neutral-500 border-b border-dashed border-neutral-300 pb-2.5">
            <span>Nguồn tham khảo: {passage.sourceTitle}</span>
            <span>•</span>
            <span
              className={
                passage.verified
                  ? "text-emerald-700 font-medium"
                  : "text-amber-700 font-medium"
              }
            >
              {passage.verified
                ? "✓ Đã kiểm định độc lập (5/5)"
                : "Bản tốt nhất sau vòng lặp kiểm định"}
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
