"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getHeroSlides } from "@/lib/api";
import type { HeroSlide, HeroSlideTheme } from "@/lib/types";
import { cn } from "@/lib/utils";

const THEME_STYLES: Record<
  HeroSlideTheme,
  {
    bg: string;
    border: string;
    badge: "cyan" | "gold" | "outline";
    button: "primary" | "gold";
  }
> = {
  cyan: {
    bg: "from-primary/20 via-card to-card",
    border: "border-primary/30",
    badge: "cyan",
    button: "primary",
  },
  gold: {
    bg: "from-gold/20 via-card to-card",
    border: "border-gold/35",
    badge: "gold",
    button: "gold",
  },
  violet: {
    bg: "from-violet-500/25 via-card to-card",
    border: "border-violet-400/35",
    badge: "outline",
    button: "primary",
  },
};

export function HeroCarousel() {
  const [slides, setSlides] = React.useState<HeroSlide[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const [reducedMotion, setReducedMotion] = React.useState(false);

  React.useEffect(() => {
    let mounted = true;
    void getHeroSlides().then((data) => {
      if (mounted) {
        setSlides(data);
        setLoading(false);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  React.useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const handler = (event: MediaQueryListEvent) =>
      setReducedMotion(event.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  React.useEffect(() => {
    if (paused || reducedMotion || slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [paused, reducedMotion, slides.length]);

  if (loading) {
    return (
      <div className="relative overflow-hidden rounded-card border border-border bg-card p-6 sm:p-8">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="mt-4 h-9 w-3/4 max-w-md" />
        <Skeleton className="mt-3 h-4 w-full max-w-lg" />
        <Skeleton className="mt-2 h-4 w-2/3 max-w-md" />
        <Skeleton className="mt-6 h-10 w-40" />
      </div>
    );
  }

  if (slides.length === 0) return null;

  const current = slides[activeIndex];
  const style = THEME_STYLES[current.theme];

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % slides.length);
  };

  return (
    <section
      aria-label="Featured promotions"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      className={cn(
        "relative flex min-h-[250px] flex-col justify-between overflow-hidden rounded-card border bg-gradient-to-br p-6 transition-colors duration-300 sm:min-h-[272px] sm:p-8",
        style.bg,
        style.border
      )}
    >
      {/* Subtle decorative ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-primary/10 blur-3xl"
      />

      <AnimatePresence mode="wait">
        <motion.div
          key={current.id}
          initial={reducedMotion ? { opacity: 1 } : { opacity: 0, x: 14 }}
          animate={{ opacity: 1, x: 0 }}
          exit={reducedMotion ? { opacity: 1 } : { opacity: 0, x: -14 }}
          transition={{ duration: reducedMotion ? 0 : 0.24, ease: "easeOut" }}
          className="relative z-10 max-w-xl space-y-3"
        >
          <Badge
            variant={style.badge}
            className={cn(
              "uppercase tracking-wider",
              current.theme === "violet" &&
                "border-violet-400/40 bg-violet-500/15 text-violet-200"
            )}
          >
            {current.badge}
          </Badge>

          <h1 className="font-display text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-3xl">
            {current.title}
          </h1>

          <p className="text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
            {current.subtitle}
          </p>

          <div className="pt-2">
            <Link href={current.ctaHref}>
              <Button variant={style.button} size="md">
                {current.ctaLabel}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Controls: pagination dots + prev/next */}
      <div className="relative z-10 mt-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2" role="tablist" aria-label="Hero slides">
          {slides.map((slide, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`Show slide ${idx + 1}: ${slide.title}`}
                onClick={() => setActiveIndex(idx)}
                className={cn(
                  "h-2 rounded-full transition-all",
                  isActive
                    ? "w-7 bg-primary"
                    : "w-2 bg-border hover:bg-muted-foreground/60"
                )}
              />
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous slide"
            className="inline-flex h-8 w-8 items-center justify-center rounded-btn border border-border bg-elevated/80 text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next slide"
            className="inline-flex h-8 w-8 items-center justify-center rounded-btn border border-border bg-elevated/80 text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
