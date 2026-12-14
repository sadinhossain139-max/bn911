"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Crown,
  Flame,
  Gamepad2,
  Heart,
  History,
  Info,
  Loader2,
  Lock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";

import { CrashLiveBetFeed } from "@/components/casino/CrashLiveBetFeed";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { toast } from "@/components/ui/toast";
import {
  getGameBySlug,
  launchGameSession,
  placeMockBet,
} from "@/lib/api";
import { COMPLIANCE_COPY } from "@/lib/mock-data";
import type {
  CrashBet,
  CrashRound,
  Game,
  GameSession,
  PlayableGameCategory,
  Volatility,
} from "@/lib/types";
import { cn, formatBDT } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";

const CATEGORY_LABELS: Record<PlayableGameCategory, string> = {
  casino: "Casino",
  slots: "Slots",
  "live-casino": "Live Casino",
  crash: "Crash / Aviator",
  sports: "Sports",
};

const VOLATILITY_COLOR: Record<Volatility, string> = {
  Low: "text-success",
  Medium: "text-primary",
  High: "text-gold",
};

interface MockBetMessage {
  type: "BN911_MOCK_BET";
  gameSlug: string;
  amountBDT: number;
}

function getMultiplierPillClass(multiplier: number): string {
  if (multiplier >= 10) {
    return "border-gold/45 bg-gold/15 text-gold";
  }
  if (multiplier >= 2) {
    return "border-primary/40 bg-primary/15 text-primary";
  }
  return "border-border bg-secondary text-muted-foreground";
}

export interface GameStageProps {
  slug: string;
  gameOverride?: Game | null;
  externalLoading?: boolean;
  isCrashArena?: boolean;
  crashHistory?: CrashRound[];
  crashLiveBets?: CrashBet[];
  loadingCrashFeed?: boolean;
  refreshingCrashFeed?: boolean;
  onRefreshCrashFeed?: () => void;
}

