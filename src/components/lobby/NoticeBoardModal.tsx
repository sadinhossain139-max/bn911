"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ChevronLeft, ChevronRight, X } from "lucide-react";

import { getSiteNotices } from "@/lib/api";
import type { SiteNotice } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";

const DISMISS_KEY = "bn911_notice_dismissed_date";

function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function CrownBannerArt() {
  return (
    <svg
      viewBox="0 0 112 72"
      className="h-16 w-24 shrink-0 drop-shadow-[0_6px_12px_rgba(0,0,0,0.35)]"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="bn-ann-gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFF4B0" />
          <stop offset="55%" stopColor="#F5B82E" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>
      {/* Floating coins */}
      <circle cx="92" cy="18" r="7" fill="#FBBF24" stroke="#B45309" strokeWidth="1.5" />
      <circle cx="14" cy="40" r="6" fill="#FDE047" stroke="#B45309" strokeWidth="1.4" />
      {/* Red velvet crown inner */}
      <path
        d="M24 58 L16 26 L40 42 L56 14 L72 42 L94 26 L86 58 Z"
        fill="#DC2626"
      />
      {/* Gold crown outline & peaks */}
      <path
        d="M22 58 L14 24 L38 40 L56 12 L74 40 L96 24 L88 58 Z"
        fill="none"
        stroke="url(#bn-ann-gold)"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <rect x="20" y="54" width="70" height="10" rx="4" fill="url(#bn-ann-gold)" />
      <circle cx="14" cy="24" r="5" fill="#FDE047" />
      <circle cx="56" cy="12" r="6" fill="#FDE047" />
      <circle cx="96" cy="24" r="5" fill="#FDE047" />
    </svg>
  );
}

