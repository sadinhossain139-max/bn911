"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Clock,
  Flame,
  RotateCcw,
  SearchX,
} from "lucide-react";

import { CategoryTabs } from "@/components/casino/CategoryTabs";
import { GameCard, GameCardSkeleton } from "@/components/casino/GameCard";
import { HeroCarousel } from "@/components/casino/HeroCarousel";
import { JackpotCounter } from "@/components/casino/JackpotCounter";
import { LiveWinnersTicker } from "@/components/casino/LiveWinnersTicker";
import { ProviderFilter } from "@/components/casino/ProviderFilter";
import { SearchBar } from "@/components/casino/SearchBar";
import { EmptyState } from "@/components/common/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getGames } from "@/lib/api";
import { MOCK_GAMES } from "@/lib/mock-data";
import type { Game, GameCategory } from "@/lib/types";
import { useAppStore } from "@/store/useAppStore";

const VALID_CATEGORIES: GameCategory[] = [
  "all",
  "casino",
  "slots",
  "live-casino",
  "crash",
  "sports",
];

const PAGE_SIZE = 15;

function parseCategory(raw: string | null): GameCategory {
  if (raw && VALID_CATEGORIES.includes(raw as GameCategory)) {
    return raw as GameCategory;
  }
  return "all";
}

function LobbyContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const prefersReducedMotion = useReducedMotion();

  const category = parseCategory(searchParams.get("category"));
  const globalSearch = useAppStore((state) => state.globalSearch);
  const setGlobalSearch = useAppStore((state) => state.setGlobalSearch);
  const favorites = useAppStore((state) => state.favorites);
  const recentlyPlayed = useAppStore((state) => state.recentlyPlayed);

  const [provider, setProvider] = React.useState<string>("all");
  const [favoritesOnly, setFavoritesOnly] = React.useState<boolean>(false);
  const [page, setPage] = React.useState<number>(1);

  const [games, setGames] = React.useState<Game[]>([]);
  const [totalGames, setTotalGames] = React.useState<number>(0);
  const [totalPages, setTotalPages] = React.useState<number>(1);
  const [loading, setLoading] = React.useState<boolean>(true);
  const [loadingMore, setLoadingMore] = React.useState<boolean>(false);

  // Reset pagination whenever primary filters change
  React.useEffect(() => {
    setPage(1);
  }, [category, provider, globalSearch, favoritesOnly]);

  // Turn off favorites-only mode when user clicks a category link from Sidebar/MobileTabBar
  React.useEffect(() => {
    if (searchParams.get("category")) {
      setFavoritesOnly(false);
    }
  }, [searchParams]);

  // Fetch games from mock API
  React.useEffect(() => {
    let active = true;

    async function load() {
      if (favoritesOnly) {
        setLoading(true);
        const res = await getGames({
          category: "all",
          provider,
          search: globalSearch,
          page: 1,
          pageSize: 100,
        });
        if (!active) return;
        const favGames = res.items.filter((g) => favorites.includes(g.slug));
        setGames(favGames);
        setTotalGames(favGames.length);
        setTotalPages(1);
        setLoading(false);
        return;
      }

      if (page === 1) {
        setLoading(true);
      } else {
        setLoadingMore(true);
      }

      const res = await getGames({
        category,
        provider,
        search: globalSearch,
        page,
        pageSize: PAGE_SIZE,
      });

      if (!active) return;

      setGames((prev) => (page === 1 ? res.items : [...prev, ...res.items]));
      setTotalGames(res.total);
      setTotalPages(res.totalPages);
      setLoading(false);
      setLoadingMore(false);
    }

    void load();
    return () => {
      active = false;
    };
  }, [category, provider, globalSearch, page, favoritesOnly, favorites]);

  const recentGames = React.useMemo(() => {
    return recentlyPlayed
      .map((slug) => MOCK_GAMES.find((g) => g.slug === slug))
      .filter((game): game is Game => Boolean(game));
  }, [recentlyPlayed]);

  const handleSelectCategory = (nextCategory: GameCategory) => {
    setFavoritesOnly(false);
    if (nextCategory === "all") {
      router.push("/", { scroll: false });
    } else {
      router.push(`/?category=${nextCategory}`, { scroll: false });
    }
  };

  const handleToggleFavorites = () => {
    setFavoritesOnly((prev) => !prev);
  };

  const handleResetFilters = () => {
    setProvider("all");
    setFavoritesOnly(false);
    setGlobalSearch("");
    setPage(1);
    if (category !== "all") {
      router.push("/", { scroll: false });
    }
  };

  const activeFilterCount =
    (category !== "all" ? 1 : 0) +
    (provider !== "all" ? 1 : 0) +
    (globalSearch.trim().length > 0 ? 1 : 0) +
    (favoritesOnly ? 1 : 0);

  return (
    <div className="space-y-6">
      {/* 1. Hero Carousel + Jackpot & Crash Arena Highlight */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <HeroCarousel />
        </div>

        <div className="flex flex-col gap-4 lg:col-span-4">
          <JackpotCounter />

          <Link
            href="/crash"
            className="card-glow group flex flex-1 flex-col justify-between rounded-card border border-border bg-gradient-to-br from-danger/15 via-card to-card p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <Badge variant="danger" className="uppercase tracking-wider">
                  <Flame className="h-3 w-3" aria-hidden="true" />
                  Live Multiplier
                </Badge>
                <h2 className="font-display text-lg font-bold text-foreground transition-colors group-hover:text-primary">
                  Launch Live Crash Arena
                </h2>
              </div>
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-btn border border-border bg-elevated text-primary transition-transform group-hover:translate-x-0.5">
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              Synchronized Aviator rounds with live player bet feed, dual-bet
              controls, and instant BDT cashout presets.
            </p>
          </Link>
        </div>
      </section>

      {/* 2. Live Winners Ticker */}
      <LiveWinnersTicker />

      {/* 3. Recently Played Rail (only when player has history) */}
      {recentGames.length > 0 ? (
        <section aria-label="Recently played games" className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-primary" aria-hidden="true" />
              <h2 className="font-display text-base font-semibold text-foreground">
                Recently Played
              </h2>
            </div>
            <span className="font-numeric text-xs text-muted-foreground">
              {recentGames.length}{" "}
              {recentGames.length === 1 ? "title" : "titles"}
            </span>
          </div>

          <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-thin">
            {recentGames.map((game) => (
              <GameCard
                key={`recent-${game.slug}`}
                game={game}
                variant="compact"
                className="w-40 shrink-0 sm:w-44"
              />
            ))}
          </div>
        </section>
      ) : null}

      {/* 4. Filter Bar: CategoryTabs, ProviderFilter, Inline Search & Reset */}
      <section
        aria-label="Game discovery filters"
        className="space-y-3 rounded-card border border-border bg-card/80 p-3.5 sm:p-4"
      >
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="min-w-0 flex-1">
            <CategoryTabs
              activeCategory={category}
              favoritesOnly={favoritesOnly}
              favoritesCount={favorites.length}
              onSelectCategory={handleSelectCategory}
              onToggleFavorites={handleToggleFavorites}
            />
          </div>

          <SearchBar className="w-full md:w-64 lg:w-72" />
        </div>

        <div className="flex flex-col gap-3 border-t border-border/70 pt-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 flex-1">
            <ProviderFilter
              activeProvider={provider}
              onSelectProvider={setProvider}
            />
          </div>

          <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
            <span className="font-numeric text-xs text-muted-foreground">
              {loading ? "Loading..." : `${totalGames} games`}
            </span>
            {activeFilterCount > 0 ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleResetFilters}
                className="h-7 px-2.5 text-xs text-primary hover:text-primary"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset ({activeFilterCount})
              </Button>
            ) : null}
          </div>
        </div>
      </section>

      {/* 5. Slim Crash Arena Callout when browsing Crash category */}
      {category === "crash" && !favoritesOnly ? (
        <div className="flex flex-col items-start justify-between gap-3 rounded-card border border-primary/30 bg-primary/10 px-4 py-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5 text-sm text-foreground">
            <Flame className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <span>
              Prefer the shared multiplayer Crash Arena with live bet feed?
            </span>
          </div>
          <Link href="/crash" className="shrink-0">
            <Button variant="primary" size="sm">
              Open Crash Arena
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </Link>
        </div>
      ) : null}

      {/* 6. Responsive Game Grid */}
      <section aria-label="Game catalog">
        {loading ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 xl:grid-cols-5">
            {Array.from({ length: 10 }).map((_, idx) => (
              <GameCardSkeleton key={idx} />
            ))}
          </div>
        ) : games.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title="No matching games found"
            description={
              favoritesOnly
                ? "You haven't saved any favorite games matching these filters yet. Tap the heart icon on any game card to pin it here."
                : "Try adjusting your search query, provider chip, or category filter."
            }
            actionLabel="Clear all filters"
            onAction={handleResetFilters}
          />
        ) : (
          <>
            <motion.div
              key={`${category}-${provider}-${globalSearch.trim()}-${favoritesOnly}`}
              initial={prefersReducedMotion ? false : "hidden"}
              animate="visible"
              variants={{
                hidden: {},
                visible: {
                  transition: {
                    staggerChildren: prefersReducedMotion ? 0 : 0.025,
                  },
                },
              }}
              className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 xl:grid-cols-5"
            >
              {games.map((game) => (
                <motion.div
                  key={game.id}
                  variants={{
                    hidden: { opacity: 0, y: 6 },
                    visible: {
                      opacity: 1,
                      y: 0,
                      transition: {
                        duration: prefersReducedMotion ? 0 : 0.15,
                        ease: "easeOut",
                      },
                    },
                  }}
                >
                  <GameCard game={game} />
                </motion.div>
              ))}
            </motion.div>

            {page < totalPages ? (
              <div className="mt-6 flex justify-center">
                <Button
                  variant="secondary"
                  size="md"
                  disabled={loadingMore}
                  onClick={() => setPage((prev) => prev + 1)}
                >
                  {loadingMore
                    ? "Loading more games..."
                    : `Load More Games (${games.length} of ${totalGames})`}
                </Button>
              </div>
            ) : null}
          </>
        )}
      </section>
    </div>
  );
}

function LobbyFallback() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 xl:grid-cols-5">
        {Array.from({ length: 10 }).map((_, idx) => (
          <GameCardSkeleton key={idx} />
        ))}
      </div>
    </div>
  );
}

export default function LobbyPage() {
  return (
    <React.Suspense fallback={<LobbyFallback />}>
      <LobbyContent />
    </React.Suspense>
  );
}
