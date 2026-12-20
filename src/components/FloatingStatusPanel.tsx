"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Circle,
  Loader2,
  AlertCircle,
} from "lucide-react";
import type { LogEntry, ProgressStep } from "@/types/exam";

interface FloatingStatusPanelProps {
  steps: ProgressStep[];
  logs: LogEntry[];
  elapsedSeconds: number;
  completedQuestions: number;
  totalQuestions: number;
  isGenerating: boolean;
  modelUsed: string;
}

function formatClock(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function FloatingStatusPanel({
  steps,
  logs,
  elapsedSeconds,
  completedQuestions,
  totalQuestions,
  isGenerating,
  modelUsed,
}: FloatingStatusPanelProps) {
  const [collapsed, setCollapsed] = useState(false);
  const logContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [logs]);

  if (steps.length === 0 && logs.length === 0) return null;

  return (
    <aside
      aria-label="Trạng thái tạo đề"
      className="no-print fixed bottom-4 right-4 z-50 w-[355px] max-w-[calc(100vw-2rem)] rounded-xl border border-white/10 bg-[#1e1e22]/95 backdrop-blur-md text-neutral-200 shadow-[0_18px_50px_rgba(0,0,0,0.65)] overflow-hidden"
    >
      {/* Collapsible header bar */}
      <button
        type="button"
        onClick={() => setCollapsed((v) => !v)}
        className="w-full flex items-center justify-between px-4 py-2.5 border-b border-white/8 hover:bg-white/5 transition text-left"
      >
        <div className="flex items-center gap-2 min-w-0">
          {isGenerating ? (
            <Loader2 className="w-3.5 h-3.5 text-red-400 animate-spin shrink-0" />
          ) : (
            <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          )}
          <span className="text-[12.5px] font-semibold text-neutral-100 truncate">
            {isGenerating ? "Đang tạo & kiểm định đề" : "Hoàn tất tạo đề"}
          </span>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-neutral-400 shrink-0">
          <span className="tabular-nums font-mono">
            {completedQuestions}/{totalQuestions}
          </span>
          {collapsed ? (
            <ChevronUp className="w-4 h-4" />
          ) : (
            <ChevronDown className="w-4 h-4" />
          )}
        </div>
      </button>

      {!collapsed && (
        <>
          {/* Step Checklist */}
          <div className="px-4 py-3 space-y-2 border-b border-white/8">
            {steps.map((step) => {
              return (
                <div
                  key={step.id}
                  className="flex items-center justify-between gap-2 text-[12.5px]"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {step.status === "done" && (
                      <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    )}
                    {step.status === "active" && (
                      <Loader2 className="w-3.5 h-3.5 text-white animate-spin shrink-0" />
                    )}
                    {step.status === "pending" && (
                      <Circle className="w-3 h-3 text-neutral-600 shrink-0" />
                    )}
                    {step.status === "error" && (
                      <AlertCircle className="w-3.5 h-3.5 text-red-400 shrink-0" />
                    )}
                    <span
                      className={
                        step.status === "active"
                          ? "font-semibold text-white truncate"
                          : step.status === "done"
                          ? "text-neutral-300 truncate"
                          : step.status === "error"
                          ? "text-red-300 truncate"
                          : "text-neutral-500 truncate"
                      }
                    >
                      {step.label}
                    </span>
                  </div>
                  {step.detail && (
                    <span className="text-[11px] text-neutral-400 tabular-nums shrink-0">
                      {step.detail}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Realtime Logs */}
          <div
            ref={logContainerRef}
            className="tsa-scroll px-4 py-2.5 max-h-[185px] overflow-y-auto space-y-1.5 font-mono text-[11px] leading-snug bg-[#17171a]/80"
          >
            {logs.map((entry) => {
              const colorClass =
                entry.level === "success"
                  ? "text-emerald-300"
                  : entry.level === "warn"
                  ? "text-amber-300"
                  : entry.level === "error"
                  ? "text-red-400"
                  : "text-neutral-300";

              return (
                <div key={entry.id} className="flex items-start gap-2.5">
                  <span className="text-neutral-500 tabular-nums shrink-0">
                    {entry.timestamp}
                  </span>
                  <span className={colorClass}>{entry.message}</span>
                </div>
              );
            })}
          </div>

          {/* Footer Metrics */}
          <div className="px-4 py-2.5 space-y-1 text-[12px] border-t border-white/8 bg-[#1e1e22]">
            <div className="flex items-center justify-between">
              <span className="text-neutral-400">Thời gian</span>
              <span className="font-mono font-semibold text-white tabular-nums">
                {formatClock(elapsedSeconds)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-neutral-400">Đã hoàn thành</span>
              <span className="font-semibold text-white tabular-nums">
                {completedQuestions}/{totalQuestions} câu
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-neutral-400">Model AI</span>
              <span className="font-mono text-[11px] text-neutral-300">
                {modelUsed}
              </span>
            </div>
          </div>
        </>
      )}
    </aside>
  );
}
