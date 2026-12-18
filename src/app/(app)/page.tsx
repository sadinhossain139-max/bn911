"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CalendarCheck2,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Dices,
  Flame,
  FolderHeart,
  Gamepad2,
  Handshake,
  Headphones,
  Megaphone,
  MessageSquareText,
  RotateCcw,
  Rocket,
  Search,
  Send,
  Shield,
  Trophy,
  Tv,
  Wallet,
  X,
  Zap,
} from "lucide-react";

import { AssetImage } from "@/components/common/AssetImage";
import { GameCard, GameCardSkeleton } from "@/components/casino/GameCard";
import { HeroImageSlider } from "@/components/lobby/HeroImageSlider";
import { JackpotBanner } from "@/components/lobby/JackpotBanner";
import { IS_LIVE_API, getGames, getProviders, getSiteNotices } from "@/lib/api";
import { CUSTOM_ASSETS } from "@/lib/custom-assets";
import { MOCK_GAMES } from "@/lib/mock-data";
import type { Game, GameCategory, Provider, SiteNotice } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";

const ALLOWED_CATEGORIES: GameCategory[] = [
  "all",
  "casino",
  "slots",
  "live-casino",
  "crash",
  "sports",
];

function parseCategory(raw: string | null): GameCategory {
  if (!raw) return "all";
  return ALLOWED_CATEGORIES.includes(raw as GameCategory)
    ? (raw as GameCategory)
    : "all";
}

const PROVIDER_WALL: Array<{
  slug: string;
  name: string;
  sub?: string;
  colorClass: string;
}> = [
  { slug: "pg-soft", name: "PG", sub: "POCKET GAMES", colorClass: "text-white" },
  { slug: "jili", name: "JILI", colorClass: "text-[#FACC15]" },
  { slug: "spribe", name: "SPRIBE", colorClass: "text-white" },
  {
    slug: "pragmatic-play",
    name: "PRAGMATIC",
    sub: "PLAY",
    colorClass: "text-[#F59E0B]",
  },
  { slug: "fc", name: "FC", sub: "FA CHAI", colorClass: "text-[#F87171]" },
  { slug: "evolution", name: "EVOLUTION", colorClass: "text-[#38BDF8]" },
  { slug: "jdb", name: "JDB", colorClass: "text-[#FB923C]" },
  { slug: "hacksaw", name: "HACKSAW", colorClass: "text-[#A7F3D0]" },
  { slug: "rich88", name: "R88", sub: "RICH88", colorClass: "text-[#60A5FA]" },
  { slug: "microgaming", name: "MICROGAMING", colorClass: "text-[#34D399]" },
  { slug: "gemini", name: "GEMINI", colorClass: "text-[#FCD34D]" },
  {
    slug: "bn911-sports",
    name: "BN911",
    sub: "SPORTS",
    colorClass: "text-[#2EE6B8]",
  },
];

const FALLBACK_NOTICES = [
  "BN911 | 100% First Deposit Welcome Bonus up to ৳10,000 • Instant bKash & Nagad",
  "BN911 | Daily Sign-In Rewards, Turnover Rebates & VIP Cashback Live Now",
  "18+ Adults Only • Server-Verified BDT Seamless Wallet & Responsible Gaming — BN911",
];

const PAGE_SIZE = 6;

interface PaginatedSectionProps {
  title: string;
  games: Game[];
  loading: boolean;
  onSeeAll?: () => void;
  seeAllLabel?: string;
}

