"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Clock, Sparkles, Ticket, Trophy, X } from "lucide-react";

import { AssetImage } from "@/components/common/AssetImage";
import { toast } from "@/components/ui/toast";
import { CUSTOM_ASSETS } from "@/lib/custom-assets";
import { useAppStore } from "@/store/useAppStore";

interface WheelSegment {
  label: string;
  amount: number;
  fill: string;
}

const WHEEL_SEGMENTS: WheelSegment[] = [
  { label: "৳25", amount: 25, fill: "#FFFFFF" },
  { label: "৳100", amount: 100, fill: "#FFF0D9" },
  { label: "৳200", amount: 200, fill: "#FFFFFF" },
  { label: "৳500", amount: 500, fill: "#FFF0D9" },
  { label: "৳5", amount: 5, fill: "#FFFFFF" },
  { label: "৳10", amount: 10, fill: "#FFF0D9" },
  { label: "৳50", amount: 50, fill: "#FFFFFF" },
  { label: "৳1,000", amount: 1000, fill: "#FFF0D9" },
];

const MASKED_WINNERS = [
  { phone: "01*******4", amount: "৳25.00" },
  { phone: "01*******8", amount: "৳100.00" },
  { phone: "01*******2", amount: "৳50.00" },
  { phone: "01*******9", amount: "৳500.00" },
  { phone: "01*******6", amount: "৳1,000.00" },
];

