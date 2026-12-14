"use client";

import * as React from "react";
import Link from "next/link";
import { Skeleton } from "@/components/ui/skeleton";

import {
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from "lucide-react";

import { getHeroBanners } from "@/lib/api";
import { CUSTOM_ASSETS } from "@/lib/custom-assets";
import type { HeroBanner } from "@/lib/types";
import { cn } from "@/lib/utils";

const FALLBACK_GRADIENTS = [
  "from-[#052D2B] via-[#0A4B47] to-[#0E5E59]",
  "from-[#042624] via-[#083B38] to-[#8C5F11]",
  "from-[#0A4B47] via-[#0E5E59] to-[#B67E16]",
];

function isPlaceholderBannerUrl(url: string | undefined | null): boolean {
  if (!url) return true;
  const trimmed = url.trim();
  if (!trimmed) return true;
  return trimmed.startsWith("/assets/banners/");
}

export function HeroImageSlider() {
  const [banners, setBanners] = React.useState<HeroBanner[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [failedImages, setFailedImages] = React.useState<Record<string, boolean>>({});
  const [paused, setPaused] = React.useState(false);

  const touchStartX = React.useRef<number | null>(null);
  const touchEndX = React.useRef<number | null>(null);

  React.useEffect(() => {
    let active = true;
    void getHeroBanners()
      .then((items) => {
        if (!active) return;
        setBanners(items);
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  React.useEffect(() => {
    if (paused || banners.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % banners.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [paused, banners.length]);

  const goTo = (index: number) => {
    if (banners.length === 0) return;
    setActiveIndex((index + banners.length) % banners.length);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchEndX.current = null;
    touchStartX.current = e.targetTouches[0]?.clientX ?? null;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.targetTouches[0]?.clientX ?? null;
  };

  const handleTouchEnd = () => {
    if (touchStartX.current === null || touchEndX.current === null) return;
    const delta = touchStartX.current - touchEndX.current;
    if (Math.abs(delta) > 40) {
      if (delta > 0) {
        goTo(activeIndex + 1);
      } else {
        goTo(activeIndex - 1);
      }
    }
    touchStartX.current = null;
    touchEndX.current = null;
  };

  if (loading) {
    return (
      <Skeleton className="aspect-[16/9] w-full rounded-2xl bg-[#0A4B47] sm:aspect-[21/9]" />
    );
  }

  if (banners.length === 0) {
    return null;
  }

  const safeIdx = activeIndex % banners.length;
  const current = banners[safeIdx];
  const presetBannerUrl =
    CUSTOM_ASSETS.HERO_BANNERS[safeIdx % CUSTOM_ASSETS.HERO_BANNERS.length];

  const hasCustomRemoteUrl =
    !isPlaceholderBannerUrl(current.imageUrl) && !failedImages[current.id];
  const resolvedSrc = hasCustomRemoteUrl ? current.imageUrl : presetBannerUrl;
  const localBannerFailed = Boolean(failedImages[`local-${safeIdx}`]);
  const fallbackBg = FALLBACK_GRADIENTS[safeIdx % FALLBACK_GRADIENTS.length];

  return (
    <section
      aria-label="Featured promotions slider"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      className="relative overflow-hidden rounded-2xl border border-[#126861]/70 bg-[#042726] shadow-md"
    >
      <Link
        href={current.ctaHref || "/promotions"}
        className="group relative block aspect-[16/9] w-full overflow-hidden sm:aspect-[21/9]"
      >
        {!localBannerFailed && resolvedSrc ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={resolvedSrc}
            alt={current.title}
            onError={() => {
              if (hasCustomRemoteUrl) {
                setFailedImages((prev) => ({ ...prev, [current.id]: true }));
              } else {
                setFailedImages((prev) => ({ ...prev, [`local-${safeIdx}`]: true }));
              }
            }}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
          />
        ) : (
          <div
            className={cn(
              "flex h-full w-full flex-col justify-end bg-gradient-to-br p-5 text-white sm:p-8",
              fallbackBg
            )}
          >
            <div className="max-w-xl space-y-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-200 backdrop-blur-sm">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                BN911 Exclusive
              </span>
              <h2 className="font-display text-lg font-bold leading-snug text-white sm:text-2xl lg:text-3xl">
                {current.title}
              </h2>
              {current.subtitle ? (
                <p className="line-clamp-2 text-xs text-white/90 sm:text-sm">
                  {current.subtitle}
                </p>
              ) : null}
            </div>
          </div>
        )}

        {/* Only render dark text caption when showing an external CMS image; local BN911 banners contain built-in art & typography */}
        {hasCustomRemoteUrl && !localBannerFailed ? (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 via-slate-950/35 to-transparent p-4 pb-7 text-white sm:p-6">
            <h2 className="font-display text-base font-bold leading-snug text-white sm:text-2xl">
              {current.title}
            </h2>
            {current.subtitle ? (
              <p className="mt-0.5 line-clamp-1 text-xs text-white/85 sm:text-sm">
                {current.subtitle}
              </p>
            ) : null}
          </div>
        ) : (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-black/45 to-transparent"
          />
        )}
      </Link>

      {/* Desktop prev/next arrows & centered bottom dots */}
      {banners.length > 1 ? (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              goTo(activeIndex - 1);
            }}
            aria-label="Previous banner"
            className="absolute left-3 top-1/2 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-900 shadow-md transition hover:bg-white sm:inline-flex"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              goTo(activeIndex + 1);
            }}
            aria-label="Next banner"
            className="absolute right-3 top-1/2 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-900 shadow-md transition hover:bg-white sm:inline-flex"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>

          {/* Centered indicator dots */}
          <div className="absolute bottom-2.5 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5">
            {banners.map((b, idx) => (
              <button
                key={b.id}
                type="button"
                onClick={() => goTo(idx)}
                aria-label={`Slide ${idx + 1}: ${b.title}`}
                aria-current={idx === safeIdx}
                className={cn(
                  "rounded-full transition-all",
                  idx === safeIdx
                    ? "h-2.5 w-2.5 bg-white shadow"
                    : "h-2 w-2 bg-white/45 hover:bg-white/80"
                )}
              />
            ))}
          </div>
        </>
      ) : null}
    </section>
  );
}
