"use client";

import * as React from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { Crown, Flame, Heart, Play } from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import {
  getGameFallbackArtwork,
  isLikelyBrokenThumbnail,
} from "@/lib/game-art";
import type { Game, GameBadge, Volatility } from "@/lib/types";
import { cn, formatBDT } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";

export type GameCardVariant = "default" | "compact";

const VOLATILITY_STYLE: Record<
  Volatility,
  { text: string; dot: string; labelBn: string }
> = {
  Low: { text: "text-success", dot: "bg-success", labelBn: "সহজ" },
  Medium: { text: "text-primary", dot: "bg-primary", labelBn: "মাঝারি" },
  High: { text: "text-gold", dot: "bg-gold", labelBn: "উচ্চ" },
};

function GameStatusPill({ badge }: { badge: GameBadge }) {
  if (badge === "NEW") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-white/95 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700 shadow-sm backdrop-blur-md">
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 rounded-full bg-emerald-600"
        />
        NEW
      </span>
    );
  }

  if (badge === "HOT") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-orange-200 bg-white/95 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-orange-600 shadow-sm backdrop-blur-md">
        <Flame
          className="h-3 w-3 fill-orange-500 text-orange-500"
          aria-hidden="true"
        />
        HOT
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-white/95 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-700 shadow-sm backdrop-blur-md">
      <Crown className="h-3 w-3 text-amber-600" aria-hidden="true" />
      EXCLUSIVE
    </span>
  );
}

export interface GameCardProps {
  game: Game;
  variant?: GameCardVariant;
  className?: string;
}

