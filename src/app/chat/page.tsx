"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Calendar,
  ChevronRight,
  ClipboardCheck,
  FileText,
  Puzzle,
  X,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ChatInput } from "@/components/ChatInput";
import { PixelShiba, type ShibaMood } from "@/components/PixelShiba";
import { RichScientificContent } from "@/components/MathText";
import { useAppStore } from "@/context/AppStoreContext";
import { CHAT_SKILLS } from "@/lib/chat-skills";
import { SECTION_SHORT_LABELS } from "@/lib/curriculum";
import type {
  ChatImageAttachment,
  ChatMessage,
  ChatSession,
  ChatSkillId,
  ExamMode,
} from "@/types/exam";

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Chào buổi sáng";
  if (hour < 18) return "Chào buổi chiều";
  return "Chào buổi tối";
}

function getDaysRemaining(targetDate: string): number {
  const target = new Date(`${targetDate}T00:00:00`).getTime();
  const now = new Date();
  const today = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  ).getTime();
  return Math.max(0, Math.ceil((target - today) / (1000 * 60 * 60 * 24)));
}

function fileToAttachment(file: File): Promise<ChatImageAttachment> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result ?? "");
      const base64 = dataUrl.includes(",") ? dataUrl.split(",")[1] : dataUrl;
      resolve({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: file.name || "image.png",
        mimeType: file.type || "image/png",
        dataBase64: base64,
        previewUrl: dataUrl,
      });
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function ChatPageInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const sessionIdParam = searchParams.get("id");

  const {
    exams,
    wrongQuestions,
    chatSessions,
    userGoal,
    pendingChatDraft,
    setPendingChatDraft,
    createOrUpdateChatSession,
    updateUserGoal,
  } = useAppStore();

  const [sessionId, setSessionId] = useState<string>(() => `chat-${Date.now()}`);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [images, setImages] = useState<ChatImageAttachment[]>([]);
  const [activeSkillId, setActiveSkillId] = useState<ChatSkillId | null>(null);
  const [isGradingMode, setIsGradingMode] = useState(false);
  const [mode, setMode] = useState<ExamMode>("standard");
  const [isSending, setIsSending] = useState(false);
  const [includeHistoryOnce, setIncludeHistoryOnce] = useState(false);
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [goalDraft, setGoalDraft] = useState(userGoal);
  const [happyBurst, setHappyBurst] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Sync draft passed from "Hỏi AI" in /so-cau-sai or /cau-da-luu
  useEffect(() => {
    if (pendingChatDraft) {
      setInputValue(pendingChatDraft.text);
      if (pendingChatDraft.skillId) setActiveSkillId(pendingChatDraft.skillId);
      setPendingChatDraft(null);
    }
  }, [pendingChatDraft, setPendingChatDraft]);

  // Load selected session from ?id=... or start fresh
  useEffect(() => {
    if (!sessionIdParam) {
      setSessionId(`chat-${Date.now()}`);
      setMessages([]);
      return;
    }
    const found = chatSessions.find((s) => s.id === sessionIdParam);
    if (found) {
      setSessionId(found.id);
      setMessages(found.messages);
      setMode(found.mode);
    }
  }, [sessionIdParam, chatSessions]);

  useEffect(() => {
    setGoalDraft(userGoal);
  }, [userGoal]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isSending]);

  const shibaMood: ShibaMood = useMemo(() => {
    if (isSending) return "thinking";
    if (happyBurst) return "happy";
    if (inputValue.trim().length > 0) return "typing";
    return "idle";
  }, [happyBurst, inputValue, isSending]);

  const daysRemaining = useMemo(
    () => getDaysRemaining(userGoal.targetDate),
    [userGoal.targetDate]
  );

  const examHistorySummary = useMemo(() => {
    const completed = exams.filter((e) => e.status === "completed");
    if (completed.length === 0 && wrongQuestions.length === 0) {
      return "Học sinh chưa có đề nào được chấm điểm trong hệ thống.";
    }
    const examLines = completed.slice(0, 10).map(
      (e) =>
        `- Đề ${e.examCode} (${SECTION_SHORT_LABELS[e.section]}): ${e.score ?? 0}/${e.totalQuestions}`
    );
    const wrongBySubj: Record<string, number> = {};
    for (const w of wrongQuestions.filter((x) => x.status === "unreviewed")) {
      wrongBySubj[w.subject] = (wrongBySubj[w.subject] ?? 0) + 1;
    }
    const wrongSummary = Object.entries(wrongBySubj)
      .map(([k, v]) => `${k}: ${v} câu chưa ôn`)
      .join(", ");

    return `Các đề đã làm:\n${examLines.join("\n") || "(chưa có)"}\n\nThống kê câu sai chưa ôn: ${wrongSummary || "0 câu"}.`;
  }, [exams, wrongQuestions]);

  const handleAddImages = useCallback(
    async (fileList: FileList | File[]) => {
      const incoming = Array.from(fileList).filter((f) =>
        f.type.startsWith("image/")
      );
      if (incoming.length === 0) return;

      const slots = Math.max(0, 4 - images.length);
      if (slots === 0) return;

      const picked = incoming.slice(0, slots);
      const converted = await Promise.all(picked.map(fileToAttachment));
      setImages((prev) => [...prev, ...converted].slice(0, 4));
    },
    [images.length]
  );

  const handleRemoveImage = useCallback((id: string) => {
    setImages((prev) => prev.filter((img) => img.id !== id));
  }, []);

  const handleSelectTemplate = useCallback(
    (prompt: string, includeHistory?: boolean) => {
      setInputValue(prompt);
      if (includeHistory) setIncludeHistoryOnce(true);
    },
    []
  );

  const handleSend = useCallback(async () => {
    const text = inputValue.trim();
    if (!text && images.length === 0) return;

    const currentImages = [...images];
    const currentSkill = activeSkillId;
    const currentGrading = isGradingMode;
    const sendHistorySummary = includeHistoryOnce ? examHistorySummary : undefined;

    const userMsg: ChatMessage = {
      id: `m-${Date.now()}-u`,
      role: "user",
      content:
        text ||
        (currentGrading
          ? "Chấm bài làm trong ảnh này giúp mình."
          : "Giải giúp mình bài trong ảnh này."),
      images: currentImages.map((i) => ({
        mimeType: i.mimeType,
        previewUrl: i.previewUrl,
        name: i.name,
      })),
      skillId: currentSkill ?? undefined,
      isGradingMode: currentGrading || undefined,
      createdAt: new Date().toISOString(),
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInputValue("");
    setImages([]);
    setIncludeHistoryOnce(false);
    setIsSending(true);

    const sessionTitle =
      messages.length === 0
        ? (userMsg.content || "Cuộc trò chuyện có ảnh").slice(0, 44)
        : chatSessions.find((s) => s.id === sessionId)?.title ||
          userMsg.content.slice(0, 44);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userMsg.content,
          mode,
          skillId: currentSkill,
          isGradingMode: currentGrading,
          images: currentImages.map((img) => ({
            mimeType: img.mimeType,
            dataBase64: img.dataBase64,
          })),
          history: messages.slice(-8).map((m) => ({
            role: m.role,
            content: m.content,
          })),
          examHistorySummary: sendHistorySummary,
        }),
      });

      const data = (await res.json()) as {
        reply?: string;
        modelUsed?: string;
        error?: string;
      };

      if (!res.ok || data.error) {
        throw new Error(data.error || `Lỗi HTTP ${res.status}`);
      }

      const aiMsg: ChatMessage = {
        id: `m-${Date.now()}-a`,
        role: "assistant",
        content: data.reply || "Mình chưa nhận được phản hồi từ Gemini.",
        createdAt: new Date().toISOString(),
      };

      const finalMessages = [...nextMessages, aiMsg];
      setMessages(finalMessages);
      setHappyBurst(true);
      setTimeout(() => setHappyBurst(false), 1400);

      const sessionObj: ChatSession = {
        id: sessionId,
        title: sessionTitle,
        mode,
        messages: finalMessages,
        updatedAt: new Date().toISOString(),
      };
      createOrUpdateChatSession(sessionObj);
    } catch (err) {
      const errMsg: ChatMessage = {
        id: `m-${Date.now()}-err`,
        role: "assistant",
        content: `**Lỗi kết nối Gemini API:** ${
          err instanceof Error ? err.message : String(err)
        }`,
        createdAt: new Date().toISOString(),
      };
      setMessages([...nextMessages, errMsg]);
    } finally {
      setIsSending(false);
    }
  }, [
    activeSkillId,
    chatSessions,
    createOrUpdateChatSession,
    examHistorySummary,
    images,
    includeHistoryOnce,
    inputValue,
    isGradingMode,
    messages,
    mode,
    sessionId,
  ]);

  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    updateUserGoal({
      displayName: goalDraft.displayName.trim() || "Bạn",
      examTitle: goalDraft.examTitle.trim() || "Đợt 1 TSA 2027",
      targetDate: goalDraft.targetDate || "2027-01-16",
      targetScore: Math.min(100, Math.max(0, Number(goalDraft.targetScore) || 75)),
    });
    setGoalModalOpen(false);
  };

  const recentExams = exams.slice(0, 3);
  const isWelcome = messages.length === 0;

  return (
    <AppShell title="Shiba AI Chat">
      <div className="flex-1 flex flex-col min-h-[calc(100vh-3.5rem)] lg:min-h-screen px-4 sm:px-6 lg:px-8">
        {isWelcome ? (
          <div className="flex-1 flex flex-col items-center justify-center py-10 sm:py-14 max-w-[900px] w-full mx-auto">
            {/* Soft aura framing behind Interactive Pixel Shiba */}
            <div className="relative mb-2">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-x-10 -inset-y-4 rounded-full bg-gradient-to-b from-amber-500/[0.11] via-rose-500/[0.06] to-transparent blur-3xl"
              />
              <div className="relative">
                <PixelShiba mood={shibaMood} />
              </div>
            </div>

            {/* Personalized Greeting */}
            <h1 className="text-[28px] sm:text-[34px] font-bold text-white text-center tracking-[-0.025em] leading-tight">
              {getGreeting()},{" "}
              <span className="bg-gradient-to-r from-amber-200 via-amber-100 to-rose-200 bg-clip-text text-transparent">
                {userGoal.displayName}
              </span>
            </h1>

            {/* Editable Countdown Pill */}
            <button
              type="button"
              onClick={() => setGoalModalOpen(true)}
              className="mt-3.5 mb-8 inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-[#19191E]/85 backdrop-blur-md hover:border-amber-400/[0.35] hover:bg-[#1E1E24] px-4 py-1.5 text-[12.5px] text-zinc-300 hover:text-white shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)] transition-all duration-200"
            >
              <Calendar className="w-3.5 h-3.5 text-amber-300/90" />
              <span>
                Còn{" "}
                <strong className="text-amber-200 tabular-nums font-semibold">
                  {daysRemaining} ngày
                </strong>{" "}
                tới {userGoal.examTitle}
                <span className="mx-1.5 text-zinc-600">·</span>
                mục tiêu{" "}
                <strong className="text-white font-semibold tabular-nums">
                  {userGoal.targetScore} điểm
                </strong>
              </span>
            </button>

            {/* Advanced Chat Input */}
            <ChatInput
              value={inputValue}
              onChange={setInputValue}
              images={images}
              onAddImages={handleAddImages}
              onRemoveImage={handleRemoveImage}
              activeSkillId={activeSkillId}
              onSelectSkill={setActiveSkillId}
              isGradingMode={isGradingMode}
              onToggleGradingMode={setIsGradingMode}
              mode={mode}
              onChangeMode={setMode}
              isSending={isSending}
              onSend={handleSend}
              onSelectTemplate={handleSelectTemplate}
            />

            {/* Recent Exams Row */}
            <div className="w-full max-w-[780px] mt-12">
              <div className="flex items-center justify-between mb-3.5 px-0.5">
                <span className="text-[12.5px] font-medium tracking-[0.02em] text-zinc-400">
                  Đề gần đây
                </span>
                <Link
                  href="/tao-de"
                  className="inline-flex items-center gap-0.5 text-[12px] text-zinc-400 hover:text-amber-200 transition"
                >
                  Xem tất cả <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {recentExams.length === 0 ? (
                <button
                  type="button"
                  onClick={() => router.push("/tao-de")}
                  className="w-full rounded-2xl border border-dashed border-white/[0.11] bg-[#17171C]/80 hover:bg-[#1B1B21] hover:border-amber-400/[0.35] py-6 px-5 text-center text-[13px] text-zinc-400 hover:text-zinc-200 transition-all duration-200"
                >
                  Chưa có đề nào — bấm để tạo đề TSA đầu tiên của bạn →
                </button>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  {recentExams.map((exam) => (
                    <Link
                      key={exam.examCode}
                      href={`/de/${exam.examCode}`}
                      className="group tsa-card tsa-card-hover rounded-2xl overflow-hidden"
                    >
                      {/* Mini red print preview */}
                      <div className="h-[82px] bg-[#FAF8F6] relative overflow-hidden p-2.5 border-b border-white/[0.06]">
                        <div className="h-2 bg-[#9B1C24] w-2/3 rounded-[1px] mb-1.5" />
                        <div className="h-6 bg-gradient-to-r from-[#9B1C24] to-[#B4232A] rounded-[3px] flex items-center justify-center text-[9px] font-bold text-white tracking-wider shadow-sm">
                          MÃ ĐỀ: {exam.examCode}
                        </div>
                        <div className="mt-2 space-y-1">
                          <div className="h-1.5 bg-zinc-200 rounded w-5/6" />
                          <div className="h-1.5 bg-zinc-200 rounded w-2/3" />
                        </div>
                        <FileText className="w-9 h-9 text-[#9B1C24]/[0.09] absolute -bottom-1.5 -right-1.5" />
                      </div>
                      <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                        <span className="text-[12.5px] font-medium text-zinc-200 group-hover:text-amber-200 truncate transition-colors">
                          {SECTION_SHORT_LABELS[exam.section]} · {exam.examCode}
                        </span>
                        <span className="text-[10.5px] text-zinc-500 shrink-0 tabular-nums">
                          {new Date(exam.createdAt).toLocaleDateString("vi-VN", {
                            day: "2-digit",
                            month: "2-digit",
                          })}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Active Chat Thread */
          <div className="flex-1 flex flex-col max-w-[820px] w-full mx-auto pt-5 pb-6">
            <div className="flex-1 space-y-5 pb-8">
              {messages.map((msg) => {
                const isUser = msg.role === "user";
                const skill = msg.skillId ? CHAT_SKILLS[msg.skillId] : null;
                return (
                  <div
                    key={msg.id}
                    className={`flex ${isUser ? "justify-end" : "justify-start"} animate-fade-in`}
                  >
                    <div
                      className={`max-w-[90%] sm:max-w-[82%] rounded-2xl px-4.5 py-3.5 ${
                        isUser
                          ? "bg-[#24242B] border border-white/[0.08] text-zinc-100 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]"
                          : "tsa-card text-zinc-100"
                      }`}
                    >
                      {isUser && (skill || msg.isGradingMode) && (
                        <div className="flex flex-wrap gap-1.5 mb-2">
                          {skill && (
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-medium ${skill.badgeClass}`}
                            >
                              <Puzzle className="w-2.5 h-2.5" />
                              {skill.shortLabel}
                            </span>
                          )}
                          {msg.isGradingMode && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-rose-400/[0.28] bg-rose-500/[0.12] px-2 py-0.5 text-[10.5px] font-medium text-rose-200">
                              <ClipboardCheck className="w-2.5 h-2.5" />
                              Chấm bài làm
                            </span>
                          )}
                        </div>
                      )}

                      {msg.images && msg.images.length > 0 && (
                        <div className="flex flex-wrap gap-2 mb-2.5">
                          {msg.images.map((img, i) =>
                            img.previewUrl ? (
                              <img
                                key={i}
                                src={img.previewUrl}
                                alt={img.name}
                                className="max-h-48 rounded-xl border border-white/[0.1] object-contain bg-[#0F0F12]"
                              />
                            ) : (
                              <div
                                key={i}
                                className="rounded-xl border border-white/[0.08] bg-black/35 px-3 py-1.5 text-[11px] text-zinc-400"
                              >
                                [Ảnh đính kèm: {img.name}]
                              </div>
                            )
                          )}
                        </div>
                      )}

                      {isUser ? (
                        <p className="text-[14.5px] leading-relaxed whitespace-pre-wrap">
                          {msg.content}
                        </p>
                      ) : (
                        <RichScientificContent
                          content={msg.content}
                          className="!text-zinc-100 !text-[14.5px] [&_table]:border-white/[0.14] [&_th]:border-white/[0.14] [&_th]:bg-[#25252D] [&_th]:text-zinc-100 [&_td]:border-white/[0.12] [&_tr]:bg-transparent"
                        />
                      )}
                    </div>
                  </div>
                );
              })}

              {isSending && (
                <div className="flex justify-start">
                  <div className="rounded-2xl border border-amber-400/[0.18] bg-[#1B1B20] px-4.5 py-3 text-[13.5px] text-amber-200/90 animate-pulse shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)]">
                    Shiba AI đang phân tích và giải chi tiết...
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Sticky bottom input with interactive Mini Pixel Shiba */}
            <div className="sticky bottom-0 pt-3 pb-1 bg-gradient-to-t from-[#0F0F12] via-[#0F0F12]/92 to-transparent">
              <ChatInput
                value={inputValue}
                onChange={setInputValue}
                images={images}
                onAddImages={handleAddImages}
                onRemoveImage={handleRemoveImage}
                activeSkillId={activeSkillId}
                onSelectSkill={setActiveSkillId}
                isGradingMode={isGradingMode}
                onToggleGradingMode={setIsGradingMode}
                mode={mode}
                onChangeMode={setMode}
                isSending={isSending}
                onSend={handleSend}
                onSelectTemplate={handleSelectTemplate}
                showMiniShiba
                shibaMood={shibaMood}
              />
            </div>
          </div>
        )}
      </div>

      {/* Edit Goal Countdown Modal */}
      {goalModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4 animate-fade-in"
          onClick={() => setGoalModalOpen(false)}
        >
          <form
            onSubmit={handleSaveGoal}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[420px] rounded-3xl tsa-glass-panel p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-2 border-b border-white/[0.06]">
              <h2 className="text-[16.5px] font-bold text-white tracking-tight">
                Chỉnh mục tiêu TSA
              </h2>
              <button
                type="button"
                onClick={() => setGoalModalOpen(false)}
                className="rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.06] p-1.5 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-zinc-400 mb-1.5">
                Tên hiển thị
              </label>
              <input
                type="text"
                value={goalDraft.displayName}
                onChange={(e) =>
                  setGoalDraft({ ...goalDraft, displayName: e.target.value })
                }
                className="tsa-control w-full rounded-xl px-3.5 py-2.5 text-[13.5px]"
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-zinc-400 mb-1.5">
                Tên đợt thi
              </label>
              <input
                type="text"
                value={goalDraft.examTitle}
                onChange={(e) =>
                  setGoalDraft({ ...goalDraft, examTitle: e.target.value })
                }
                className="tsa-control w-full rounded-xl px-3.5 py-2.5 text-[13.5px]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              <div>
                <label className="block text-[12px] font-medium text-zinc-400 mb-1.5">
                  Ngày thi mục tiêu
                </label>
                <input
                  type="date"
                  value={goalDraft.targetDate}
                  onChange={(e) =>
                    setGoalDraft({ ...goalDraft, targetDate: e.target.value })
                  }
                  className="tsa-control w-full rounded-xl px-3 py-2.5 text-[13px]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-zinc-400 mb-1.5">
                  Điểm mục tiêu
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={goalDraft.targetScore}
                  onChange={(e) =>
                    setGoalDraft({
                      ...goalDraft,
                      targetScore: Number(e.target.value),
                    })
                  }
                  className="tsa-control w-full rounded-xl px-3 py-2.5 text-[13px] tabular-nums"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setGoalModalOpen(false)}
                className="rounded-xl border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.07] px-4 py-2 text-[13px] font-medium text-zinc-300 transition"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="tsa-cta-crimson rounded-xl px-4.5 py-2 text-[13px] font-semibold text-white"
              >
                Lưu mục tiêu
              </button>
            </div>
          </form>
        </div>
      )}
    </AppShell>
  );
}

export default function ChatPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0F0F12] text-zinc-400 flex items-center justify-center text-[13.5px]">
          Đang tải Shiba AI Chat...
        </div>
      }
    >
      <ChatPageInner />
    </Suspense>
  );
}
