"use client";

import * as React from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { Crown, Flame, Heart, Play } from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import type { Game, GameBadge, Volatility } from "@/lib/types";
import { cn, formatBDT } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";

export type GameCardVariant = "default" | "compact";

const VOLATILITY_STYLE: Record<Volatility, { text: string; dot: string }> = {
  Low: { text: "text-success", dot: "bg-success" },
  Medium: { text: "text-primary", dot: "bg-primary" },
  High: { text: "text-gold", dot: "bg-gold" },
};

function GameStatusPill({ badge }: { badge: GameBadge }) {
  if (badge === "NEW") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/45 bg-canvas/85 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary shadow-md backdrop-blur-md">
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 rounded-full bg-primary"
        />
        NEW
      </span>
    );
  }

  if (badge === "HOT") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-orange-400/50 bg-canvas/85 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-orange-300 shadow-md shadow-orange-500/20 backdrop-blur-md">
        <Flame
          className="h-3 w-3 fill-orange-400 text-orange-400"
          aria-hidden="true"
        />
        HOT
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-gold/50 bg-canvas/85 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-gold shadow-md shadow-gold/15 backdrop-blur-md">
      <Crown className="h-3 w-3 text-gold" aria-hidden="true" />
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

  const isCompact = variant === "compact";
  const volatilityMeta = VOLATILITY_STYLE[game.volatility];

  const handleToggleFavorite = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    const nextState = !isFavorite;
    toggleFavorite(game.slug);
    toast({
      title: nextState ? "Added to Favorites" : "Removed from Favorites",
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
        aria-label={`Play ${game.title} by ${game.provider}, ${game.rtp.toFixed(1)}% RTP`}
        className="flex flex-1 flex-col focus-visible:outline-none"
      >
        {/* Thumbnail stage */}
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-elevated">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={game.thumbnailUrl}
            alt={`${game.title} by ${game.provider}`}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-105 group-focus-within:scale-105"
          />

          {/* Bottom legibility scrim */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-canvas/90 via-canvas/25 to-transparent"
          />

          {/* Top-left status pill */}
          {game.badge ? (
            <div className="pointer-events-none absolute left-2.5 top-2.5 z-10">
              <GameStatusPill badge={game.badge} />
            </div>
          ) : null}

          {/* Hover & keyboard-focus Play overlay */}
          <div
            aria-hidden="true"
            className="absolute inset-0 z-10 flex items-center justify-center bg-canvas/60 opacity-0 backdrop-blur-[2px] transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100"
          >
            {isCompact ? (
              <span className="inline-flex h-10 w-10 scale-90 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/35 transition-transform duration-200 group-hover:scale-100 group-focus-within:scale-100">
                <Play className="ml-0.5 h-4 w-4 fill-current" />
              </span>
            ) : (
              <span className="inline-flex scale-95 items-center gap-1.5 rounded-btn bg-primary px-4 py-2 text-xs font-bold text-primary-foreground shadow-lg shadow-primary/35 transition-transform duration-200 group-hover:scale-100 group-focus-within:scale-100">
                <Play className="h-3.5 w-3.5 fill-current" />
                Play Now
              </span>
            )}
          </div>
        </div>

        {/* Footer metadata */}
        {isCompact ? (
          <div className="flex flex-1 flex-col justify-between gap-1 p-2.5">
            <h3 className="truncate font-display text-xs font-semibold text-foreground transition-colors group-hover:text-primary sm:text-sm">
              {game.title}
            </h3>
            <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
              <span className="truncate">{game.provider}</span>
              <span className="font-numeric shrink-0 font-medium text-foreground/85">
                {game.rtp.toFixed(1)}%
              </span>
            </div>
          </div>
        ) : (
          <div className="flex flex-1 flex-col justify-between gap-2 p-3">
            <div className="min-w-0 space-y-0.5">
              <h3 className="truncate font-display text-sm font-semibold leading-snug text-foreground transition-colors group-hover:text-primary">
                {game.title}
              </h3>
              <p className="truncate text-xs text-muted-foreground">
                {game.provider}
              </p>
            </div>

            {/* Scannable game telemetry row */}
            <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-2 text-[11px]">
              <div className="flex items-center gap-2">
                <span className="font-numeric font-semibold text-foreground/90">
                  {game.rtp.toFixed(1)}%{" "}
                  <span className="font-sans font-normal text-muted-foreground">
                    RTP
                  </span>
                </span>
                <span
                  className={cn(
                    "hidden items-center gap-1 font-medium sm:inline-flex",
                    volatilityMeta.text
                  )}
                  title={`${game.volatility} volatility`}
                >
                  <span
                    aria-hidden="true"
                    className={cn("h-1.5 w-1.5 rounded-full", volatilityMeta.dot)}
                  />
                  {game.volatility}
                </span>
              </div>

              <span className="font-numeric hidden shrink-0 text-muted-foreground sm:inline">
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