export function GameCard({
  game,
  variant = "default",
  className,
}: GameCardProps) {
  const prefersReducedMotion = useReducedMotion();
  const isFavorite = useAppStore((state) =>
    state.favorites.includes(game.slug)
  );
  const toggleFavorite = useAppStore((state) => state.toggleFavorite);
  const addRecentlyPlayed = useAppStore((state) => state.addRecentlyPlayed);

  const [imgError, setImgError] = React.useState(false);

  React.useEffect(() => {
    setImgError(false);
  }, [game.thumbnailUrl, game.slug]);

  const fallbackArtwork = React.useMemo(
    () => getGameFallbackArtwork(game),
    [game]
  );

  const useFallback = imgError || isLikelyBrokenThumbnail(game.thumbnailUrl);
  const resolvedSrc = useFallback ? fallbackArtwork : game.thumbnailUrl;

  const isCompact = variant === "compact";
  const volatilityMeta = VOLATILITY_STYLE[game.volatility];

  const handleToggleFavorite = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    const nextState = !isFavorite;
    toggleFavorite(game.slug);
    toast({
      title: nextState ? "পছন্দের তালিকায় যুক্ত হয়েছে" : "পছন্দের তালিকা থেকে সরানো হয়েছে",
      description: game.title,
      variant: nextState ? "info" : "default",
      durationMs: 2200,
    });
  };

  return (
    <article
      className={cn(
        "card-glow group relative flex flex-col overflow-hidden rounded-card border border-border bg-card",
        className
      )}
    >
      <Link
        href={`/game/${game.slug}`}
        onClick={() => addRecentlyPlayed(game.slug)}
        aria-label={`${game.title} খেলুন`}
        className="flex flex-1 flex-col focus-visible:outline-none"
      >
        {/* Thumbnail stage */}
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-900">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={resolvedSrc}
            alt={`${game.title} — ${game.provider}`}
            loading="lazy"
            decoding="async"
            onError={() => {
              if (!imgError) setImgError(true);
            }}
            className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-105 group-focus-within:scale-105"
          />

          {/* Bottom legibility scrim */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-slate-950/60 via-slate-950/15 to-transparent"
          />

          {/* Top-left status pill */}
          {game.badge ? (
            <div className="pointer-events-none absolute left-2 top-2 z-10">
              <GameStatusPill badge={game.badge} />
            </div>
          ) : null}

          {/* Hover & keyboard-focus Play overlay */}
          <div
            aria-hidden="true"
            className="absolute inset-0 z-10 flex items-center justify-center bg-slate-950/45 opacity-0 backdrop-blur-[2px] transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100"
          >
            {isCompact ? (
              <span className="inline-flex h-10 w-10 scale-90 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/35 transition-transform duration-200 group-hover:scale-100 group-focus-within:scale-100">
                <Play className="ml-0.5 h-4 w-4 fill-current" />
              </span>
            ) : (
              <span className="inline-flex scale-95 items-center gap-1.5 rounded-btn bg-primary px-4 py-2 text-xs font-bold text-primary-foreground shadow-lg shadow-primary/35 transition-transform duration-200 group-hover:scale-100 group-focus-within:scale-100">
                <Play className="h-3.5 w-3.5 fill-current" />
                এখনই খেলুন
              </span>
            )}
          </div>
        </div>

        {/* Footer metadata — ultra-clean, zero RTP clutter */}
        {isCompact ? (
          <div className="flex flex-1 flex-col justify-between gap-0.5 p-2.5">
            <h3 className="truncate font-display text-xs font-semibold text-foreground transition-colors group-hover:text-primary sm:text-sm">
              {game.title}
            </h3>
            <p className="truncate text-[11px] text-muted-foreground">
              {game.provider}
            </p>
          </div>
        ) : (
          <div className="flex flex-1 flex-col justify-between gap-2 p-2.5 sm:p-3">
            <div className="min-w-0 space-y-0.5">
              <h3 className="truncate font-display text-xs font-semibold leading-snug text-foreground transition-colors group-hover:text-primary sm:text-sm">
                {game.title}
              </h3>
              <p className="truncate text-[11px] text-muted-foreground sm:text-xs">
                {game.provider}
              </p>
            </div>

            {/* Clean minimal metadata row */}
            <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-1.5 text-[11px]">
              <span
                className={cn(
                  "inline-flex items-center gap-1 font-medium",
                  volatilityMeta.text
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn("h-1.5 w-1.5 rounded-full", volatilityMeta.dot)}
                />
                {volatilityMeta.labelBn}
              </span>

              <span className="font-numeric shrink-0 text-muted-foreground">
                {formatBDT(game.minBetBDT, { decimals: 0 })}+
              </span>
            </div>
          </div>
        )}
      </Link>

      {/* Top-right accessible Favorite button (36px+ touch target) */}
      <motion.button
        type="button"
        onClick={handleToggleFavorite}
        whileTap={prefersReducedMotion ? undefined : { scale: 0.85 }}
        aria-label={
          isFavorite
            ? `Remove ${game.title} from favorites`
            : `Add ${game.title} to favorites`
        }
        aria-pressed={isFavorite}
        className={cn(
          "absolute right-2 top-2 z-20 inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full border backdrop-blur-md transition-colors",
          isFavorite
            ? "border-danger/55 bg-canvas/85 text-danger"
            : "border-border/80 bg-canvas/75 text-muted-foreground hover:border-primary/50 hover:text-foreground"
        )}
      >
        <motion.span
          animate={
            isFavorite && !prefersReducedMotion
              ? { scale: [1, 1.28, 1] }
              : { scale: 1 }
          }
          transition={{ duration: 0.24, ease: "easeOut" }}
          className="inline-flex items-center justify-center"
        >
          <Heart
            className={cn("h-4 w-4", isFavorite && "fill-current")}
            aria-hidden="true"
          />
        </motion.span>
      </motion.button>
    </article>
  );
}

export function GameCardSkeleton({
  variant = "default",
  className,
}: {
  variant?: GameCardVariant;
  className?: string;
}) {
  const isCompact = variant === "compact";

  return (
    <div
      className={cn(
        "overflow-hidden rounded-card border border-border bg-card",
        className
      )}
    >
      <Skeleton className="aspect-[16/10] w-full rounded-none" />
      {isCompact ? (
        <div className="space-y-1.5 p-2.5">
          <Skeleton className="h-3.5 w-3/4" />
          <div className="flex items-center justify-between gap-2">
            <Skeleton className="h-3 w-1/2" />
            <Skeleton className="h-3 w-9" />
          </div>
        </div>
      ) : (
        <div className="space-y-2 p-3">
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
          <div className="flex items-center justify-between border-t border-border/60 pt-2">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="hidden h-3 w-10 sm:block" />
          </div>
        </div>
      )}
    </div>
  );
}
