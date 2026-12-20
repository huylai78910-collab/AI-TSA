"use client";

import React, { useEffect, useState } from "react";

export type ShibaMood = "idle" | "typing" | "thinking" | "happy";
type ShibaHat = "santa" | "grad" | "sunglasses" | "none";

const SHIBA_QUOTES = [
  "Gâu! Hôm nay luyện thêm 1 đề TSA nhé!",
  "Đừng quên ôn Sổ câu sai nha chủ nhân!",
  "Gửi ảnh đề lên, mình soi từng bước giúp bạn!",
  "Bật kỹ năng Casio fx-580VN X là giải vèo vèo!",
  "Cố lên! Mục tiêu TSA đang đến gần rồi!",
  "Chạm đúp vào mình để đổi mũ xinh nha~",
];

const HAT_ORDER: ShibaHat[] = ["santa", "grad", "sunglasses", "none"];
const HAT_LABELS: Record<ShibaHat, string> = {
  santa: "Mũ Noel",
  grad: "Mũ tốt nghiệp",
  sunglasses: "Kính ngầu",
  none: "Tự nhiên",
};

interface PixelShibaSvgProps {
  blinking: boolean;
  mood: ShibaMood;
  hat: ShibaHat;
  size: number;
}

function PixelShibaSvg({ blinking, mood, hat, size }: PixelShibaSvgProps) {
  const fur = "#E39B4D";
  const furDark = "#C27830";
  const cream = "#FFF4E0";
  const outline = "#3A2212";
  const nose = "#26160D";
  const blush = "#FF8FA3";
  const collar = "#B91C1C";
  const bell = "#F59E0B";

  const isHappyEyes = mood === "happy";
  const isThinking = mood === "thinking";
  const isTyping = mood === "typing";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      shapeRendering="crispEdges"
      className="block select-none"
      aria-hidden="true"
    >
      {/* Tail (animated) */}
      <g
        className={
          mood === "happy"
            ? "shiba-tail-fast"
            : "shiba-tail"
        }
        style={{ transformOrigin: "18px 18px" }}
      >
        <rect x="18" y="15" width="2" height="1" fill={outline} />
        <rect x="19" y="14" width="2" height="2" fill={fur} />
        <rect x="20" y="13" width="2" height="2" fill={cream} />
        <rect x="18" y="16" width="2" height="2" fill={furDark} />
        <rect x="20" y="15" width="1" height="2" fill={fur} />
      </g>

      {/* Ears */}
      <g className={isTyping ? "shiba-ear-perk" : ""}>
        {/* Left ear */}
        <rect x="5" y="5" width="1" height="1" fill={outline} />
        <rect x="4" y="6" width="1" height="3" fill={outline} />
        <rect x="6" y="6" width="1" height="2" fill={outline} />
        <rect x="5" y="6" width="1" height="2" fill={fur} />
        <rect x="5" y="7" width="1" height="2" fill={cream} />
        <rect x="6" y="8" width="1" height="1" fill={fur} />

        {/* Right ear */}
        <rect x="15" y="5" width="1" height="1" fill={outline} />
        <rect x="16" y="6" width="1" height="3" fill={outline} />
        <rect x="14" y="6" width="1" height="2" fill={outline} />
        <rect x="15" y="6" width="1" height="2" fill={fur} />
        <rect x="15" y="7" width="1" height="2" fill={cream} />
        <rect x="14" y="8" width="1" height="1" fill={fur} />
      </g>

      {/* Head outline */}
      <rect x="6" y="7" width="9" height="1" fill={outline} />
      <rect x="4" y="9" width="1" height="5" fill={outline} />
      <rect x="16" y="9" width="1" height="5" fill={outline} />
      <rect x="5" y="14" width="11" height="1" fill={outline} />

      {/* Head fur fill */}
      <rect x="5" y="8" width="11" height="6" fill={fur} />
      <rect x="5" y="8" width="11" height="1" fill={furDark} />

      {/* Cream eyebrows */}
      <rect x="7" y="9" width="2" height="1" fill={cream} />
      <rect x="12" y="9" width="2" height="1" fill={cream} />

      {/* Cream snout & cheeks */}
      <rect x="5" y="12" width="11" height="2" fill={cream} />
      <rect x="7" y="11" width="7" height="3" fill={cream} />
      <rect x="9" y="10" width="3" height="2" fill={cream} />

      {/* Blush cheeks */}
      <rect x="6" y="12" width="1" height="1" fill={blush} opacity={mood === "happy" ? 1 : 0.65} />
      <rect x="14" y="12" width="1" height="1" fill={blush} opacity={mood === "happy" ? 1 : 0.65} />

      {/* Eyes */}
      {hat === "sunglasses" ? (
        <g>
          <rect x="5" y="10" width="11" height="1" fill="#18181B" />
          <rect x="6" y="10" width="3" height="2" fill="#111111" />
          <rect x="12" y="10" width="3" height="2" fill="#111111" />
          <rect x="7" y="10" width="1" height="1" fill="#60A5FA" opacity="0.65" />
          <rect x="13" y="10" width="1" height="1" fill="#60A5FA" opacity="0.65" />
        </g>
      ) : isHappyEyes ? (
        <g>
          <rect x="7" y="10" width="2" height="1" fill={nose} />
          <rect x="6" y="11" width="1" height="1" fill={nose} />
          <rect x="12" y="10" width="2" height="1" fill={nose} />
          <rect x="14" y="11" width="1" height="1" fill={nose} />
        </g>
      ) : blinking ? (
        <g>
          <rect x="7" y="11" width="2" height="1" fill={nose} />
          <rect x="12" y="11" width="2" height="1" fill={nose} />
        </g>
      ) : isThinking ? (
        <g>
          <rect x="7" y="10" width="2" height="1" fill={nose} />
          <rect x="12" y="10" width="2" height="1" fill={nose} />
          <rect x="8" y="10" width="1" height="1" fill="#fff" />
          <rect x="13" y="10" width="1" height="1" fill="#fff" />
        </g>
      ) : isTyping ? (
        <g>
          <rect x="7" y="11" width="2" height="1" fill={nose} />
          <rect x="12" y="11" width="2" height="1" fill={nose} />
          <rect x="7" y="10" width="1" height="1" fill={nose} />
          <rect x="12" y="10" width="1" height="1" fill={nose} />
        </g>
      ) : (
        <g>
          <rect x="7" y="10" width="2" height="2" fill={nose} />
          <rect x="7" y="10" width="1" height="1" fill="#fff" />
          <rect x="12" y="10" width="2" height="2" fill={nose} />
          <rect x="12" y="10" width="1" height="1" fill="#fff" />
        </g>
      )}

      {/* Nose & smile */}
      <rect x="10" y="12" width="1" height="1" fill={nose} />
      <rect x="9" y="13" width="1" height="1" fill={outline} />
      <rect x="11" y="13" width="1" height="1" fill={outline} />
      {mood === "happy" && (
        <rect x="10" y="13" width="1" height="1" fill="#EF4444" />
      )}

      {/* Body */}
      <rect x="6" y="15" width="9" height="5" fill={fur} />
      <rect x="5" y="16" width="1" height="4" fill={outline} />
      <rect x="15" y="16" width="1" height="4" fill={outline} />
      <rect x="8" y="16" width="5" height="4" fill={cream} />

      {/* Scarf / Collar + golden bell */}
      <rect x="6" y="15" width="9" height="1" fill={collar} />
      <rect x="10" y="16" width="1" height="1" fill={bell} />

      {/* Paws */}
      <rect x="6" y="20" width="3" height="1" fill={cream} />
      <rect x="12" y="20" width="3" height="1" fill={cream} />
      <rect x="6" y="21" width="3" height="1" fill={outline} />
      <rect x="12" y="21" width="3" height="1" fill={outline} />

      {/* Hats */}
      {hat === "santa" && (
        <g>
          <rect x="7" y="4" width="6" height="2" fill="#DC2626" />
          <rect x="8" y="3" width="4" height="1" fill="#DC2626" />
          <rect x="12" y="3" width="2" height="1" fill="#DC2626" />
          <rect x="14" y="3" width="2" height="2" fill="#FFFFFF" />
          <rect x="6" y="6" width="9" height="1" fill="#FFFFFF" />
        </g>
      )}

      {hat === "grad" && (
        <g>
          <rect x="4" y="5" width="13" height="1" fill="#18181B" />
          <rect x="6" y="4" width="9" height="1" fill="#27272A" />
          <rect x="7" y="6" width="7" height="1" fill="#27272A" />
          <rect x="15" y="5" width="1" height="3" fill={bell} />
          <rect x="15" y="8" width="2" height="1" fill={bell} />
        </g>
      )}
    </svg>
  );
}

