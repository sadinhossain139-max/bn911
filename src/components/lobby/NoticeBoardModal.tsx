"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Megaphone,
  X,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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

export function NoticeBoardModal() {
  const noticeBoardOpen = useAppStore((state) => state.noticeBoardOpen);
  const setNoticeBoardOpen = useAppStore((state) => state.setNoticeBoardOpen);

  const [notices, setNotices] = React.useState<SiteNotice[]>([]);
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [dontShowToday, setDontShowToday] = React.useState(false);
  const [failedImages, setFailedImages] = React.useState<Record<string, boolean>>({});
  const autoOpenedRef = React.useRef(false);

  React.useEffect(() => {
    let active = true;
    void getSiteNotices()
      .then((items) => {
        if (!active) return;
        setNotices(items);
        if (items.length > 0 && !autoOpenedRef.current) {
          autoOpenedRef.current = true;
          try {
            const dismissedDate = window.localStorage.getItem(DISMISS_KEY);
            if (dismissedDate !== getTodayKey()) {
              setNoticeBoardOpen(true);
            }
          } catch {
            setNoticeBoardOpen(true);
          }
        }
      })
      .catch(() => undefined);

    return () => {
      active = false;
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
          aria-label="BN911 Notice Board"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={handleClose}
            className="fixed inset-0 bg-slate-900/55 backdrop-blur-sm"
            aria-hidden="true"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="clean-white-theme relative z-10 flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-card border border-border bg-card text-foreground shadow-2xl shadow-slate-900/20"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-border bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-3.5 text-white">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/15">
                  <Megaphone className="h-4 w-4 text-amber-200" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-display text-base font-bold tracking-tight">
                    নোটিশ বোর্ড • BN911
                  </h2>
                  <p className="text-[11px] text-emerald-100">
                    অফিসিয়াল ঘোষণা ও সর্বশেষ আপডেট
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleClose}
                aria-label="Close notice board"
                className="inline-flex h-8 w-8 items-center justify-center rounded-btn bg-white/10 text-white transition-colors hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Horizontal Notice Tabs */}
            {notices.length > 1 ? (
              <div className="flex items-center gap-1.5 overflow-x-auto border-b border-border bg-muted/60 px-4 py-2.5 scrollbar-thin">
                {notices.map((item, idx) => {
                  const active = idx === activeIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      className={cn(
                        "shrink-0 rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                        active
                          ? "border-primary bg-primary text-primary-foreground shadow-sm"
                          : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground"
                      )}
                    >
                      {item.badge || `নোটিশ ${idx + 1}`}
                    </button>
                  );
                })}
              </div>
            ) : null}

            {/* Notice Body */}
            <div className="flex-1 space-y-4 overflow-y-auto p-5 scrollbar-thin">
              {showImage && current.imageUrl ? (
                <div className="overflow-hidden rounded-btn border border-border bg-muted">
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
                    className="max-h-44 w-full object-cover"
                  />
                </div>
              ) : null}

              <div className="space-y-2">
                {current.badge ? (
                  <Badge variant="gold">{current.badge}</Badge>
                ) : null}
                <h3 className="font-display text-lg font-bold leading-snug text-foreground">
                  {current.title}
                </h3>
                <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                  {current.body}
                </p>
              </div>

              {current.ctaHref && current.ctaLabel ? (
                <div className="pt-1">
                  <Link href={current.ctaHref} onClick={handleClose}>
                    <Button variant="primary" size="md" className="w-full sm:w-auto">
                      <span>{current.ctaLabel}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </Link>
                </div>
              ) : null}

              {notices.length > 1 ? (
                <div className="flex items-center justify-between pt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setActiveIndex(
                        (prev) => (prev - 1 + notices.length) % notices.length
                      )
                    }
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    পূর্ববর্তী
                  </Button>
                  <span className="font-numeric text-xs font-medium text-muted-foreground">
                    {activeIndex + 1} / {notices.length}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setActiveIndex((prev) => (prev + 1) % notices.length)
                    }
                  >
                    পরবর্তী
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              ) : null}
            </div>

            {/* Footer: Don't show again today + Close */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-muted/50 px-5 py-3">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-muted-foreground select-none">
                <input
                  type="checkbox"
                  checked={dontShowToday}
                  onChange={(e) => setDontShowToday(e.target.checked)}
                  className="h-4 w-4 rounded border-border accent-emerald-600"
                />
                <span>আজকের জন্য আর দেখাবে না</span>
              </label>

              <Button variant="secondary" size="sm" onClick={handleClose}>
                বন্ধ করুন
              </Button>
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