export function NoticeBoardModal() {
  const noticeBoardOpen = useAppStore((state) => state.noticeBoardOpen);
  const setNoticeBoardOpen = useAppStore((state) => state.setNoticeBoardOpen);

  const [notices, setNotices] = React.useState<SiteNotice[]>([]);
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [dontShowToday, setDontShowToday] = React.useState(false);
  const [failedImages, setFailedImages] = React.useState<
    Record<string, boolean>
  >({});
  const autoOpenedRef = React.useRef(false);

  React.useEffect(() => {
    let active = true;
    let openTimer: number | undefined;
    void getSiteNotices()
      .then((items) => {
        if (!active) return;
        setNotices(items);
        if (items.length > 0 && !autoOpenedRef.current) {
          autoOpenedRef.current = true;
          try {
            const dismissedDate = window.localStorage.getItem(DISMISS_KEY);
            if (dismissedDate !== getTodayKey()) {
              openTimer = window.setTimeout(() => {
                if (active) setNoticeBoardOpen(true);
              }, 1200);
            }
          } catch {
            openTimer = window.setTimeout(() => {
              if (active) setNoticeBoardOpen(true);
            }, 1200);
          }
        }
      })
      .catch(() => undefined);

    return () => {
      active = false;
      if (openTimer !== undefined) window.clearTimeout(openTimer);
    };
  }, [setNoticeBoardOpen]);

  const handleClose = React.useCallback(() => {
    if (dontShowToday) {
      try {
        window.localStorage.setItem(DISMISS_KEY, getTodayKey());
      } catch {
        // ignore storage restrictions
      }
    }
    setNoticeBoardOpen(false);
  }, [dontShowToday, setNoticeBoardOpen]);

  React.useEffect(() => {
    if (!noticeBoardOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [noticeBoardOpen, handleClose]);

  if (notices.length === 0) return null;

  const current = notices[activeIndex % notices.length];
  const showImage = Boolean(current.imageUrl && !failedImages[current.id]);

  return (
    <AnimatePresence>
      {noticeBoardOpen ? (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="BN911 Announcement"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={handleClose}
            className="fixed inset-0 bg-black/65 backdrop-blur-sm"
            aria-hidden="true"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 14 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="relative z-10 w-full max-w-md pt-6"
          >
            {/* Floating Yellow X Close Button top-right */}
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close announcement"
              className="absolute right-0 top-0 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-b from-[#FFE066] to-[#E59E0B] text-[#1F2937] shadow-lg transition-transform hover:scale-105 active:scale-95"
            >
              <X className="h-4 w-4 stroke-[2.6]" aria-hidden="true" />
            </button>

            {/* Main Emerald-Teal Announcement Shell */}
            <div className="flex max-h-[82dvh] flex-col overflow-hidden rounded-2xl border border-[#1E8E84] bg-[#064A49] text-white shadow-2xl">
              {/* Teal-Cyan Crown Header */}
              <div className="relative flex items-center gap-2 overflow-hidden bg-gradient-to-r from-[#218D8D] via-[#2AA8A3] to-[#1D7F7E] px-4 py-2.5">
                <CrownBannerArt />
                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-xl font-black tracking-wide text-white drop-shadow-sm">
                    Announcement
                  </h2>
                  <p className="text-[11px] font-semibold text-teal-50/90">
                    BN911 Official Notice • {activeIndex + 1}/{notices.length}
                  </p>
                </div>
              </div>

              {/* Inner Framed Event Board */}
              <div className="flex-1 overflow-y-auto p-3 scrollbar-thin">
                <div className="rounded-xl border-[3px] border-[#5E1A22] bg-[#0B2D25] p-4 shadow-inner">
                  <div className="rounded-lg border border-[#F5C451]/35 bg-[#0E372D]/90 p-4 text-center">
                    <p className="text-[10.5px] font-extrabold uppercase tracking-[0.18em] text-[#D8C79B]">
                      — BN911 • {current.badge || "OFFICIAL EVENT"} —
                    </p>

                    <h3 className="mt-2 font-display text-xl font-black leading-snug text-[#F5D68E]">
                      {current.title}
                    </h3>

                    {showImage && current.imageUrl ? (
                      <div className="mt-3 overflow-hidden rounded-lg border border-[#F5C451]/30">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={current.imageUrl}
                          alt={current.title}
                          onError={() =>
                            setFailedImages((prev) => ({
                              ...prev,
                              [current.id]: true,
                            }))
                          }
                          className="max-h-40 w-full object-cover"
                        />
                      </div>
                    ) : null}

                    <p className="mt-3 whitespace-pre-line text-left text-xs leading-relaxed text-[#E2EFEA] sm:text-[13px]">
                      {current.body}
                    </p>

                    {current.ctaHref && current.ctaLabel ? (
                      <div className="mt-4">
                        <Link
                          href={current.ctaHref}
                          onClick={handleClose}
                          className="inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-b from-[#FFE066] to-[#E59E0B] px-5 py-2 text-xs font-extrabold text-[#1F2937] shadow-md transition-transform active:scale-95"
                        >
                          <span>{current.ctaLabel}</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>

              {/* Golden Previous / Next Pill Buttons */}
              <div className="space-y-2.5 bg-[#053D3C] px-4 pb-3.5 pt-2.5">
                {notices.length > 1 ? (
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setActiveIndex(
                          (prev) => (prev - 1 + notices.length) % notices.length
                        )
                      }
                      className={cn(
                        "flex h-10 items-center justify-center gap-1.5 rounded-full border border-[#FFF1A8] bg-gradient-to-b from-[#FFE46B] via-[#F7BE26] to-[#E3960B] text-sm font-extrabold text-[#6E3400] shadow-md transition-transform active:scale-[0.98]"
                      )}
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                      <span>Previous</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setActiveIndex((prev) => (prev + 1) % notices.length)
                      }
                      className={cn(
                        "flex h-10 items-center justify-center gap-1.5 rounded-full border border-[#FFF1A8] bg-gradient-to-b from-[#FFE46B] via-[#F7BE26] to-[#E3960B] text-sm font-extrabold text-[#6E3400] shadow-md transition-transform active:scale-[0.98]"
                      )}
                    >
                      <span>Next</span>
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ) : null}

                <div className="flex items-center justify-between text-[11px] text-[#A7D8D1]">
                  <label className="flex cursor-pointer items-center gap-2 select-none">
                    <input
                      type="checkbox"
                      checked={dontShowToday}
                      onChange={(e) => setDontShowToday(e.target.checked)}
                      className="h-3.5 w-3.5 rounded border-teal-400 accent-[#F5B82E]"
                    />
                    <span>আজকের জন্য আর দেখাবে না</span>
                  </label>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="font-bold text-[#F5C451] hover:underline"
                  >
                    বন্ধ করুন
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