export function GameStage({
  slug,
  gameOverride,
  externalLoading = false,
  isCrashArena = false,
  crashHistory = [],
  crashLiveBets = [],
  loadingCrashFeed = false,
  refreshingCrashFeed = false,
  onRefreshCrashFeed,
}: GameStageProps) {
  const hasOverride = gameOverride !== undefined;

  const isFavorite = useAppStore((state) => state.favorites.includes(slug));
  const toggleFavorite = useAppStore((state) => state.toggleFavorite);
  const addRecentlyPlayed = useAppStore((state) => state.addRecentlyPlayed);
  const setBalance = useAppStore((state) => state.setBalance);
  const balanceBDT = useAppStore((state) => state.balance.availableBDT);
  const selfExcludedUntil = useAppStore(
    (state) => state.rgSettings.selfExcludedUntil
  );

  const [fetchedGame, setFetchedGame] = React.useState<Game | null>(null);
  const [fetchingGame, setFetchingGame] = React.useState(!hasOverride);

  const [session, setSession] = React.useState<GameSession | null>(null);
  const [sessionLoading, setSessionLoading] = React.useState(true);
  const [iframeLoaded, setIframeLoaded] = React.useState(false);
  const [sessionError, setSessionError] = React.useState<string | null>(null);

  const [pillExpanded, setPillExpanded] = React.useState(true);
  const [infoOpen, setInfoOpen] = React.useState(false);

  const iframeRef = React.useRef<HTMLIFrameElement>(null);

  const resolvedGame = hasOverride ? gameOverride ?? null : fetchedGame;
  const loadingGame = hasOverride ? externalLoading : fetchingGame;

  const isSelfExcluded = React.useMemo(() => {
    if (!selfExcludedUntil) return false;
    const ts = Date.parse(selfExcludedUntil);
    return Number.isFinite(ts) && ts > Date.now();
  }, [selfExcludedUntil]);

  const postSyncToIframe = React.useCallback(
    (payload: {
      balanceBDT: number;
      status?: "idle" | "settled" | "error";
      message?: string;
      reference?: string;
    }) => {
      const target = iframeRef.current?.contentWindow;
      if (!target) return;
      target.postMessage(
        {
          type: "BN911_SESSION_SYNC",
          sessionId: session?.sessionId,
          ...payload,
        },
        window.location.origin
      );
    },
    [session?.sessionId]
  );

  const startSession = React.useCallback(async () => {
    setSessionLoading(true);
    setIframeLoaded(false);
    setSessionError(null);

    try {
      const nextSession = await launchGameSession(slug);
      setSession(nextSession);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to launch game session.";
      setSessionError(message);
    } finally {
      setSessionLoading(false);
    }
  }, [slug]);

  React.useEffect(() => {
    if (hasOverride) return;

    let active = true;
    setFetchingGame(true);

    void getGameBySlug(slug).then((found) => {
      if (!active) return;
      setFetchedGame(found);
      setFetchingGame(false);
    });

    return () => {
      active = false;
    };
  }, [slug, hasOverride]);

  React.useEffect(() => {
    if (loadingGame || !resolvedGame) return;
    if (isSelfExcluded) {
      setSession(null);
      setSessionLoading(false);
      return;
    }

    addRecentlyPlayed(resolvedGame.slug);
    void startSession();
  }, [loadingGame, resolvedGame, isSelfExcluded, addRecentlyPlayed, startSession]);

  React.useEffect(() => {
    const handleMessage = async (event: MessageEvent<unknown>) => {
      if (event.origin !== window.location.origin) return;
      if (!event.data || typeof event.data !== "object") return;

      const data = event.data as Partial<MockBetMessage>;
      if (data.type !== "BN911_MOCK_BET") return;

      const amountBDT = Number(data.amountBDT);
      const targetSlug =
        typeof data.gameSlug === "string"
          ? data.gameSlug
          : resolvedGame?.slug ?? slug;

      try {
        const res = await placeMockBet({ gameSlug: targetSlug, amountBDT });
        setBalance(res.balance);
        postSyncToIframe({
          balanceBDT: res.balance.availableBDT,
          status: "settled",
          reference: res.transaction.reference,
          message: `Mock wager of ${formatBDT(amountBDT)} settled (${res.transaction.reference}).`,
        });
        toast({
          title: "বেট সিঙ্ক হয়েছে",
          description: `${formatBDT(amountBDT)} কেটে নেওয়া হয়েছে • ব্যালেন্স: ${formatBDT(res.balance.availableBDT)}`,
          variant: "success",
          durationMs: 2800,
        });
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : "Could not place mock wager.";
        postSyncToIframe({
          balanceBDT: useAppStore.getState().balance.availableBDT,
          status: "error",
          message: errorMessage,
        });
        toast({
          title: "ওয়েজার প্রত্যাখ্যাত হয়েছে",
          description: errorMessage,
          variant: "danger",
        });
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [resolvedGame?.slug, slug, setBalance, postSyncToIframe]);

  const handleToggleFavorite = () => {
    const nextState = !isFavorite;
    toggleFavorite(slug);
    toast({
      title: nextState ? "পছন্দের তালিকায় যোগ হয়েছে" : "পছন্দের তালিকা থেকে সরানো হয়েছে",
      description: resolvedGame?.title,
      variant: nextState ? "info" : "default",
      durationMs: 2200,
    });
  };

  const iframeSrc = React.useMemo(() => {
    if (!session?.launchUrl) return null;
    if (!session.launchUrl.startsWith("/mock-frame/")) {
      return session.launchUrl;
    }
    const sep = session.launchUrl.includes("?") ? "&" : "?";
    const extra: string[] = [];
    if (!session.launchUrl.includes("sessionId=")) {
      extra.push(`sessionId=${encodeURIComponent(session.sessionId)}`);
    }
    if (!session.launchUrl.includes("balance=")) {
      extra.push(
        `balance=${encodeURIComponent(String(session.serverBalanceBDT))}`
      );
    }
    return extra.length > 0
      ? `${session.launchUrl}${sep}${extra.join("&")}`
      : session.launchUrl;
  }, [session]);

  const showLoadingOverlay =
    !loadingGame &&
    Boolean(resolvedGame) &&
    !isSelfExcluded &&
    !sessionError &&
    (sessionLoading || !iframeLoaded);

  return (
    <div className="fixed inset-0 z-50 flex h-[100dvh] w-screen flex-col overflow-hidden bg-black text-white">
      {/* Compact Floating Control Pill (Top-Left) */}
      <div className="fixed left-2 top-2 z-[60] max-w-[calc(100vw-1rem)]">
        {pillExpanded ? (
          <div className="flex items-center gap-1 rounded-full border border-white/15 bg-slate-950/75 px-1.5 py-1 text-white shadow-lg shadow-black/50 backdrop-blur-md">
            <Link
              href="/"
              className="inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-xs font-semibold text-white transition-colors hover:bg-white/10"
              aria-label="হোমে ফিরে যান"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>হোম</span>
            </Link>

            <span className="h-4 w-px bg-white/15" aria-hidden="true" />

            <span
              className="font-numeric inline-flex items-center px-2 text-xs font-bold text-emerald-400"
              title="আপনার BDT ব্যালেন্স"
            >
              {formatBDT(balanceBDT)}
            </span>

            {resolvedGame ? (
              <>
                <button
                  type="button"
                  disabled={sessionLoading || isSelfExcluded}
                  onClick={() => void startSession()}
                  aria-label="গেম সেশন রিলোড করুন"
                  title="সেশন রিলোড"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full text-slate-200 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-45"
                >
                  <RefreshCw
                    className={cn("h-3.5 w-3.5", sessionLoading && "animate-spin")}
                    aria-hidden="true"
                  />
                </button>

                <button
                  type="button"
                  onClick={() => setInfoOpen(true)}
                  aria-label="গেমের নিয়ম ও তথ্য দেখুন"
                  title="গেম তথ্য"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full text-slate-200 transition-colors hover:bg-white/10 hover:text-white"
                >
                  <Info className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </>
            ) : null}

            <button
              type="button"
              onClick={() => setPillExpanded(false)}
              aria-label="কন্ট্রোল বার ছোট করুন"
              title="ছোট করুন"
              className="inline-flex h-7 w-7 items-center justify-center rounded-full text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-0.5 rounded-full border border-white/15 bg-slate-950/70 p-1 text-white shadow-lg shadow-black/50 backdrop-blur-md">
            <Link
              href="/"
              aria-label="হোমে ফিরে যান"
              title="হোমে ফিরে যান"
              className="inline-flex h-7 w-7 items-center justify-center rounded-full text-white transition-colors hover:bg-white/15"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={() => setPillExpanded(true)}
              aria-label="কন্ট্রোল বার খুলুন"
              title="কন্ট্রোল বার খুলুন"
              className="inline-flex h-7 w-6 items-center justify-center rounded-full text-slate-300 transition-colors hover:bg-white/15 hover:text-white"
            >
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {/* Main Full-Screen Stage Content */}
      <div className="relative h-full w-full flex-1 overflow-hidden bg-black">
        {loadingGame ? (
          <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-center">
            <div className="relative flex h-14 w-14 items-center justify-center rounded-full border border-emerald-500/40 bg-emerald-500/10 text-emerald-400">
              <Loader2 className="h-7 w-7 animate-spin" aria-hidden="true" />
              <Lock className="absolute h-3 w-3 text-emerald-400" aria-hidden="true" />
            </div>
            <p className="font-display text-base font-semibold text-white">
              গেম লোড হচ্ছে...
            </p>
            <p className="text-xs text-slate-400">
              সিমলেস BDT ওয়ালেট সংযোগ প্রস্তুত হচ্ছে ({formatBDT(balanceBDT)})
            </p>
          </div>
        ) : !resolvedGame ? (
          <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-white/15 bg-white/5 text-slate-300">
              <Gamepad2 className="h-7 w-7" aria-hidden="true" />
            </div>
            <h1 className="font-display text-xl font-bold text-white">
              গেম পাওয়া যায়নি
            </h1>
            <p className="mt-2 max-w-md text-sm text-slate-400">
              &ldquo;{slug}&rdquo; গেমটি বর্তমানে ক্যাটালগে পাওয়া যায়নি।
            </p>
            <Link href="/" className="mt-5">
              <Button variant="primary" size="md">
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                লবিতে ফিরে যান
              </Button>
            </Link>
          </div>
        ) : isSelfExcluded ? (
          <div className="flex h-full w-full flex-col items-center justify-center bg-slate-950 p-6 text-center">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-teal-500/30 bg-teal-500/10 text-teal-400">
              <ShieldAlert className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="font-display text-xl font-semibold text-white">
              সেল্ফ-এক্সক্লুশন চালু রয়েছে
            </h2>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-300">
              আপনার দায়িত্বশীল গেমিং বিরতি চালু থাকায় গেম লঞ্চ সাময়িকভাবে
              বন্ধ রয়েছে।
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <Link href="/responsible-gaming">
                <Button variant="secondary" size="md">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  দায়িত্বশীল গেমিং
                </Button>
              </Link>
              <Link href="/">
                <Button variant="primary" size="md">
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  হোমে ফিরে যান
                </Button>
              </Link>
            </div>
          </div>
        ) : sessionError ? (
          <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center">
            <p className="font-display text-base font-semibold text-white">
              গেম সেশন চালু করা যায়নি
            </p>
            <p className="mt-1.5 max-w-md text-sm text-slate-400">
              {sessionError}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <Button
                variant="primary"
                size="md"
                onClick={() => void startSession()}
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                আবার চেষ্টা করুন
              </Button>
              <Link href="/">
                <Button variant="secondary" size="md">
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  হোমে ফিরে যান
                </Button>
              </Link>
            </div>
          </div>
        ) : (
          <>
            {iframeSrc ? (
              <iframe
                ref={iframeRef}
                src={iframeSrc}
                title={`${resolvedGame.title} — BN911 Fullscreen Game`}
                allow="fullscreen"
                sandbox="allow-scripts allow-same-origin"
                onLoad={() => {
                  setIframeLoaded(true);
                  postSyncToIframe({
                    balanceBDT: useAppStore.getState().balance.availableBDT,
                    status: "idle",
                  });
                }}
                className="h-full w-full border-0"
              />
            ) : null}

            {showLoadingOverlay ? (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-slate-950/95 p-6 text-center backdrop-blur-sm">
                <div className="relative flex h-14 w-14 items-center justify-center rounded-full border border-emerald-500/40 bg-emerald-500/10 text-emerald-400">
                  <Loader2 className="h-7 w-7 animate-spin" aria-hidden="true" />
                  <Lock
                    className="absolute h-3 w-3 text-emerald-400"
                    aria-hidden="true"
                  />
                </div>
                <div className="space-y-1">
                  <p className="font-display text-base font-semibold text-white">
                    নিরাপদ সেশন চালু হচ্ছে...
                  </p>
                  <p className="text-xs text-slate-400">
                    BN911 সিমলেস ওয়ালেট ({formatBDT(balanceBDT)})
                  </p>
                </div>
              </div>
            ) : null}
          </>
        )}
      </div>

      {/* Game Info / Rules Modal (accessible via `i` pill button without leaving fullscreen) */}
      {resolvedGame ? (
        <Modal
          open={infoOpen}
          onClose={() => setInfoOpen(false)}
          title={resolvedGame.title}
          description={`${resolvedGame.provider} • ${CATEGORY_LABELS[resolvedGame.category]}`}
          className="max-w-2xl"
        >
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="muted">{resolvedGame.provider}</Badge>
                {resolvedGame.badge === "NEW" ? (
                  <Badge variant="cyan">NEW</Badge>
                ) : resolvedGame.badge === "HOT" ? (
                  <Badge variant="danger">
                    <Flame className="h-3 w-3" aria-hidden="true" />
                    HOT
                  </Badge>
                ) : resolvedGame.badge === "EXCLUSIVE" ? (
                  <Badge variant="gold">
                    <Crown className="h-3 w-3" aria-hidden="true" />
                    EXCLUSIVE
                  </Badge>
                ) : null}
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleToggleFavorite}
                  aria-pressed={isFavorite}
                >
                  <Heart
                    className={cn(
                      "h-4 w-4",
                      isFavorite && "fill-danger text-danger"
                    )}
                    aria-hidden="true"
                  />
                  <span>{isFavorite ? "ফেভারিট" : "পছন্দ করুন"}</span>
                </Button>

                <Link
                  href="/responsible-gaming"
                  className="inline-flex items-center gap-1 rounded-btn border border-border px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  সীমা নির্ধারণ
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-btn border border-border bg-secondary/50 p-3">
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                  Provider
                </p>
                <p className="mt-1 font-display text-sm font-semibold text-foreground">
                  {resolvedGame.provider}
                </p>
              </div>
              <div className="rounded-btn border border-border bg-secondary/50 p-3">
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                  Theoretical RTP
                </p>
                <p className="font-numeric mt-1 text-sm font-bold text-primary">
                  {resolvedGame.rtp.toFixed(2)}%
                </p>
              </div>
              <div className="rounded-btn border border-border bg-secondary/50 p-3">
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                  Volatility
                </p>
                <p
                  className={cn(
                    "mt-1 font-display text-sm font-semibold",
                    VOLATILITY_COLOR[resolvedGame.volatility]
                  )}
                >
                  {resolvedGame.volatility}
                </p>
              </div>
              <div className="rounded-btn border border-border bg-secondary/50 p-3">
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                  Stake Range
                </p>
                <p className="font-numeric mt-1 text-sm font-semibold text-foreground">
                  {formatBDT(resolvedGame.minBetBDT, { decimals: 0 })} –{" "}
                  {formatBDT(resolvedGame.maxBetBDT, { decimals: 0 })}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 border-t border-border/70 pt-3 sm:grid-cols-2">
              <div className="space-y-1">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Overview
                </h3>
                <p className="text-xs leading-relaxed text-foreground/90 sm:text-sm">
                  {resolvedGame.description}
                </p>
              </div>
              <div className="space-y-1">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Rules Summary
                </h3>
                <p className="text-xs leading-relaxed text-foreground/90 sm:text-sm">
                  {resolvedGame.rulesSummary}
                </p>
              </div>
            </div>

            {isCrashArena ? (
              <div className="space-y-4 border-t border-border/70 pt-3">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <History className="h-4 w-4 text-primary" aria-hidden="true" />
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      সর্বশেষ ২০ রাউন্ড
                    </h3>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {crashHistory.map((round) => (
                      <span
                        key={round.id}
                        className={cn(
                          "font-numeric inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-bold",
                          getMultiplierPillClass(round.multiplier)
                        )}
                      >
                        {round.multiplier.toFixed(2)}x
                      </span>
                    ))}
                  </div>
                </div>

                <CrashLiveBetFeed
                  bets={crashLiveBets}
                  loading={loadingCrashFeed}
                  refreshing={refreshingCrashFeed}
                  onRefresh={onRefreshCrashFeed ?? (() => undefined)}
                />

                <p className="rounded-btn border border-primary/25 bg-primary/10 px-3 py-2 text-xs text-foreground">
                  {COMPLIANCE_COPY.crashMultiplayerDisclaimer}
                </p>
              </div>
            ) : null}
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
