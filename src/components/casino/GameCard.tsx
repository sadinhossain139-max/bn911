"use client";

import * as React from "react";
import Link from "next/link";
import { Heart, Play } from "lucide-react";
import { toast } from "@/components/ui/toast";
import type { Game } from "@/lib/types";
import { cn } from "@/lib/utils";
import {
  getGameFallbackArtwork,
  isLikelyBrokenThumbnail,
} from "@/lib/game-art";
import { useAppStore } from "@/store/useAppStore";

export type GameCardVariant = "default" | "compact";

export interface GameCardProps {
  game: Game;
  variant?: GameCardVariant;
  className?: string;
}

function getRibbonLabel(game: Game): {
  label: string;
  classes: string;
} | null {
  if (game.badge === "HOT" || (!game.badge && game.isPopular)) {
    return {
      label: "HOT",
      classes: "bg-gradient-to-r from-[#DC2626] to-[#EF4444] text-white",
    };
  }
  if (game.badge === "NEW") {
    return {
      label: "NEW",
      classes: "bg-gradient-to-r from-[#10B981] to-[#059669] text-white",
    };
  }
  if (game.badge === "EXCLUSIVE") {
    return {
      label: "BONUS",
      classes: "bg-gradient-to-r from-[#F97316] to-[#F59E0B] text-white",
    };
  }
  return null;
}

export function GameCard({
  game,
  variant = "default",
  className,
}: GameCardProps) {
  const favorites = useAppStore((state) => state.favorites);
  const toggleFavorite = useAppStore((state) => state.toggleFavorite);
  const addRecentlyPlayed = useAppStore((state) => state.addRecentlyPlayed);

  const isFavorite = favorites.includes(game.slug);
  const [imgError, setImgError] = React.useState(false);

  const fallbackSrc = React.useMemo(
    () => getGameFallbackArtwork(game),
    [game]
  );

  const useFallback = imgError || isLikelyBrokenThumbnail(game.thumbnailUrl);
  const imageSrc = useFallback ? fallbackSrc : game.thumbnailUrl;
  const ribbon = getRibbonLabel(game);

  const handleFavoriteClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    toggleFavorite(game.slug);
    toast({
      title: isFavorite
        ? `${game.title} ফেভারিট থেকে সরানো হয়েছে`
        : `${game.title} ফেভারিটে যোগ করা হয়েছে`,
      variant: "success",
    });
  };

  return (
    <Link
      href={`/game/${game.slug}`}
      onClick={() => addRecentlyPlayed(game.slug)}
      className={cn(
        "group relative block aspect-[4/5] w-full overflow-hidden rounded-2xl border border-[#126861]/70 bg-[#042624] shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:border-[#F5B82E]/85 hover:shadow-[0_10px_24px_-8px_rgba(245,184,46,0.38)] active:scale-[0.98]",
        className
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={imageSrc}
        alt={game.title}
        loading="lazy"
        onError={() => {
          if (!imgError) setImgError(true);
        }}
        className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
      />

      {/* Angled top-left corner ribbon */}
      {ribbon ? (
        <span
          className={cn(
            "pointer-events-none absolute -left-6 top-2.5 z-10 w-20 -rotate-45 py-0.5 text-center text-[8px] font-black uppercase tracking-wider shadow-md",
            ribbon.classes
          )}
        >
          {ribbon.label}
        </span>
      ) : null}

      {/* Top-right crisp white heart toggle */}
      <button
        type="button"
        onClick={handleFavoriteClick}
        aria-label={
          isFavorite
            ? `Remove ${game.title} from favorites`
            : `Add ${game.title} to favorites`
        }
        aria-pressed={isFavorite}
        className={cn(
          "absolute right-1.5 top-1.5 z-10 flex h-7 w-7 items-center justify-center rounded-full transition-transform hover:scale-110 active:scale-95",
          isFavorite
            ? "text-rose-500 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]"
            : "text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)] hover:text-[#FFD15C]"
        )}
      >
        <Heart
          className={cn("h-4 w-4", isFavorite && "fill-current")}
          strokeWidth={2.4}
        />
      </button>

      {/* Desktop hover play cue */}
      <span className="pointer-events-none absolute inset-0 hidden items-center justify-center bg-black/25 opacity-0 transition-opacity duration-200 group-hover:flex group-hover:opacity-100">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#FFD15C] to-[#F5B82E] text-[#042624] shadow-lg">
          <Play className="ml-0.5 h-4 w-4 fill-current" />
        </span>
      </span>

      {/* Bottom dark vignette + centered title & crisp provider signature */}
      <div
        className={cn(
          "pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/95 via-black/60 to-transparent text-center",
          variant === "compact" ? "px-1.5 pb-1.5 pt-6" : "px-2 pb-2 pt-8"
        )}
      >
        <h3
          className={cn(
            "line-clamp-1 font-extrabold leading-tight text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]",
            variant === "compact" ? "text-[11px]" : "text-xs sm:text-[13px]"
          )}
        >
          {game.title}
        </h3>
        <p className="mt-0.5 truncate text-[9.5px] font-black uppercase tracking-wider text-white/90 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
          {game.provider}
        </p>
      </div>
    </Link>
  );
}

export function GameCardSkeleton({
  variant = "default",
  className,
}: {
  variant?: GameCardVariant;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative aspect-[4/5] w-full animate-pulse overflow-hidden rounded-2xl border border-[#126861]/60 bg-[#0A4B47]/70",
        variant === "compact" && "rounded-xl",
        className
      )}
    >
      <div className="absolute inset-x-2.5 bottom-2.5 flex flex-col items-center space-y-1">
        <div className="h-3 w-4/5 rounded bg-[#0F5E59]" />
        <div className="h-2.5 w-1/2 rounded bg-[#0F5E59]/80" />
      </div>
    </div>
  );
}