const RIM_BULBS = Array.from({ length: 12 }, (_, idx) => {
  const angle = (idx * 30 * Math.PI) / 180;
  return {
    left: `${50 + 47 * Math.sin(angle)}%`,
    top: `${50 - 47 * Math.cos(angle)}%`,
  };
});

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function slicePath(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? "0" : "1";
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y} Z`;
}

function getCountdownParts(nowMs: number) {
  const target = new Date(nowMs);
  target.setHours(24, 0, 0, 0);
  const diffSec = Math.max(0, Math.floor((target.getTime() - nowMs) / 1000));
  const days = Math.floor(diffSec / 86400);
  const hours = Math.floor((diffSec % 86400) / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;
  return {
    days: String(days),
    hours: String(hours).padStart(2, "0"),
    mins: String(mins).padStart(2, "0"),
    secs: String(secs).padStart(2, "0"),
  };
}

export function LuckyWheelModal() {
  const router = useRouter();
  const open = useAppStore((state) => state.luckyWheelOpen);
  const setOpen = useAppStore((state) => state.setLuckyWheelOpen);

  const [rotation, setRotation] = React.useState(0);
  const [spinning, setSpinning] = React.useState(false);
  const [wonSegment, setWonSegment] = React.useState<WheelSegment | null>(null);
  const [countdown, setCountdown] = React.useState(() =>
    getCountdownParts(Date.now())
  );

  React.useEffect(() => {
    if (!open) return;
    setCountdown(getCountdownParts(Date.now()));
    const timer = window.setInterval(() => {
      setCountdown(getCountdownParts(Date.now()));
    }, 1000);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.clearInterval(timer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, setOpen]);

  const handleSpin = () => {
    if (spinning) return;
    const count = WHEEL_SEGMENTS.length;
    const sliceDeg = 360 / count;
    const targetIdx = Math.floor(Math.random() * count);
    const chosen = WHEEL_SEGMENTS[targetIdx];

    // Align target slice center directly above center upward pointer (0 deg)
    const sliceCenterAngle = targetIdx * sliceDeg + sliceDeg / 2;
    const desiredMod = (360 - sliceCenterAngle) % 360;
    const currentMod = ((rotation % 360) + 360) % 360;
    const delta = (desiredMod - currentMod + 360) % 360;
    const nextRotation = rotation + 360 * 5 + delta;

    setWonSegment(null);
    setSpinning(true);
    setRotation(nextRotation);

    window.setTimeout(() => {
      setSpinning(false);
      setWonSegment(chosen);
    }, 4100);
  };

  const handleClaim = () => {
    if (!wonSegment) {
      handleSpin();
      return;
    }
    toast({
      title: `বোনাস রিওয়ার্ড: ${wonSegment.label}`,
      description: "যোগ্য অফার ও শর্তাবলী দেখতে প্রমোশন পেজে নেওয়া হচ্ছে।",
      variant: "success",
    });
    setOpen(false);
    router.push("/promotions");
  };

  const sliceDeg = 360 / WHEEL_SEGMENTS.length;

  return (
    <AnimatePresence>
      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="BN911 Lucky Spin Wheel"
          className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-4"
        >
          {/* Dark Frameless Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm"
            aria-hidden="true"
          />

          {/* Floating Frameless Lucky Wheel Stage */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ duration: 0.2 }}
            className="relative z-10 flex w-full max-w-sm flex-col items-center text-white"
          >
            {/* Top-right white-bordered circular Close button */}
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close Lucky Wheel"
              className="absolute right-0 top-1 z-30 inline-flex h-9 w-9 items-center justify-center rounded-full border-2 border-white/85 bg-black/40 text-white transition-colors hover:bg-white/20"
            >
              <X className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
            </button>

            {/* Ornate Golden Crown + Crimson Rewards Ribbon Banner */}
            <div className="relative flex flex-col items-center">
              <svg
                viewBox="0 0 180 64"
                className="-mb-3 h-14 w-44 drop-shadow-[0_4px_12px_rgba(245,184,46,0.5)]"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="bn-crown-gold" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#FEF08A" />
                    <stop offset="50%" stopColor="#F59E0B" />
                    <stop offset="100%" stopColor="#B45309" />
                  </linearGradient>
                </defs>
                {/* Laurel / trumpet flourishes */}
                <path
                  d="M20 48 Q45 36 62 46 L52 54 Q36 46 20 48 Z"
                  fill="url(#bn-crown-gold)"
                />
                <path
                  d="M160 48 Q135 36 118 46 L128 54 Q144 46 160 48 Z"
                  fill="url(#bn-crown-gold)"
                />
                {/* Royal crown */}
                <path
                  d="M54 50 L48 24 L72 34 L90 12 L108 34 L132 24 L126 50 Z"
                  fill="url(#bn-crown-gold)"
                  stroke="#FEF9C3"
                  strokeWidth="1.5"
                />
                <circle cx="90" cy="12" r="4" fill="#EF4444" />
                <circle cx="48" cy="24" r="3.5" fill="#FDE047" />
                <circle cx="132" cy="24" r="3.5" fill="#FDE047" />
                <circle cx="90" cy="36" r="4.5" fill="#38BDF8" stroke="#FEF9C3" strokeWidth="1" />
              </svg>

              <div className="relative z-10 flex items-center justify-center rounded-xl border border-amber-200/70 bg-gradient-to-r from-[#EF4444] via-[#DC2626] to-[#B91C1C] px-10 py-1.5 shadow-[0_6px_18px_rgba(220,38,38,0.65)]">
                <span className="font-display text-lg font-extrabold tracking-wide text-white drop-shadow">
                  Rewards
                </span>
              </div>
            </div>

            {/* Ticket Badge & Gold Subtitle */}
            <div className="mt-2.5 flex items-center gap-1.5 text-center">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-sky-400/50 bg-slate-900/80 text-sky-300 shadow">
                <Ticket className="h-4 w-4" aria-hidden="true" />
              </span>
              <h2 className="font-display text-sm font-extrabold text-[#F5C451] drop-shadow sm:text-base">
                BN911 মেম্বারশিপ ডে মিশন টিকেট
              </h2>
            </div>

            {/* Remaining Time Dark Slate Boxes */}
            <div className="mt-2.5 flex items-center gap-2 text-xs">
              <div className="flex items-center gap-1 text-slate-200">
                <Clock className="h-4 w-4 text-[#F5B82E]" aria-hidden="true" />
                <span className="text-[11px] font-medium">Remaining time</span>
              </div>
              <div className="flex items-center gap-1">
                {[
                  { val: countdown.days, unit: "Day" },
                  { val: countdown.hours, unit: "hr" },
                  { val: countdown.mins, unit: "min" },
                  { val: countdown.secs, unit: "sec" },
                ].map((item, idx) => (
                  <React.Fragment key={item.unit}>
                    <div className="flex flex-col items-center">
                      <span className="font-numeric inline-flex h-8 min-w-[34px] items-center justify-center rounded-lg border border-slate-600/80 bg-[#1E293B] px-1.5 text-base font-black text-white shadow-inner">
                        {item.val}
                      </span>
                      <span className="mt-0.5 text-[9.5px] font-medium text-slate-300">
                        {item.unit}
                      </span>
                    </div>
                    {idx < 3 ? (
                      <span className="-mt-3.5 text-sm font-black text-white">
                        :
                      </span>
                    ) : null}
                  </React.Fragment>
                ))}
              </div>
            </div>

            {/* Fiery Glowing Golden 8-Segment Wheel */}
            <div className="relative mt-3 flex h-[272px] w-[272px] items-center justify-center">
              {/* Outer Fiery Golden Rim */}
              <div className="relative flex h-[256px] w-[256px] items-center justify-center rounded-full border-[6px] border-[#F59E0B] bg-gradient-to-br from-[#FEF08A] via-[#F59E0B] to-[#D97706] p-2.5 shadow-[0_0_48px_rgba(251,191,36,0.65)]">
                {/* 12 Incandescent Rim Bulbs */}
                {RIM_BULBS.map((pos, idx) => (
                  <span
                    key={idx}
                    aria-hidden="true"
                    style={{ left: pos.left, top: pos.top }}
                    className="pointer-events-none absolute z-20 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#FEF9C3] shadow-[0_0_8px_#FFFBEB]"
                  />
                ))}

                {/* Rotating Slice Wheel */}
                <div
                  style={{
                    transform: `rotate(${rotation}deg)`,
                    transition: "transform 4.1s cubic-bezier(0.16, 1, 0.3, 1)",
                  }}
                  className="relative h-full w-full overflow-hidden rounded-full shadow-inner"
                >
                  <AssetImage
                    src={CUSTOM_ASSETS.WHEEL_ART}
                    alt="BN911 Lucky Wheel"
                    width={240}
                    height={240}
                    className="h-full w-full object-contain"
                    fallback={
                      <svg viewBox="0 0 200 200" className="h-full w-full">
                        {WHEEL_SEGMENTS.map((seg, idx) => {
                          const start = idx * sliceDeg;
                          const end = start + sliceDeg;
                          const mid = start + sliceDeg / 2;
                          const iconPos = polarToCartesian(100, 100, 74, mid);
                          const labelPos = polarToCartesian(100, 100, 52, mid);
                          return (
                            <g key={seg.label}>
                              <path
                                d={slicePath(100, 100, 99, start, end)}
                                fill={seg.fill}
                                stroke="#FDBA74"
                                strokeWidth="1"
                              />
                              <circle
                                cx={iconPos.x}
                                cy={iconPos.y}
                                r="7"
                                fill="#F59E0B"
                                stroke="#FEF3C7"
                                strokeWidth="1"
                              />
                              <text
                                x={labelPos.x}
                                y={labelPos.y}
                                fill="#92400E"
                                fontSize="11.5"
                                fontWeight="900"
                                textAnchor="middle"
                                dominantBaseline="middle"
                                transform={`rotate(${mid}, ${labelPos.x}, ${labelPos.y})`}
                              >
                                {seg.label}
                              </text>
                            </g>
                          );
                        })}
                      </svg>
                    }
                  />
                </div>

                {/* Crimson-Ringed Golden Center GO Button with Upward Pointer */}
                <div className="absolute z-30 flex items-center justify-center">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-4 left-1/2 h-0 w-0 -translate-x-1/2 border-b-[18px] border-l-[9px] border-r-[9px] border-b-[#DC2626] border-l-transparent border-r-transparent drop-shadow"
                  />
                  <button
                    type="button"
                    onClick={handleSpin}
                    disabled={spinning}
                    aria-label="স্পিন শুরু করুন"
                    className="relative flex h-14 w-14 items-center justify-center rounded-full border-[3px] border-[#DC2626] bg-gradient-to-b from-[#FFE066] via-[#FBBF24] to-[#F59E0B] font-display text-base font-black text-[#DC2626] shadow-lg transition-transform hover:scale-105 active:scale-95 disabled:opacity-75"
                  >
                    {spinning ? "..." : "GO"}
                  </button>
                </div>
              </div>
            </div>

            {/* Result Hint & Warm Golden-Peach Claim Pill */}
            <div className="mt-3 flex w-full flex-col items-center space-y-2.5 text-center">
              {wonSegment ? (
                <p className="inline-flex items-center gap-1.5 rounded-full border border-[#FFD15C]/50 bg-[#F5B82E]/20 px-3 py-1 text-xs font-bold text-[#FFD15C]">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  অভিনন্দন! স্পিন ফলাফল: {wonSegment.label}
                </p>
              ) : null}

              <button
                type="button"
                onClick={handleClaim}
                disabled={spinning}
                className="w-56 rounded-full bg-gradient-to-b from-[#FFE6A3] via-[#F7B955] to-[#E59332] py-2.5 font-display text-sm font-extrabold text-[#9A3412] shadow-lg transition-transform hover:brightness-105 active:scale-[0.98] disabled:opacity-60"
              >
                {wonSegment ? `Claim ${wonSegment.label}` : "Claim"}
              </button>

              {/* Slim Progress Strip */}
              <div className="flex w-72 items-center justify-end rounded-full border border-slate-500/70 bg-slate-900/70 px-3 py-0.5 text-[11px] font-bold text-slate-200">
                <span>{wonSegment ? "100.00%" : "0.00%"}</span>
              </div>

              {/* Golden-Lit Winner Marquee Bar with Trophy */}
              <div className="relative flex w-full items-center gap-2 rounded-xl border border-[#F5B82E]/60 bg-gradient-to-r from-[#1F1A14] via-[#2B2216] to-[#1F1A14] px-3 py-2 shadow-[0_0_20px_rgba(245,184,46,0.25)]">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-[#FFE066] to-[#D97706] text-[#042624] shadow">
                  <Trophy className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1 overflow-hidden">
                  <div className="animate-marquee flex items-center gap-8 whitespace-nowrap text-xs font-bold">
                    {[...MASKED_WINNERS, ...MASKED_WINNERS].map((w, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-3"
                      >
                        <span className="text-slate-200">{w.phone}</span>
                        <span className="font-mono text-[#F5B82E]">
                          {w.amount}
                        </span>
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <p className="px-2 text-[10px] leading-snug text-slate-300/80">
                * প্রোমোশনাল স্পিন বোনাস ও পুরস্কার BN911 প্রোমোশন শর্তাবলী ও
                ওয়েজারিং নিয়ম অনুযায়ী প্রযোজ্য।
              </p>
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
