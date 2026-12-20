"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  ChevronRight,
  ClipboardCheck,
  ImagePlus,
  Loader2,
  Plus,
  Puzzle,
  Sparkles,
  Terminal,
  X,
} from "lucide-react";
import type {
  ChatImageAttachment,
  ChatSkillId,
  ExamMode,
} from "@/types/exam";
import {
  CHAT_COMMAND_TEMPLATES,
  CHAT_SKILLS,
} from "@/lib/chat-skills";
import { MODE_DETAILS } from "@/lib/curriculum";
import { PixelShiba, type ShibaMood } from "@/components/PixelShiba";

interface ChatInputProps {
  value: string;
  onChange: (v: string) => void;
  images: ChatImageAttachment[];
  onAddImages: (files: FileList | File[]) => void;
  onRemoveImage: (id: string) => void;
  activeSkillId: ChatSkillId | null;
  onSelectSkill: (id: ChatSkillId | null) => void;
  isGradingMode: boolean;
  onToggleGradingMode: (enabled: boolean) => void;
  mode: ExamMode;
  onChangeMode: (m: ExamMode) => void;
  isSending: boolean;
  onSend: () => void;
  onSelectTemplate: (prompt: string, includeHistory?: boolean) => void;
  showMiniShiba?: boolean;
  shibaMood?: ShibaMood;
}

