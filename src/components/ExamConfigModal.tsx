"use client";

import React, { useMemo, useState } from "react";
import { Check, Clock, ShieldCheck, Sparkles, X } from "lucide-react";
import type {
  ExamConfig,
  ExamDifficulty,
  ExamMode,
  ExamScope,
  ExamSection,
} from "@/types/exam";
import {
  CHAPTERS_BY_SECTION,
  DIFFICULTY_LABELS,
  MODE_DETAILS,
  SCOPE_LABELS,
  SECTION_LABELS,
  SECTION_TIME_MINUTES,
  TOPICS_BY_SECTION,
} from "@/lib/curriculum";

interface ExamConfigModalProps {
  open: boolean;
  config: ExamConfig;
  isGenerating?: boolean;
  onChangeConfig: (next: ExamConfig) => void;
  onClose: () => void;
  onSubmit: () => void;
}

type GradeFilter = "all" | "Lớp 10" | "Lớp 11" | "Lớp 12";

const GRADE_PILLS: { id: GradeFilter; label: string }[] = [
  { id: "all", label: "Tất cả" },
  { id: "Lớp 10", label: "Lớp 10" },
  { id: "Lớp 11", label: "Lớp 11" },
  { id: "Lớp 12", label: "Lớp 12" },
];

export function ExamConfigModal({
  open,
  config,
  isGenerating = false,
  onChangeConfig,
  onClose,
  onSubmit,
}: ExamConfigModalProps) {
  const [gradeFilter, setGradeFilter] = useState<GradeFilter>("all");

  const section: ExamSection = config.section ?? "science";
  const scope: ExamScope = config.scope ?? "full";
  const selectedTopics = config.selectedTopics ?? [];

  const availableOptions = useMemo(
    () =>
      scope === "topic"
        ? TOPICS_BY_SECTION[section]
        : scope === "chapter"
        ? CHAPTERS_BY_SECTION[section]
        : [],
    [scope, section]
  );

  const gradeCounts = useMemo(() => {
    return {
      all: availableOptions.length,
      "Lớp 10": availableOptions.filter((item) => item.includes("Lớp 10")).length,
      "Lớp 11": availableOptions.filter((item) => item.includes("Lớp 11")).length,
      "Lớp 12": availableOptions.filter((item) => item.includes("Lớp 12")).length,
    };
  }, [availableOptions]);

  const filteredOptions = useMemo(() => {
    if (gradeFilter === "all") return availableOptions;
    return availableOptions.filter((item) => item.includes(gradeFilter));
  }, [availableOptions, gradeFilter]);

  if (!open) return null;

  const handleSectionChange = (nextSection: ExamSection) => {
    setGradeFilter("all");
    onChangeConfig({
      ...config,
      section: nextSection,
      selectedTopics: [],
    });
  };

  const handleScopeChange = (nextScope: ExamScope) => {
    setGradeFilter("all");
    onChangeConfig({
      ...config,
      scope: nextScope,
      selectedTopics: [],
    });
  };

  const toggleTopic = (item: string) => {
    const exists = selectedTopics.includes(item);
    const next = exists
      ? selectedTopics.filter((t) => t !== item)
      : [...selectedTopics, item];
    onChangeConfig({
      ...config,
      selectedTopics: next,
    });
  };

  const modeDetail = MODE_DETAILS[config.mode];
  const examMinutes = SECTION_TIME_MINUTES[section];

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4 sm:p-6 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-[900px] max-h-[90vh] flex flex-col rounded-3xl tsa-glass-panel text-zinc-100 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Subtle top rim highlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-400/35 to-transparent"
        />

        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 sm:px-7 py-5 border-b border-white/[0.06] shrink-0 bg-white/[0.015]">
          <div className="flex items-center gap-3.5 min-w-0">
            <span className="w-10 h-10 rounded-2xl bg-gradient-to-br from-rose-500/20 to-amber-500/15 border border-amber-400/20 flex items-center justify-center text-amber-300 shrink-0 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.1)]">
              <Sparkles className="w-[18px] h-[18px]" />
            </span>
            <div className="min-w-0">
              <h2 className="text-[19px] font-bold tracking-tight text-white">
                Thiết lập đề thi
              </h2>
              <p className="text-[12.5px] text-zinc-400 mt-0.5 truncate">
                AI đa tác tử sinh đề chuẩn TSA kèm kiểm định độc lập tự giải lại
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-zinc-400 hover:text-white hover:bg-white/[0.06] transition"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 2-Column Body */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.42fr_1fr] gap-6 sm:gap-7 p-6 sm:p-7 overflow-y-auto tsa-scroll">
          {/* Left Column: Config */}
          <div className="space-y-5">
            {/* Source badge */}
            <div>
              <div className="text-[11.5px] font-medium uppercase tracking-[0.06em] text-zinc-500 mb-2">
                Nguồn đề
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-rose-400/[0.28] bg-gradient-to-br from-rose-500/[0.12] to-amber-500/[0.06] py-2.5 px-3 text-center text-[13px] font-semibold text-rose-200 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]">
                  Trợ lí Shiba AI
                </div>
                <div className="rounded-xl border border-white/[0.06] bg-[#131317] py-2.5 px-3 text-center text-[13px] text-zinc-500">
                  Kho đề mẫu (sắp có)
                </div>
              </div>
            </div>

            {/* Section & Scope */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-[12px] font-medium text-zinc-400 mb-1.5">
                  Phần thi
                </label>
                <select
                  value={section}
                  onChange={(e) =>
                    handleSectionChange(e.target.value as ExamSection)
                  }
                  className="tsa-control w-full rounded-xl px-3.5 py-2.5 text-[13px]"
                >
                  <option value="math">{SECTION_LABELS.math}</option>
                  <option value="reading">{SECTION_LABELS.reading}</option>
                  <option value="science">{SECTION_LABELS.science}</option>
                </select>
              </div>

              <div>
                <label className="block text-[12px] font-medium text-zinc-400 mb-1.5">
                  Phạm vi kiến thức
                </label>
                <select
                  value={scope === "review_wrong" ? "full" : scope}
                  onChange={(e) =>
                    handleScopeChange(e.target.value as ExamScope)
                  }
                  className="tsa-control w-full rounded-xl px-3.5 py-2.5 text-[13px]"
                >
                  <option value="full">{SCOPE_LABELS.full}</option>
                  <option value="topic">{SCOPE_LABELS.topic}</option>
                  <option value="chapter">{SCOPE_LABELS.chapter}</option>
                </select>
              </div>
            </div>

            {/* Dynamic Multi-select for Topic / Chapter with Grade Filter */}
            {(scope === "topic" || scope === "chapter") && (
              <div className="rounded-2xl border border-white/[0.07] bg-[#131317]/90 p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.03)] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[12.5px] font-semibold text-amber-200/95">
                    {scope === "topic"
                      ? "Chọn chủ đề (có thể chọn nhiều)"
                      : "Chọn chương SGK (có thể chọn nhiều)"}
                  </span>
                  {selectedTopics.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        onChangeConfig({ ...config, selectedTopics: [] })
                      }
                      className="rounded-full border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.07] px-2.5 py-0.5 text-[11px] text-zinc-300 hover:text-white transition"
                    >
                      Bỏ chọn ({selectedTopics.length})
                    </button>
                  )}
                </div>

                {/* Grade filter pill bar */}
                <div
                  className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-white/[0.06] bg-[#0F0F12] p-1"
                  role="tablist"
                  aria-label="Lọc theo khối lớp"
                >
                  {GRADE_PILLS.map((pill) => {
                    const active = gradeFilter === pill.id;
                    const count = gradeCounts[pill.id];
                    return (
                      <button
                        key={pill.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setGradeFilter(pill.id)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11.5px] font-medium transition-all duration-150 ${
                          active
                            ? "bg-gradient-to-r from-amber-500/[0.18] to-rose-500/[0.12] text-amber-200 border border-amber-400/[0.28] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)]"
                            : "text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04] border border-transparent"
                        }`}
                      >
                        <span>{pill.label}</span>
                        <span
                          className={`text-[10px] tabular-nums ${
                            active ? "text-amber-300/90" : "text-zinc-600"
                          }`}
                        >
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Multi-select items */}
                {filteredOptions.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-white/[0.08] py-5 px-3 text-center text-[12px] text-zinc-500">
                    Chưa có mục nào thuộc <strong className="text-zinc-300">{gradeFilter}</strong> trong phần thi này. Hãy chọn tab &ldquo;Tất cả&rdquo;.
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-1.5 max-h-[175px] overflow-y-auto tsa-scroll pr-1">
                    {filteredOptions.map((item) => {
                      const checked = selectedTopics.includes(item);
                      return (
                        <button
                          key={item}
                          type="button"
                          onClick={() => toggleTopic(item)}
                          className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-[11.5px] font-medium text-left transition-all duration-150 ${
                            checked
                              ? "border-amber-400/[0.45] bg-amber-500/[0.12] text-amber-100 shadow-[inset_0_1px_0_0_rgba(251,191,36,0.12)]"
                              : "border-white/[0.07] bg-[#1B1B20] text-zinc-300 hover:border-white/[0.16] hover:text-white"
                          }`}
                        >
                          <span
                            className={`w-3.5 h-3.5 rounded-[5px] border flex items-center justify-center shrink-0 transition-colors ${
                              checked
                                ? "border-amber-300 bg-amber-400 text-[#121216]"
                                : "border-zinc-600 bg-transparent"
                            }`}
                          >
                            {checked && (
                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                            )}
                          </span>
                          <span className="leading-snug">{item}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Difficulty & Mode */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-[12px] font-medium text-zinc-400 mb-1.5">
                  Mức độ khó
                </label>
                <select
                  value={config.difficulty}
                  onChange={(e) =>
                    onChangeConfig({
                      ...config,
                      difficulty: e.target.value as ExamDifficulty,
                    })
                  }
                  className="tsa-control w-full rounded-xl px-3.5 py-2.5 text-[13px]"
                >
                  <option value="easy">{DIFFICULTY_LABELS.easy}</option>
                  <option value="standard">{DIFFICULTY_LABELS.standard}</option>
                  <option value="hard">{DIFFICULTY_LABELS.hard}</option>
                  <option value="extreme">{DIFFICULTY_LABELS.extreme}</option>
                </select>
              </div>

              <div>
                <label className="block text-[12px] font-medium text-zinc-400 mb-1.5">
                  Chế độ sinh đề
                </label>
                <select
                  value={config.mode}
                  onChange={(e) =>
                    onChangeConfig({
                      ...config,
                      mode: e.target.value as ExamMode,
                    })
                  }
                  className="tsa-control w-full rounded-xl px-3.5 py-2.5 text-[13px]"
                >
                  <option value="standard">
                    Tiêu chuẩn ({MODE_DETAILS.standard.shortDesc})
                  </option>
                  <option value="advanced">
                    Nâng cao ({MODE_DETAILS.advanced.shortDesc})
                  </option>
                  <option value="deep">
                    Chuyên sâu ({MODE_DETAILS.deep.shortDesc})
                  </option>
                </select>
              </div>
            </div>

            {/* Mode description cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {(["standard", "advanced", "deep"] as const).map((m) => {
                const detail = MODE_DETAILS[m];
                const active = config.mode === m;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => onChangeConfig({ ...config, mode: m })}
                    className={`rounded-2xl border p-3 text-left transition-all duration-200 ${
                      active
                        ? "border-rose-400/[0.38] bg-gradient-to-br from-rose-500/[0.11] to-amber-500/[0.06] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)]"
                        : "border-white/[0.06] bg-[#141418] hover:border-white/[0.13] hover:bg-[#19191E]"
                    }`}
                  >
                    <div
                      className={`text-[12.5px] font-semibold ${
                        active ? "text-amber-200" : "text-zinc-200"
                      }`}
                    >
                      {detail.name}
                    </div>
                    <div className="text-[11px] text-zinc-400 mt-1 leading-snug">
                      {detail.shortDesc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Column: Live Summary */}
          <div className="flex flex-col justify-between rounded-2xl border border-white/[0.07] bg-gradient-to-b from-[#15151A] to-[#121216] p-5 sm:p-6 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)]">
            <div className="space-y-3.5 text-[13px]">
              <div className="flex items-center justify-between pb-3 border-b border-white/[0.06]">
                <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-amber-300/90">
                  Tóm tắt đề thi
                </span>
                <span className="rounded-full border border-white/[0.07] bg-white/[0.03] px-2 py-0.5 text-[10.5px] text-zinc-400 tabular-nums">
                  10 câu · {examMinutes} phút
                </span>
              </div>

              <div className="flex items-start justify-between gap-3">
                <span className="text-zinc-500 shrink-0">Phần thi</span>
                <span className="font-semibold text-zinc-100 text-right">
                  {SECTION_LABELS[section]}
                </span>
              </div>

              <div className="flex items-start justify-between gap-3">
                <span className="text-zinc-500 shrink-0">Phạm vi</span>
                <span className="font-medium text-zinc-200 text-right">
                  {SCOPE_LABELS[scope]}
                </span>
              </div>

              {(scope === "topic" || scope === "chapter") && (
                <div className="rounded-xl bg-[#1A1A20] border border-white/[0.06] p-3">
                  <div className="text-[11px] text-zinc-400 mb-1.5 flex items-center justify-between">
                    <span>Mục đã chọn</span>
                    <span className="tabular-nums font-medium text-amber-200/90">
                      {selectedTopics.length}
                    </span>
                  </div>
                  {selectedTopics.length === 0 ? (
                    <div className="text-[11.5px] text-zinc-500 italic leading-relaxed">
                      Chưa chọn — AI sẽ lấy ngẫu nhiên trong phần thi
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-1.5 max-h-[110px] overflow-y-auto tsa-scroll pr-1">
                      {selectedTopics.map((t) => (
                        <span
                          key={t}
                          className="rounded-lg bg-amber-500/[0.1] border border-amber-400/[0.22] px-2 py-0.5 text-[10.5px] text-amber-200"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="flex items-center justify-between">
                <span className="text-zinc-500">Cấu trúc</span>
                <span className="font-medium text-zinc-200">
                  2 ngữ liệu × 5 câu
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-zinc-500">Mức độ</span>
                <span className="font-medium text-zinc-200">
                  {DIFFICULTY_LABELS[config.difficulty]}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-zinc-500">Chế độ</span>
                <span className="rounded-md border border-amber-400/[0.22] bg-amber-500/[0.1] px-2 py-0.5 text-[11.5px] font-semibold text-amber-200">
                  {modeDetail.name}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-zinc-500 inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400/80" />
                  Kiểm duyệt độc lập
                </span>
                <span className="font-medium text-emerald-300/90 tabular-nums">
                  {modeDetail.verificationRounds} vòng
                </span>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-white/[0.06]">
                <span className="text-zinc-400 inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-zinc-500" />
                  Thời gian tạo dự kiến
                </span>
                <span className="font-mono text-[12.5px] font-semibold text-amber-200">
                  {modeDetail.estimatedTime}
                </span>
              </div>
            </div>

            <button
              type="button"
              disabled={isGenerating}
              onClick={onSubmit}
              className="tsa-cta-crimson mt-6 w-full inline-flex items-center justify-center gap-2 rounded-xl disabled:opacity-50 disabled:cursor-not-allowed py-3.5 text-[14px] font-semibold text-white"
            >
              <Sparkles className="w-4 h-4 text-amber-200" />
              <span>{isGenerating ? "Đang tạo đề..." : "Bắt đầu tạo đề"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
