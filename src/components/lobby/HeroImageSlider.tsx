"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Sparkles } from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton";
import { getHeroBanners } from "@/lib/api";
import type { HeroBanner } from "@/lib/types";
import { cn } from "@/lib/utils";

const FALLBACK_GRADIENTS = [
  "from-emerald-700 via-emerald-600 to-teal-700",
  "from-slate-900 via-emerald-900 to-slate-800",
  "from-amber-600 via-amber-500 to-emerald-700",
];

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
      <Skeleton className="aspect-[2/1] w-full rounded-card sm:aspect-[21/9]" />
    );
  }

  if (banners.length === 0) {
    return null;
  }

  const current = banners[activeIndex % banners.length];
  const imgFailed = Boolean(failedImages[current.id]);
  const fallbackBg = FALLBACK_GRADIENTS[activeIndex % FALLBACK_GRADIENTS.length];

  return (
    <section
      aria-label="Featured promotions slider"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      className="relative overflow-hidden rounded-card border border-border bg-card shadow-sm"
    >
      <Link
        href={current.ctaHref || "/promotions"}
        className="group relative block aspect-[2/1] w-full overflow-hidden sm:aspect-[21/9]"
      >
        {!imgFailed && current.imageUrl ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={current.imageUrl}
            alt={current.title}
            onError={() =>
              setFailedImages((prev) => ({ ...prev, [current.id]: true }))
            }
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

        {/* Legibility caption overlay when real image loads */}
        {!imgFailed && current.imageUrl ? (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 via-slate-950/35 to-transparent p-4 text-white sm:p-6">
            <h2 className="font-display text-base font-bold leading-snug text-white sm:text-2xl">
              {current.title}
            </h2>
            {current.subtitle ? (
              <p className="mt-0.5 line-clamp-1 text-xs text-white/85 sm:text-sm">
                {current.subtitle}
              </p>
            ) : null}
          </div>
        ) : null}
      </Link>

      {/* Desktop prev/next arrows */}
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

          {/* Slide indicator dots */}
          <div className="absolute bottom-2.5 right-3.5 z-10 flex items-center gap-1.5">
            {banners.map((b, idx) => (
              <button
                key={b.id}
                type="button"
                onClick={() => goTo(idx)}
                aria-label={`Slide ${idx + 1}: ${b.title}`}
                aria-current={idx === activeIndex}
                className={cn(
                  "h-2 rounded-full transition-all",
                  idx === activeIndex
                    ? "w-6 bg-white shadow"
                    : "w-2 bg-white/55 hover:bg-white/85"
                )}
              />
            ))}
          </div>
        </>
      ) : null}
    </section>
  );
}