interface PixelShibaProps {
  mood?: ShibaMood;
  compact?: boolean;
  onQuickPrompt?: (text: string) => void;
}

export function PixelShiba({ mood = "idle", compact = false }: PixelShibaProps) {
  const [blinking, setBlinking] = useState(false);
  const [jumpKey, setJumpKey] = useState(0);
  const [heartKeys, setHeartKeys] = useState<number[]>([]);
  const [quoteIdx, setQuoteIdx] = useState<number | null>(null);
  const [hatIdx, setHatIdx] = useState(0);
  const [tempHappy, setTempHappy] = useState(false);

  // Periodic natural blink
  useEffect(() => {
    const interval = setInterval(() => {
      setBlinking(true);
      const t = setTimeout(() => setBlinking(false), 160);
      return () => clearTimeout(t);
    }, 3400);
    return () => clearInterval(interval);
  }, []);

  const activeMood: ShibaMood = tempHappy ? "happy" : mood;
  const activeHat = HAT_ORDER[hatIdx];

  const handleInteract = () => {
    setJumpKey((k) => k + 1);
    const id = Date.now();
    setHeartKeys((prev) => [...prev.slice(-3), id]);
    setTimeout(() => {
      setHeartKeys((prev) => prev.filter((x) => x !== id));
    }, 950);

    setTempHappy(true);
    setTimeout(() => setTempHappy(false), 1300);

    if (!compact) {
      setQuoteIdx((prev) =>
        prev === null ? 0 : (prev + 1) % SHIBA_QUOTES.length
      );
    }
  };

  const handleCycleHat = (e: React.MouseEvent) => {
    e.stopPropagation();
    setHatIdx((i) => (i + 1) % HAT_ORDER.length);
    setJumpKey((k) => k + 1);
  };

  if (compact) {
    return (
      <div className="relative inline-flex items-end shrink-0">
        {heartKeys.map((hk) => (
          <span
            key={hk}
            className="shiba-heart pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 text-[12px] select-none"
          >
            ♥
          </span>
        ))}
        <button
          type="button"
          onClick={handleInteract}
          onDoubleClick={handleCycleHat}
          title={`Shiba AI (${HAT_LABELS[activeHat]}) — Bấm để vuốt ve, bấm đúp để đổi mũ`}
          className="group relative rounded-xl p-1 transition hover:bg-white/5 focus:outline-none"
        >
          <div
            key={jumpKey}
            className={jumpKey > 0 ? "shiba-jump" : "shiba-float"}
          >
            <PixelShibaSvg
              blinking={blinking}
              mood={activeMood}
              hat={activeHat}
              size={46}
            />
          </div>
          {mood === "thinking" && (
            <span className="absolute -top-1 -right-1 rounded-full bg-amber-500 px-1 text-[9px] font-bold text-black animate-pulse">
              ...
            </span>
          )}
        </button>
      </div>
    );
  }

  return (
    <div className="relative flex flex-col items-center justify-center mb-2">
      {/* Speech bubble when interacted */}
      <div className="h-7 flex items-center justify-center mb-1">
        {quoteIdx !== null && (
          <div className="rounded-full border border-amber-500/35 bg-[#1E1E1E] px-3 py-1 text-[12px] font-medium text-amber-200 shadow-lg animate-fade-in">
            {SHIBA_QUOTES[quoteIdx]}
          </div>
        )}
        {quoteIdx === null && mood === "thinking" && (
          <div className="rounded-full border border-red-500/35 bg-[#1E1E1E] px-3 py-1 text-[12px] font-medium text-red-200 animate-pulse">
            Gâu gâu... Mình đang suy nghĩ lời giải!
          </div>
        )}
      </div>

      <div className="relative inline-flex items-center justify-center">
        {/* Twinkling pixel sparkles */}
        <span className="shiba-sparkle absolute -left-8 top-3 w-1.5 h-1.5 bg-amber-300/80 rounded-[1px]" />
        <span
          className="shiba-sparkle absolute -right-7 top-5 w-1.5 h-1.5 bg-red-400/70 rounded-[1px]"
          style={{ animationDelay: "0.7s" }}
        />
        <span
          className="shiba-sparkle absolute -left-4 bottom-4 w-1 h-1 bg-white/60 rounded-[1px]"
          style={{ animationDelay: "1.2s" }}
        />
        <span
          className="shiba-sparkle absolute -right-3 bottom-2 w-1 h-1 bg-amber-200/70 rounded-[1px]"
          style={{ animationDelay: "0.3s" }}
        />

        {/* Floating pixel hearts on click */}
        {heartKeys.map((hk) => (
          <span
            key={hk}
            className="shiba-heart pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 text-[18px] text-rose-400 select-none"
          >
            ♥
          </span>
        ))}

        <button
          type="button"
          onClick={handleInteract}
          onDoubleClick={handleCycleHat}
          title="Bấm để vuốt ve Shiba • Bấm đúp để đổi phụ kiện"
          className="group relative cursor-pointer rounded-2xl p-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60"
        >
          <div
            key={jumpKey}
            className={jumpKey > 0 ? "shiba-jump" : "shiba-float"}
          >
            <PixelShibaSvg
              blinking={blinking}
              mood={activeMood}
              hat={activeHat}
              size={104}
            />
          </div>
        </button>
      </div>

      {/* Tiny accessory switcher pill */}
      <button
        type="button"
        onClick={handleCycleHat}
        className="mt-1 rounded-full border border-white/10 bg-[#1E1E1E] hover:border-amber-500/40 px-2.5 py-0.5 text-[10.5px] text-neutral-400 hover:text-amber-300 transition"
      >
        Shiba · {HAT_LABELS[activeHat]}
      </button>
    </div>
  );
}