function LobbyPaginatedSection({
  title,
  games,
  loading,
  onSeeAll,
  seeAllLabel = "See All",
}: PaginatedSectionProps) {
  const [pageIdx, setPageIdx] = React.useState(0);
  const totalPages = Math.max(1, Math.ceil(games.length / PAGE_SIZE));

  React.useEffect(() => {
    setPageIdx((prev) => Math.min(prev, Math.max(0, totalPages - 1)));
  }, [totalPages]);

  if (!loading && games.length === 0) return null;

  const visibleGames = games.slice(
    pageIdx * PAGE_SIZE,
    pageIdx * PAGE_SIZE + PAGE_SIZE
  );

  return (
    <section className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-base font-black uppercase tracking-wide text-[#2EE6B8] sm:text-lg">
          {title}
        </h2>

        <div className="flex items-center gap-1.5">
          {onSeeAll ? (
            <button
              type="button"
              onClick={onSeeAll}
              className="rounded-lg border border-[#126861] bg-[#04302E] px-3 py-1 text-xs font-extrabold text-[#F5B82E] transition-colors hover:border-[#F5B82E]/70"
            >
              {seeAllLabel}
            </button>
          ) : null}

          <button
            type="button"
            disabled={pageIdx <= 0}
            onClick={() => setPageIdx((p) => Math.max(0, p - 1))}
            aria-label={`Previous ${title}`}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#126861] bg-[#04302E] text-white transition-colors hover:border-[#2EE6B8] disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            disabled={pageIdx >= totalPages - 1}
            onClick={() => setPageIdx((p) => Math.min(totalPages - 1, p + 1))}
            aria-label={`Next ${title}`}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#126861] bg-[#04302E] text-white transition-colors hover:border-[#2EE6B8] disabled:opacity-40"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
        {loading
          ? Array.from({ length: 6 }).map((_, idx) => (
              <GameCardSkeleton key={idx} />
            ))
          : visibleGames.map((game) => <GameCard key={game.id} game={game} />)}
      </div>
    </section>
  );
}

function LobbyContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const category = parseCategory(searchParams.get("category"));

  const isAuthenticated = useAppStore((state) => state.isAuthenticated);
  const favorites = useAppStore((state) => state.favorites);
  const globalSearch = useAppStore((state) => state.globalSearch);
  const setGlobalSearch = useAppStore((state) => state.setGlobalSearch);
  const setNoticeBoardOpen = useAppStore((state) => state.setNoticeBoardOpen);

  const [favoritesOnly, setFavoritesOnly] = React.useState(false);
  const [selectedProvider, setSelectedProvider] = React.useState<string>("");
  const [showAllHot, setShowAllHot] = React.useState(false);

  const [allGames, setAllGames] = React.useState<Game[]>(MOCK_GAMES);
  const [filteredGames, setFilteredGames] = React.useState<Game[]>([]);
  const [providers, setProviders] = React.useState<Provider[]>([]);
  const [notices, setNotices] = React.useState<SiteNotice[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [filtering, setFiltering] = React.useState(false);

  React.useEffect(() => {
    if (searchParams.get("category")) {
      setFavoritesOnly(false);
    }
  }, [searchParams]);

  React.useEffect(() => {
    let cancelled = false;
    Promise.all([
      getGames({ category: "all", page: 1, pageSize: 50 }),
      getProviders(),
      getSiteNotices(),
    ])
      .then(([gameRes, providerRes, noticeRes]) => {
        if (cancelled) return;
        if (gameRes.items.length > 0) {
          setAllGames(gameRes.items);
        }
        setProviders(providerRes);
        setNotices(noticeRes.filter((item) => item.isActive));
      })
      .catch(() => {
        // Keep seeded catalog fallback so categories never show 0 games
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const isFilteredView =
    category !== "all" ||
    favoritesOnly ||
    Boolean(selectedProvider) ||
    Boolean(globalSearch.trim()) ||
    showAllHot;

  const filterGamesLocally = React.useCallback(
    (source: Game[]) => {
      const q = globalSearch.trim().toLowerCase();
      return source.filter((game) => {
        if (category !== "all") {
          if (category === "live-casino") {
            if (game.category !== "live-casino" && game.category !== "casino") {
              return false;
            }
          } else if (game.category !== category) {
            return false;
          }
        }
        if (selectedProvider && game.providerSlug !== selectedProvider) {
          return false;
        }
        if (
          q &&
          !game.title.toLowerCase().includes(q) &&
          !game.provider.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      });
    },
    [category, selectedProvider, globalSearch]
  );

  React.useEffect(() => {
    if (!isFilteredView) {
      setFilteredGames([]);
      return;
    }

    if (
      showAllHot &&
      category === "all" &&
      !favoritesOnly &&
      !selectedProvider &&
      !globalSearch.trim()
    ) {
      setFilteredGames(allGames);
      setFiltering(false);
      return;
    }

    let cancelled = false;

    if (favoritesOnly) {
      const q = globalSearch.trim().toLowerCase();
      const matched = allGames.filter((game) => {
        if (!favorites.includes(game.slug)) return false;
        if (selectedProvider && game.providerSlug !== selectedProvider) {
          return false;
        }
        if (
          q &&
          !game.title.toLowerCase().includes(q) &&
          !game.provider.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      });
      setFilteredGames(matched);
      setFiltering(false);
      return;
    }

    // Immediate local filter so switching tabs feels instant with zero empty flash
    const localMatched = filterGamesLocally(allGames);
    setFilteredGames(localMatched);
    setFiltering(false);

    getGames({
      category,
      provider: selectedProvider || undefined,
      search: globalSearch.trim() || undefined,
      page: 1,
      pageSize: 50,
    })
      .then((res) => {
        if (!cancelled && res.items.length > 0) {
          setFilteredGames(res.items);
        }
      })
      .catch(() => {
        // Keep localMatched results
      });

    return () => {
      cancelled = true;
    };
  }, [
    isFilteredView,
    showAllHot,
    category,
    favoritesOnly,
    selectedProvider,
    globalSearch,
    allGames,
    favorites,
    filterGamesLocally,
  ]);

  const handleSelectCategory = (next: GameCategory) => {
    setFavoritesOnly(false);
    setSelectedProvider("");
    setShowAllHot(false);
    if (next === "all") {
      router.push("/", { scroll: false });
    } else {
      router.push(`/?category=${next}`, { scroll: false });
    }
  };

  const handleToggleFavorites = () => {
    setShowAllHot(false);
    setFavoritesOnly((prev) => !prev);
    if (category !== "all") {
      router.push("/", { scroll: false });
    }
  };

  const handleResetFilters = () => {
    setFavoritesOnly(false);
    setSelectedProvider("");
    setGlobalSearch("");
    setShowAllHot(false);
    if (category !== "all") {
      router.push("/", { scroll: false });
    }
  };

  const handleDepositClick = () => {
    if (IS_LIVE_API && !isAuthenticated) {
      router.push("/auth/login");
      return;
    }
    router.push("/deposit");
  };

  const handleWithdrawClick = () => {
    if (IS_LIVE_API && !isAuthenticated) {
      router.push("/auth/login");
      return;
    }
    router.push("/withdraw");
  };

  const hotGamesList = React.useMemo(() => {
    const popular = allGames.filter(
      (g) => g.isPopular || g.isFeatured || g.badge === "HOT"
    );
    return popular.length >= 6 ? popular : allGames;
  }, [allGames]);

  const jackpotGamesList = React.useMemo(() => {
    const picked = allGames.filter((g) => g.isFeatured || g.category === "slots");
    return (picked.length >= 3 ? picked : allGames).slice(0, 3);
  }, [allGames]);

  const slotsGamesList = React.useMemo(
    () => allGames.filter((g) => g.category === "slots"),
    [allGames]
  );

  const liveCasinoList = React.useMemo(
    () =>
      allGames.filter(
        (g) => g.category === "live-casino" || g.category === "casino"
      ),
    [allGames]
  );

  const crashGamesList = React.useMemo(
    () => allGames.filter((g) => g.category === "crash"),
    [allGames]
  );

  const noticeTexts = React.useMemo(() => {
    if (notices.length > 0) {
      return notices.map((n) => n.title);
    }
    return FALLBACK_NOTICES;
  }, [notices]);

  const providerCards = React.useMemo(() => {
    const merged = [...PROVIDER_WALL];
    for (const p of providers) {
      if (!merged.some((item) => item.slug === p.slug)) {
        merged.push({
          slug: p.slug,
          name: p.name.toUpperCase(),
          colorClass: "text-[#A7D8D1]",
        });
      }
    }
    return merged;
  }, [providers]);

  const filterTitle = React.useMemo(() => {
    if (showAllHot) return `ALL HOT GAMES (${filteredGames.length})`;
    if (favoritesOnly) return `FAVORITES (${filteredGames.length})`;
    if (selectedProvider) {
      const match = providerCards.find((p) => p.slug === selectedProvider);
      return `${match?.name ?? selectedProvider.toUpperCase()} (${filteredGames.length})`;
    }
    if (globalSearch.trim()) {
      return `SEARCH: "${globalSearch.trim()}" (${filteredGames.length})`;
    }
    switch (category) {
      case "slots":
        return `SLOTS (${filteredGames.length})`;
      case "live-casino":
        return `LIVE CASINO (${filteredGames.length})`;
      case "crash":
        return `CRASH (${filteredGames.length})`;
      case "sports":
        return `SPORTS (${filteredGames.length})`;
      case "casino":
        return `CASINO (${filteredGames.length})`;
      default:
        return `GAMES (${filteredGames.length})`;
    }
  }, [
    showAllHot,
    favoritesOnly,
    selectedProvider,
    providerCards,
    globalSearch,
    category,
    filteredGames.length,
  ]);

  const categoryTabs: Array<{
    key: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    active: boolean;
    badge?: number;
    onClick: () => void;
  }> = [
    {
      key: "hot",
      label: "HOT GAMES",
      icon: Flame,
      active:
        category === "all" && !favoritesOnly && !selectedProvider && !showAllHot,
      onClick: () => handleSelectCategory("all"),
    },
    {
      key: "favorites",
      label: "FAVORITES",
      icon: FolderHeart,
      active: favoritesOnly,
      badge: favorites.length > 0 ? favorites.length : undefined,
      onClick: handleToggleFavorites,
    },
    {
      key: "slots",
      label: "SLOTS",
      icon: Dices,
      active: category === "slots" && !favoritesOnly,
      onClick: () => handleSelectCategory("slots"),
    },
    {
      key: "live-casino",
      label: "LIVE CASINO",
      icon: Tv,
      active: category === "live-casino" && !favoritesOnly,
      onClick: () => handleSelectCategory("live-casino"),
    },
    {
      key: "crash",
      label: "CRASH",
      icon: Rocket,
      active: category === "crash" && !favoritesOnly,
      onClick: () => handleSelectCategory("crash"),
    },
    {
      key: "sports",
      label: "SPORTS",
      icon: Trophy,
      active: category === "sports" && !favoritesOnly,
      onClick: () => handleSelectCategory("sports"),
    },
  ];

  return (
    <div className="bn-lobby-backdrop mx-auto max-w-6xl space-y-3.5">
      {/* 1. Scrolling Notice Marquee Pill */}
      <button
        type="button"
        onClick={() => setNoticeBoardOpen(true)}
        aria-label="Open BN911 Notice Board"
        className="flex w-full items-center gap-2.5 rounded-full border border-[#10615B] bg-[#042E2D] px-3.5 py-2 text-left transition-colors hover:border-[#F5B82E]/60"
      >
        <Megaphone
          className="h-4 w-4 shrink-0 text-[#F59E0B]"
          aria-hidden="true"
        />
        <div className="relative min-w-0 flex-1 overflow-hidden">
          <div className="animate-marquee flex items-center gap-10 whitespace-nowrap text-xs font-semibold tracking-wide text-[#F5C451] sm:text-[13px]">
            {[...noticeTexts, ...noticeTexts].map((text, idx) => (
              <span key={idx} className="inline-flex items-center gap-2">
                <span>{text}</span>
              </span>
            ))}
          </div>
        </div>
      </button>

      {/* 2. Full-Bleed Promo Banner Slider */}
      <HeroImageSlider />

      {/* 3. Dual Quick-Action Row: Deposit & Withdraw */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={handleDepositClick}
          className="flex h-12 items-center justify-center gap-2.5 rounded-xl border border-[#126861] bg-gradient-to-b from-[#0A4B47] to-[#04302E] px-3 shadow-md transition-all hover:border-[#F5B82E]/70 active:scale-[0.98]"
        >
          <Wallet
            className="h-5 w-5 shrink-0 text-[#F59E0B]"
            aria-hidden="true"
          />
          <span className="text-[15px] font-extrabold tracking-wide text-[#F5B82E]">
            Deposit
          </span>
        </button>

        <button
          type="button"
          onClick={handleWithdrawClick}
          className="flex h-12 items-center justify-center gap-2.5 rounded-xl border border-[#126861] bg-gradient-to-b from-[#0A4B47] to-[#04302E] px-3 shadow-md transition-all hover:border-[#F5B82E]/70 active:scale-[0.98]"
        >
          <CreditCard
            className="h-5 w-5 shrink-0 text-[#F59E0B]"
            aria-hidden="true"
          />
          <span className="text-[15px] font-extrabold tracking-wide text-[#F5B82E]">
            Withdraw
          </span>
        </button>
      </div>

      {/* 3b. Daily Sign-In Quick Strip */}
      <Link
        href="/rewards?tab=checkin"
        className="group flex items-center justify-between gap-2.5 rounded-xl border border-[#F5B82E]/35 bg-gradient-to-r from-[#0A4B47]/95 via-[#073E3B] to-[#042D2B] px-3 py-2.5 shadow-sm transition-all hover:border-[#F5B82E]/75"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#F5B82E]/45 bg-[#042624] text-[#F5B82E] shadow-inner">
            <CalendarCheck2 className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-xs font-extrabold text-[#FFD15C]">
              ৭ দিনের ডেইলি সাইন-ইন বোনাস
            </p>
            <p className="truncate text-[11px] font-medium text-[#A7D8D1]">
              আজকে অন্তত ৳১০০ ডিপোজিট করে প্রতিদিন বোনাস আনলক করুন
            </p>
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-gradient-to-r from-[#F5B82E] to-[#FFD15C] px-2.5 py-1 text-[11px] font-black text-[#042E2C] transition-transform group-hover:scale-105">
          ক্লেইম
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </Link>

      {/* 4. Horizontal Category Filter Strip + Compact Search */}
      <div className="space-y-2.5">
        <div
          className="scrollbar-thin flex items-center gap-2 overflow-x-auto pb-1"
          role="tablist"
          aria-label="Game categories"
        >
          {categoryTabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={tab.active}
                onClick={tab.onClick}
                className={cn(
                  "inline-flex shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-extrabold tracking-wide transition-all",
                  tab.active
                    ? "border-[#2EE6B8] bg-[#0B5A55] text-white shadow-[0_0_16px_-6px_rgba(46,230,184,0.65)]"
                    : "border-[#126861] bg-[#04302E] text-white/90 hover:border-[#2EE6B8]/60 hover:text-white"
                )}
              >
                <Icon
                  className="h-4 w-4 shrink-0 text-[#2EE6B8]"
                  aria-hidden="true"
                />
                <span>{tab.label}</span>
                {tab.badge ? (
                  <span className="rounded-full bg-[#F5B82E] px-1.5 py-0.5 text-[10px] font-black leading-none text-[#042624]">
                    {tab.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {/* Compact Search Input */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#66D9CE]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              placeholder="গেম বা প্রোভাইডার খুঁজুন..."
              aria-label="গেম বা প্রোভাইডার খুঁজুন"
              className="h-9 w-full rounded-xl border border-[#126861] bg-[#042E2D] pl-9 pr-9 text-xs font-medium text-white placeholder:text-[#A7D8D1]/70 focus:border-[#2EE6B8] focus:outline-none"
            />
            {globalSearch ? (
              <button
                type="button"
                onClick={() => setGlobalSearch("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#A7D8D1] hover:bg-[#0A4B47] hover:text-white"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          {selectedProvider ? (
            <button
              type="button"
              onClick={() => setSelectedProvider("")}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-[#F5B82E]/60 bg-[#F5B82E]/15 px-3 text-xs font-bold text-[#FFD15C]"
            >
              <span>{selectedProvider.toUpperCase()}</span>
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>

      {/* 5. Main Game Discovery Sections / Filtered Grid */}
      {isFilteredView ? (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-black uppercase tracking-wide text-[#2EE6B8] sm:text-lg">
              {filterTitle}
            </h2>
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1 rounded-lg border border-[#126861] bg-[#04302E] px-3 py-1 text-xs font-extrabold text-[#F5B82E] hover:border-[#F5B82E]/70"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>

          {category === "crash" && !favoritesOnly ? (
            <Link
              href="/crash"
              className="flex items-center justify-between gap-3 rounded-xl border border-[#F5B82E]/50 bg-gradient-to-r from-[#0A4B47] via-[#0E5E59] to-[#083B38] px-4 py-3 transition-colors hover:border-[#FFD15C]"
            >
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#F5B82E] text-[#042624]">
                  <Rocket className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-black text-white sm:text-sm">
                    BN911 লাইভ ক্র্যাশ এরিনা
                  </p>
                  <p className="text-[11px] text-[#A7D8D1]">
                    রিয়েল-টাইম মাল্টিপ্লায়ার গ্রাফ দেখুন এবং সরাসরি খেলুন
                  </p>
                </div>
              </div>
              <span className="shrink-0 rounded-full bg-[#F5B82E] px-3 py-1 text-[11px] font-black text-[#042624]">
                Open Arena
              </span>
            </Link>
          ) : null}

          {filtering ? (
            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
              {Array.from({ length: 9 }).map((_, idx) => (
                <GameCardSkeleton key={idx} />
              ))}
            </div>
          ) : filteredGames.length === 0 ? (
            <div className="rounded-2xl border border-[#126861] bg-[#04302E]/85 px-4 py-10 text-center">
              <Gamepad2
                className="mx-auto mb-2.5 h-8 w-8 text-[#F5B82E]"
                aria-hidden="true"
              />
              <p className="text-sm font-bold text-white">No games found</p>
              <p className="mt-1.5 text-xs text-[#A7D8D1] sm:text-sm">
                Try another category or clear your search filter.
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#F5B82E] px-5 py-2 text-xs font-black text-[#042624]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Show All Games</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
              {filteredGames.map((game) => (
                <GameCard key={game.id} game={game} />
              ))}
            </div>
          )}
        </section>
      ) : (
        <div className="space-y-5">
          {/* HOT GAMES */}
          <LobbyPaginatedSection
            title="HOT GAMES"
            games={hotGamesList}
            loading={loading}
            onSeeAll={() => setShowAllHot(true)}
          />

          {/* Progressive Flip-Digit Jackpot Showcase + Featured 3 Games */}
          <JackpotBanner games={jackpotGamesList} />

          {/* SLOTS */}
          <LobbyPaginatedSection
            title="SLOTS"
            games={slotsGamesList}
            loading={loading}
            onSeeAll={() => handleSelectCategory("slots")}
          />

          {/* LIVE CASINO */}
          <LobbyPaginatedSection
            title="LIVE CASINO"
            games={liveCasinoList}
            loading={loading}
            onSeeAll={() => handleSelectCategory("live-casino")}
          />

          {/* CRASH */}
          <LobbyPaginatedSection
            title="CRASH"
            games={crashGamesList}
            loading={loading}
            onSeeAll={() => handleSelectCategory("crash")}
          />
        </div>
      )}

      {/* 6. PARTNER & Live Chat Wide Pill Buttons */}
      <section className="grid grid-cols-2 gap-3 pt-1">
        <Link
          href="/referral"
          className="flex items-center justify-center gap-2 rounded-2xl border border-[#167A72] bg-gradient-to-b from-[#0E5D57] to-[#063A37] px-3 py-3.5 text-[#F5B82E] shadow-md transition-all hover:border-[#F5B82E]/70 active:scale-[0.98]"
        >
          <Handshake className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span className="font-display text-lg font-black tracking-wide">
            PARTNER
          </span>
        </Link>

        <Link
          href="/support"
          className="flex items-center justify-center gap-2 rounded-2xl border border-[#167A72] bg-gradient-to-b from-[#0E5D57] to-[#063A37] px-3 py-3.5 text-[#F5B82E] shadow-md transition-all hover:border-[#F5B82E]/70 active:scale-[0.98]"
        >
          <MessageSquareText className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span className="font-display text-lg font-black tracking-wide">
            Live Chat
          </span>
        </Link>
      </section>

      {/* 7. Game Center Category Chips */}
      <section className="space-y-2.5">
        <h3 className="font-display text-base font-black text-[#F5B82E]">
          Game Center
        </h3>
        <div className="flex flex-wrap gap-2">
          {[
            { label: "Slots", cat: "slots" as GameCategory },
            { label: "Live Casino", cat: "live-casino" as GameCategory },
            { label: "Crash", cat: "crash" as GameCategory },
            { label: "Sports", cat: "sports" as GameCategory },
            { label: "Casino", cat: "casino" as GameCategory },
          ].map((chip) => (
            <button
              key={chip.cat}
              type="button"
              onClick={() => handleSelectCategory(chip.cat)}
              className="rounded-lg border border-[#167A72] bg-[#04302E]/60 px-3.5 py-2 text-xs font-bold text-[#5EEAD4] transition-colors hover:border-[#F5B82E] hover:text-white"
            >
              {chip.label}
            </button>
          ))}
          <Link
            href="/vip"
            className="rounded-lg border border-[#F5B82E]/45 bg-[#04302E]/60 px-3.5 py-2 text-xs font-bold text-[#FFD15C] transition-colors hover:border-[#F5B82E]"
          >
            VIP Club
          </Link>
        </div>
      </section>

      {/* 8. BN911 Crest + 18+ Compliance Row (100% BN911 Original) */}
      <section className="flex items-start gap-3.5 pt-2">
        <div className="bn-logo-glow flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-[#F5B82E]/70 shadow-lg">
          <AssetImage
            src={CUSTOM_ASSETS.SITE_LOGO}
            alt="BN911 Official Seal"
            width={64}
            height={64}
            eager
            className="h-full w-full object-cover"
            fallback={
              <span className="relative flex h-full w-full items-center justify-center text-[#F5B82E]">
                <Shield className="h-7 w-7" aria-hidden="true" />
                <Zap
                  className="absolute h-3 w-3 fill-[#FFD15C] text-[#FFD15C]"
                  aria-hidden="true"
                />
              </span>
            }
          />
        </div>

        <div className="min-w-0 flex-1 space-y-2.5">
          <p className="text-xs leading-relaxed text-[#E2F5F2]/90 sm:text-sm">
            BN911 is strictly for adults aged 18 and above. All BDT (৳) wallet
            transactions are server-verified under strict Responsible Gaming and
            Fair Play standards.
          </p>
          <div className="flex items-center gap-2.5">
            <Link
              href="/support"
              aria-label="BN911 Support"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[#10B981] text-white shadow transition-transform hover:scale-105"
            >
              <Headphones className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/referral"
              aria-label="BN911 Partner"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0EA5E9] text-white shadow transition-transform hover:scale-105"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/responsible-gaming"
              aria-label="18+ Responsible Gaming"
              className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#EF4444] bg-white text-[10px] font-black text-[#EF4444] shadow"
            >
              18+
            </Link>
          </div>
        </div>
      </section>

      {/* 9. Frameless Provider Logo Wall */}
      <section className="border-t border-[#126861]/70 pb-3 pt-4">
        <div className="grid grid-cols-4 items-center gap-x-2 gap-y-3 sm:grid-cols-6">
          {providerCards.map((p) => {
            const active = selectedProvider === p.slug;
            return (
              <button
                key={p.slug}
                type="button"
                onClick={() => {
                  setFavoritesOnly(false);
                  setShowAllHot(false);
                  setSelectedProvider((prev) => (prev === p.slug ? "" : p.slug));
                  if (typeof window !== "undefined") {
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }
                }}
                className={cn(
                  "flex flex-col items-center justify-center py-1 text-center transition-all hover:opacity-100",
                  active
                    ? "scale-105 underline decoration-[#F5B82E] decoration-2 underline-offset-4 opacity-100"
                    : "opacity-85 hover:scale-105"
                )}
              >
                <span
                  className={cn(
                    "font-display text-sm font-black italic tracking-wider sm:text-base",
                    p.colorClass
                  )}
                >
                  {p.name}
                </span>
                {p.sub ? (
                  <span className="-mt-0.5 text-[7.5px] font-bold uppercase tracking-widest text-white/75">
                    {p.sub}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function LobbyFallback() {
  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <div className="h-9 w-full animate-pulse rounded-full bg-[#042E2D]" />
      <div className="aspect-[16/9] w-full animate-pulse rounded-2xl bg-[#04302E] sm:aspect-[21/9]" />
      <div className="grid grid-cols-2 gap-2.5">
        <div className="h-12 animate-pulse rounded-xl bg-[#04302E]" />
        <div className="h-12 animate-pulse rounded-xl bg-[#04302E]" />
      </div>
      <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
        {Array.from({ length: 6 }).map((_, idx) => (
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