export function ChatInput({
  value,
  onChange,
  images,
  onAddImages,
  onRemoveImage,
  activeSkillId,
  onSelectSkill,
  isGradingMode,
  onToggleGradingMode,
  mode,
  onChangeMode,
  isSending,
  onSend,
  onSelectTemplate,
  showMiniShiba = false,
  shibaMood = "idle",
}: ChatInputProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [subMenu, setSubMenu] = useState<"templates" | "skills" | null>(null);
  const [modeMenuOpen, setModeMenuOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const gradingFileRef = useRef<HTMLInputElement>(null);
  const menuContainerRef = useRef<HTMLDivElement>(null);
  const modeRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(e.target as Node)
      ) {
        setMenuOpen(false);
        setSubMenu(null);
      }
      if (modeRef.current && !modeRef.current.contains(e.target as Node)) {
        setModeMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (!textareaRef.current) return;
    textareaRef.current.style.height = "auto";
    textareaRef.current.style.height = `${Math.min(
      textareaRef.current.scrollHeight,
      180
    )}px`;
  }, [value]);

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    const files: File[] = [];
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.startsWith("image/")) {
        const f = items[i].getAsFile();
        if (f) files.push(f);
      }
    }
    if (files.length > 0) {
      onAddImages(files);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!isSending && (value.trim() || images.length > 0)) {
        onSend();
      }
    }
  };

  const activeSkill = activeSkillId ? CHAT_SKILLS[activeSkillId] : null;
  const canSend = !isSending && (value.trim().length > 0 || images.length > 0);

  return (
    <div className="w-full max-w-[780px] mx-auto">
      <div className="flex items-end gap-2.5">
        {showMiniShiba && (
          <div className="hidden sm:flex items-center justify-center pb-1.5 relative">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-1 rounded-full bg-amber-500/[0.08] blur-lg"
            />
            <div className="relative rounded-2xl border border-white/[0.06] bg-[#17171C]/90 p-0.5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)]">
              <PixelShiba compact mood={shibaMood} />
            </div>
          </div>
        )}

        <div className="relative flex-1 rounded-2xl border border-white/[0.09] bg-[#1A1A20]/95 backdrop-blur-xl shadow-[inset_0_1px_0_0_rgba(255,255,255,0.055),0_20px_50px_-24px_rgba(0,0,0,0.9)] focus-within:border-amber-400/[0.45] focus-within:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.07),0_0_0_3px_rgba(245,158,11,0.07),0_24px_56px_-22px_rgba(0,0,0,0.92)] transition-all duration-200">
          {/* Attached badges & image previews */}
          {(activeSkill || isGradingMode || images.length > 0) && (
            <div className="px-4 pt-3.5 flex flex-col gap-2.5">
              {(activeSkill || isGradingMode) && (
                <div className="flex flex-wrap gap-1.5">
                  {activeSkill && (
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11.5px] font-medium ${activeSkill.badgeClass}`}
                    >
                      <Puzzle className="w-3 h-3" />
                      {activeSkill.label}
                      <button
                        type="button"
                        onClick={() => onSelectSkill(null)}
                        className="hover:text-white ml-0.5 transition"
                        aria-label="Gỡ kỹ năng"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  )}
                  {isGradingMode && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/[0.28] bg-rose-500/[0.12] px-2.5 py-0.5 text-[11.5px] font-medium text-rose-200">
                      <ClipboardCheck className="w-3 h-3" />
                      Chấm bài làm của tôi
                      <button
                        type="button"
                        onClick={() => onToggleGradingMode(false)}
                        className="hover:text-white ml-0.5 transition"
                        aria-label="Tắt chế độ chấm bài"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  )}
                </div>
              )}

              {images.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {images.map((img) => (
                    <div
                      key={img.id}
                      className="relative group w-16 h-16 rounded-xl overflow-hidden border border-white/[0.12] bg-[#0F0F12] shadow-md"
                    >
                      <img
                        src={img.previewUrl}
                        alt={img.name}
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => onRemoveImage(img.id)}
                        className="absolute top-1 right-1 w-4 h-4 rounded-full bg-black/80 text-white flex items-center justify-center hover:bg-rose-600 transition"
                        aria-label="Xóa ảnh"
                      >
                        <X className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  ))}
                  <div className="self-end text-[11px] text-zinc-500 pb-1 tabular-nums">
                    {images.length}/4 ảnh
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Textarea */}
          <textarea
            ref={textareaRef}
            rows={1}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onPaste={handlePaste}
            onKeyDown={handleKeyDown}
            placeholder={
              isGradingMode
                ? "Đính kèm ảnh bài làm và ghi chú thêm nếu cần..."
                : "Hỏi Shiba AI, tải ảnh đề hoặc chọn kỹ năng..."
            }
            className="w-full resize-none bg-transparent px-4 pt-4 pb-2.5 text-[14.5px] leading-relaxed text-zinc-100 placeholder:text-zinc-500 focus:outline-none max-h-[180px] tsa-scroll"
          />

          {/* Bottom Controls */}
          <div className="flex items-center justify-between px-3 pb-3 pt-1">
            {/* Hidden file inputs */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files) onAddImages(e.target.files);
                e.target.value = "";
              }}
            />
            <input
              ref={gradingFileRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files) {
                  onToggleGradingMode(true);
                  onAddImages(e.target.files);
                }
                e.target.value = "";
              }}
            />

            {/* Left: "+" Popup Menu */}
            <div ref={menuContainerRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen((o) => !o);
                  setSubMenu(null);
                }}
                aria-label="Mở menu chức năng"
                className={`w-8 h-8 rounded-full border flex items-center justify-center transition-all duration-200 ${
                  menuOpen
                    ? "border-amber-400/40 bg-amber-500/15 text-amber-200"
                    : "border-white/[0.1] bg-[#24242B] hover:bg-[#2C2C35] hover:border-white/[0.16] text-zinc-300 hover:text-white"
                }`}
              >
                <Plus
                  className={`w-4 h-4 transition-transform duration-200 ${
                    menuOpen ? "rotate-45" : ""
                  }`}
                />
              </button>

              {menuOpen && (
                <div className="absolute bottom-11 left-0 z-50 flex items-end gap-2 animate-fade-in">
                  <div className="w-[252px] rounded-2xl tsa-glass-panel p-1.5 text-[13px] text-zinc-200">
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        fileInputRef.current?.click();
                      }}
                      className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 hover:bg-white/[0.06] transition text-left"
                    >
                      <ImagePlus className="w-4 h-4 text-amber-300 shrink-0" />
                      <span>Tải ảnh đề lên (tối đa 4 ảnh)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onToggleGradingMode(true);
                        gradingFileRef.current?.click();
                      }}
                      className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 hover:bg-white/[0.06] transition text-left"
                    >
                      <ClipboardCheck className="w-4 h-4 text-rose-300 shrink-0" />
                      <span>Chấm bài làm của tôi</span>
                    </button>

                    <div className="my-1.5 mx-2 border-t border-white/[0.06]" />

                    <button
                      type="button"
                      onMouseEnter={() => setSubMenu("templates")}
                      onClick={() =>
                        setSubMenu((s) =>
                          s === "templates" ? null : "templates"
                        )
                      }
                      className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 transition text-left ${
                        subMenu === "templates"
                          ? "bg-white/[0.07] text-white"
                          : "hover:bg-white/[0.06]"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Terminal className="w-4 h-4 text-teal-300 shrink-0" />
                        <span>Mẫu lệnh</span>
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-zinc-500" />
                    </button>

                    <button
                      type="button"
                      onMouseEnter={() => setSubMenu("skills")}
                      onClick={() =>
                        setSubMenu((s) => (s === "skills" ? null : "skills"))
                      }
                      className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 transition text-left ${
                        subMenu === "skills"
                          ? "bg-white/[0.07] text-white"
                          : "hover:bg-white/[0.06]"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Puzzle className="w-4 h-4 text-emerald-300 shrink-0" />
                        <span>Kỹ năng</span>
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-zinc-500" />
                    </button>
                  </div>

                  {/* Submenu: Templates */}
                  {subMenu === "templates" && (
                    <div className="w-[248px] rounded-2xl tsa-glass-panel p-1.5 text-[12.5px]">
                      {CHAT_COMMAND_TEMPLATES.map((tpl) => (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => {
                            onSelectTemplate(tpl.prompt, tpl.includeExamHistory);
                            setMenuOpen(false);
                            setSubMenu(null);
                          }}
                          className="w-full text-left rounded-xl px-3 py-2.5 hover:bg-white/[0.06] transition"
                        >
                          <div className="font-semibold text-zinc-100">
                            {tpl.label}
                          </div>
                          <div className="text-[11px] text-zinc-400 leading-snug mt-0.5">
                            {tpl.description}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Submenu: Skills */}
                  {subMenu === "skills" && (
                    <div className="w-[262px] rounded-2xl tsa-glass-panel p-1.5 text-[12.5px]">
                      {(Object.keys(CHAT_SKILLS) as ChatSkillId[]).map((sid) => {
                        const skill = CHAT_SKILLS[sid];
                        const isSelected = activeSkillId === sid;
                        return (
                          <button
                            key={sid}
                            type="button"
                            onClick={() => {
                              onSelectSkill(isSelected ? null : sid);
                              setMenuOpen(false);
                              setSubMenu(null);
                            }}
                            className={`w-full text-left rounded-xl px-3 py-2.5 transition ${
                              isSelected
                                ? "bg-amber-500/[0.12] border border-amber-400/[0.28]"
                                : "hover:bg-white/[0.06] border border-transparent"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-zinc-100">
                                {skill.label}
                              </span>
                              {isSelected && (
                                <Sparkles className="w-3 h-3 text-amber-300 shrink-0" />
                              )}
                            </div>
                            <div className="text-[11px] text-zinc-400 leading-snug mt-0.5">
                              {skill.description}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right: Mode dropdown + Send */}
            <div className="flex items-center gap-2">
              <div ref={modeRef} className="relative">
                <button
                  type="button"
                  onClick={() => setModeMenuOpen((o) => !o)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-transparent hover:border-white/[0.08] px-3 py-1.5 text-[12.5px] font-medium text-zinc-300 hover:text-white hover:bg-white/[0.05] transition"
                >
                  <span>{MODE_DETAILS[mode].name}</span>
                  <span className="text-[10px] text-zinc-500">▾</span>
                </button>
                {modeMenuOpen && (
                  <div className="absolute bottom-11 right-0 z-50 w-[238px] rounded-2xl tsa-glass-panel p-1.5 animate-fade-in">
                    {(["standard", "advanced", "deep"] as const).map((m) => {
                      const d = MODE_DETAILS[m];
                      const active = mode === m;
                      return (
                        <button
                          key={m}
                          type="button"
                          onClick={() => {
                            onChangeMode(m);
                            setModeMenuOpen(false);
                          }}
                          className={`w-full text-left rounded-xl px-3 py-2.5 transition ${
                            active
                              ? "bg-amber-500/[0.12] border border-amber-400/[0.22]"
                              : "hover:bg-white/[0.05] border border-transparent"
                          }`}
                        >
                          <div
                            className={`text-[12.5px] font-semibold ${
                              active ? "text-amber-200" : "text-zinc-100"
                            }`}
                          >
                            {d.name}
                          </div>
                          <div className="text-[11px] text-zinc-400 mt-0.5">
                            {d.shortDesc}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <button
                type="button"
                disabled={!canSend}
                onClick={onSend}
                aria-label="Gửi tin nhắn"
                className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-100 to-zinc-100 text-zinc-950 hover:from-amber-200 hover:to-white hover:scale-105 disabled:from-zinc-800 disabled:to-zinc-800 disabled:text-zinc-500 disabled:hover:scale-100 flex items-center justify-center shadow-sm transition-all duration-150"
              >
                {isSending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ArrowUp className="w-4 h-4 stroke-[2.5]" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="text-center text-[11px] text-zinc-500 mt-2.5 tracking-[0.01em]">
        Shiba AI có thể mắc lỗi — hãy kiểm chứng công thức và số liệu quan trọng.
      </div>
    </div>
  );
}
