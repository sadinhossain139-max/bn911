"use client";

import * as React from "react";
import {
  Dices,
  Flame,
  Heart,
  LayoutGrid,
  Spade,
  Trophy,
  Tv,
  type LucideIcon,
} from "lucide-react";

import type { GameCategory } from "@/lib/types";
import { cn } from "@/lib/utils";

interface CategoryTabOption {
  value: GameCategory;
  label: string;
  icon: LucideIcon;
}

const CATEGORY_OPTIONS: CategoryTabOption[] = [
  { value: "all", label: "All Games", icon: LayoutGrid },
  { value: "casino", label: "Casino", icon: Spade },
  { value: "slots", label: "Slots", icon: Dices },
  { value: "live-casino", label: "Live Casino", icon: Tv },
  { value: "crash", label: "Crash / Aviator", icon: Flame },
  { value: "sports", label: "Sports", icon: Trophy },
];

export interface CategoryTabsProps {
  activeCategory: GameCategory;
  favoritesOnly: boolean;
  favoritesCount: number;
  onSelectCategory: (category: GameCategory) => void;
  onToggleFavorites: () => void;
}

export function CategoryTabs({
  activeCategory,
  favoritesOnly,
  favoritesCount,
  onSelectCategory,
  onToggleFavorites,
}: CategoryTabsProps) {
  return (
    <div
      role="tablist"
      aria-label="Game categories"
      className="flex max-w-full items-center gap-2 overflow-x-auto pb-1 scrollbar-thin"
    >
      {CATEGORY_OPTIONS.map((option) => {
        const Icon = option.icon;
        const isActive = !favoritesOnly && activeCategory === option.value;

        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onSelectCategory(option.value)}
            className={cn(
              "inline-flex shrink-0 items-center gap-2 rounded-btn border px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm",
              isActive
                ? "border-primary bg-primary text-primary-foreground shadow-sm shadow-primary/25"
                : "border-border bg-elevated/70 text-muted-foreground hover:border-primary/40 hover:text-foreground"
            )}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{option.label}</span>
          </button>
        );
      })}

      <button
        type="button"
        role="tab"
        aria-selected={favoritesOnly}
        onClick={onToggleFavorites}
        className={cn(
          "inline-flex shrink-0 items-center gap-2 rounded-btn border px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm",
          favoritesOnly
            ? "border-primary bg-primary text-primary-foreground shadow-sm shadow-primary/25"
            : "border-border bg-elevated/70 text-muted-foreground hover:border-primary/40 hover:text-foreground"
        )}
      >
        <Heart
          className={cn("h-4 w-4 shrink-0", favoritesOnly && "fill-current")}
          aria-hidden="true"
        />
        <span>Favorites</span>
        <span
          className={cn(
            "font-numeric rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none",
            favoritesOnly
              ? "bg-primary-foreground/20 text-primary-foreground"
              : "bg-card text-foreground"
          )}
        >
          {favoritesCount}
        </span>
      </button>
    </div>
  );
}
