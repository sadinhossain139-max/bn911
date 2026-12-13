"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Clock,
  Flame,
  Megaphone,
  RefreshCw,
  RotateCcw,
  SearchX,
} from "lucide-react";

import { CategoryTabs } from "@/components/casino/CategoryTabs";
import { GameCard, GameCardSkeleton } from "@/components/casino/GameCard";
import { JackpotCounter } from "@/components/casino/JackpotCounter";
import { LiveWinnersTicker } from "@/components/casino/LiveWinnersTicker";
import { ProviderFilter } from "@/components/casino/ProviderFilter";
import { SearchBar } from "@/components/casino/SearchBar";
import { EmptyState } from "@/components/common/EmptyState";
import { HeroImageSlider } from "@/components/lobby/HeroImageSlider";
import { Button } from "@/components/ui/button";
import { getGames, getSiteNotices, IS_LIVE_API } from "@/lib/api";
import { MOCK_GAMES } from "@/lib/mock-data";
import type { Game, GameCategory, SiteNotice } from "@/lib/types";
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
  const setNoticeBoardOpen = useAppStore((state) => state.setNoticeBoardOpen);

  const [provider, setProvider] = React.useState<string>("all");
  const [favoritesOnly, setFavoritesOnly] = React.useState<boolean>(false);
  const [page, setPage] = React.useState<number>(1);
  const [reloadNonce, setReloadNonce] = React.useState<number>(0);

  const [games, setGames] = React.useState<Game[]>([]);
  const [totalGames, setTotalGames] = React.useState<number>(0);
  const [totalPages, setTotalPages] = React.useState<number>(1);
  const [loading, setLoading] = React.useState<boolean>(true);
  const [loadingMore, setLoadingMore] = React.useState<boolean>(false);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [notices, setNotices] = React.useState<SiteNotice[]>([]);

  React.useEffect(() => {
    let active = true;
    void getSiteNotices()
      .then((items) => {
        if (active) setNotices(items);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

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

  // Fetch games strictly from API (never flash mock data in live mode)
  React.useEffect(() => {
    let active = true;

    async function load() {
      setLoadError(null);
      try {
        if (favoritesOnly) {
          setLoading(true);
          const res = await getGames({
            category: "all",
            provider,
            search: globalSearch,
            page: 1,
            pageSize: 50,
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
      } catch (err) {
        if (!active) return;
        setLoadError(
          err instanceof Error
            ? err.message
            : "Server is waking up or temporarily unreachable. Tap Retry."
        );
      } finally {
        if (active) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [category, provider, globalSearch, page, favoritesOnly, favorites, reloadNonce]);

  const recentGames = React.useMemo(() => {
    const pool = IS_LIVE_API ? games : MOCK_GAMES;
    return recentlyPlayed
      .map((slug) => pool.find((g) => g.slug === slug))
      .filter((game): game is Game => Boolean(game));
  }, [recentlyPlayed, games]);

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
    <div className="space-y-4 sm:space-y-5">
      {/* 1. Touch-Swipeable Homepage Image Slider */}
      <HeroImageSlider />

      {/* 2. Bangladeshi-Style Quick Notice Marquee Strip */}
      {notices.length > 0 ? (
        <button
          type="button"
          onClick={() => setNoticeBoardOpen(true)}
          aria-label="Open Notice Board"
          className="flex w-full items-center gap-2.5 overflow-hidden rounded-card border border-border bg-card px-3 py-2 text-left shadow-sm transition-colors hover:border-primary/40"
        >
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-primary">
            <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
            <span>নোটিশ</span>
          </span>
          <div className="relative min-w-0 flex-1 overflow-hidden">
            <div className="animate-marquee gap-8 text-xs font-medium text-foreground">
              {notices.map((n) => (
                <span key={`a-${n.id}`} className="shrink-0">
                  {n.title}
                </span>
              ))}
              {notices.map((n) => (
                <span key={`b-${n.id}`} className="shrink-0">
                  {n.title}
                </span>
              ))}
            </div>
          </div>
        </button>
      ) : null}

      {/* 3. Filter Bar: CategoryTabs, ProviderFilter, Inline Search & Reset */}
      <section
        aria-label="Game discovery filters"
        className="space-y-3 rounded-card border border-border bg-card p-3 shadow-sm sm:p-4"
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

        <div className="flex flex-col gap-3 border-t border-border/80 pt-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 flex-1">
            <ProviderFilter
              activeProvider={provider}
              onSelectProvider={setProvider}
            />
          </div>

          <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
            <span className="font-numeric text-xs font-medium text-muted-foreground">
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

      {/* 4. Slim Crash Arena Callout when browsing Crash category */}
      {category === "crash" && !favoritesOnly ? (
        <div className="flex flex-col items-start justify-between gap-3 rounded-card border border-primary/25 bg-emerald-50/70 px-4 py-3 sm:flex-row sm:items-center">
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

      {/* 5. Responsive Game Grid (high above the fold!) */}
      <section aria-label="Game catalog">
        {loading ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 xl:grid-cols-5">
            {Array.from({ length: 10 }).map((_, idx) => (
              <GameCardSkeleton key={idx} />
            ))}
          </div>
        ) : loadError ? (
          <div className="flex flex-col items-center justify-center rounded-card border border-border bg-card px-6 py-12 text-center shadow-sm">
            <p className="font-display text-base font-bold text-foreground">
              Connecting to BN911 Game Server...
            </p>
            <p className="mt-1.5 max-w-md text-xs leading-relaxed text-muted-foreground">
              {loadError}
            </p>
            <Button
              variant="primary"
              size="md"
              onClick={() => setReloadNonce((n) => n + 1)}
              className="mt-4"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Retry
            </Button>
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

      {/* 6. Recently Played Rail (only when player has history) */}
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

      {/* 7. Jackpot Pool & Live Winners Strip */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <JackpotCounter />
        </div>
        <div className="flex items-center lg:col-span-7">
          <div className="w-full">
            <LiveWinnersTicker />
          </div>
        </div>
      </div>
    </div>
  );
}

function LobbyFallback() {
  return (
    <div className="space-y-4">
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
