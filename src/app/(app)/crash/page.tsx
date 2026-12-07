"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Flame,
  Heart,
  History,
  Info,
  Loader2,
  Lock,
  Maximize2,
  Minimize2,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";

import { CrashLiveBetFeed } from "@/components/casino/CrashLiveBetFeed";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import {
  IS_LIVE_API,
  getCrashHistory,
  getCrashLiveBets,
  getCrashStreamUrl,
  getGameBySlug,
  getGames,
  launchGameSession,
  placeMockBet,
} from "@/lib/api";
import { COMPLIANCE_COPY } from "@/lib/mock-data";
import type {
  CrashBet,
  CrashRound,
  Game,
  GameSession,
  Volatility,
} from "@/lib/types";
import { cn, formatBDT } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";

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
  return "border-border bg-elevated text-muted-foreground";
}

export default function CrashArenaPage() {
  const favorites = useAppStore((state) => state.favorites);
  const toggleFavorite = useAppStore((state) => state.toggleFavorite);
  const addRecentlyPlayed = useAppStore((state) => state.addRecentlyPlayed);
  const setBalance = useAppStore((state) => state.setBalance);
  const balanceBDT = useAppStore((state) => state.balance.availableBDT);
  const selfExcludedUntil = useAppStore(
    (state) => state.rgSettings.selfExcludedUntil
  );

  const [crashGame, setCrashGame] = React.useState<Game | null>(null);
  const [otherCrashGames, setOtherCrashGames] = React.useState<Game[]>([]);
  const [loadingGame, setLoadingGame] = React.useState(true);

  const [history, setHistory] = React.useState<CrashRound[]>([]);
  const [liveBets, setLiveBets] = React.useState<CrashBet[]>([]);
  const [loadingFeed, setLoadingFeed] = React.useState(true);
  const [refreshingFeed, setRefreshingFeed] = React.useState(false);

  const [session, setSession] = React.useState<GameSession | null>(null);
  const [sessionLoading, setSessionLoading] = React.useState(true);
  const [iframeLoaded, setIframeLoaded] = React.useState(false);
  const [sessionError, setSessionError] = React.useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = React.useState(false);

  const stageRef = React.useRef<HTMLDivElement>(null);
  const iframeRef = React.useRef<HTMLIFrameElement>(null);

  const isSelfExcluded = React.useMemo(() => {
    if (!selfExcludedUntil) return false;
    const ts = Date.parse(selfExcludedUntil);
    return Number.isFinite(ts) && ts > Date.now();
  }, [selfExcludedUntil]);

  const isFavorite = crashGame ? favorites.includes(crashGame.slug) : false;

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

  const startSession = React.useCallback(async (slug: string) => {
    setSessionLoading(true);
    setIframeLoaded(false);
    setSessionError(null);

    try {
      const nextSession = await launchGameSession(slug);
      setSession(nextSession);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Unable to launch Crash Arena session.";
      setSessionError(message);
    } finally {
      setSessionLoading(false);
    }
  }, []);

  // Production architecture note:
  // getCrashHistory() and getCrashLiveBets() will be served via low-latency
  // Redis cache / WebSocket fan-out, while settled round payouts write to
  // PostgreSQL strictly via authoritative BN911 seamless-wallet callbacks.
  const loadFeed = React.useCallback(async (isManualRefresh = false) => {
    if (isManualRefresh) {
      setRefreshingFeed(true);
    } else {
      setLoadingFeed(true);
    }

    const [rounds, bets] = await Promise.all([
      getCrashHistory(),
      getCrashLiveBets(),
    ]);

    setHistory(rounds);
    setLiveBets(bets);
    setLoadingFeed(false);
    setRefreshingFeed(false);

    if (isManualRefresh) {
      toast({
        title: "Crash feed refreshed",
        description: `Synced ${rounds.length} recent rounds and ${bets.length} live bets.`,
        variant: "info",
        durationMs: 2200,
      });
    }
  }, []);

  // Resolve primary crash game (Aviator with fallback to first crash category game)
  React.useEffect(() => {
    let active = true;

    async function init() {
      setLoadingGame(true);
      const [aviator, crashCatalog] = await Promise.all([
        getGameBySlug("aviator"),
        getGames({ category: "crash", page: 1, pageSize: 12 }),
      ]);

      if (!active) return;

      const primary = aviator ?? crashCatalog.items[0] ?? null;
      setCrashGame(primary);
      setOtherCrashGames(
        crashCatalog.items.filter((g) => g.slug !== primary?.slug)
      );
      setLoadingGame(false);
    }

    void init();
    void loadFeed(false);

    return () => {
      active = false;
    };
  }, [loadFeed]);

  // Live mode: subscribe to backend SSE crash_snapshot stream
  React.useEffect(() => {
    if (!IS_LIVE_API || typeof EventSource === "undefined") return;

    const eventSource = new EventSource(getCrashStreamUrl());

    const handleSnapshot = (event: MessageEvent<string>) => {
      try {
        const parsed = JSON.parse(event.data) as {
          history?: CrashRound[];
          liveBets?: CrashBet[];
        };
        if (Array.isArray(parsed.history)) {
          setHistory(parsed.history);
        }
        if (Array.isArray(parsed.liveBets)) {
          setLiveBets(parsed.liveBets);
        }
        setLoadingFeed(false);
      } catch {
        // Ignore malformed frame and keep current feed
      }
    };

    eventSource.addEventListener(
      "crash_snapshot",
      handleSnapshot as EventListener
    );

    eventSource.onerror = () => {
      // Degrade gracefully — manual refresh button remains available
    };

    return () => {
      eventSource.removeEventListener(
        "crash_snapshot",
        handleSnapshot as EventListener
      );
      eventSource.close();
    };
  }, []);

  // Launch session once primary crash game resolves and self-exclusion is clear
  React.useEffect(() => {
    if (loadingGame || !crashGame) return;
    if (isSelfExcluded) {
      setSession(null);
      setSessionLoading(false);
      return;
    }

    addRecentlyPlayed(crashGame.slug);
    void startSession(crashGame.slug);
  }, [loadingGame, crashGame, isSelfExcluded, addRecentlyPlayed, startSession]);

  // Strict same-origin postMessage bridge for seamless BDT wallet sync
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
          : crashGame?.slug ?? "aviator";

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
          title: "Crash wager synced",
          description: `${formatBDT(amountBDT)} debited • Balance: ${formatBDT(res.balance.availableBDT)}`,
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
          title: "Wager rejected",
          description: errorMessage,
          variant: "danger",
        });
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [crashGame?.slug, setBalance, postSyncToIframe]);

  React.useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () =>
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && stageRef.current) {
        await stageRef.current.requestFullscreen();
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      toast({
        title: "Fullscreen unavailable",
        description: "Your browser blocked fullscreen mode for this frame.",
        variant: "info",
      });
    }
  };

  const handleToggleFavorite = () => {
    if (!crashGame) return;
    const nextState = !isFavorite;
    toggleFavorite(crashGame.slug);
    toast({
      title: nextState ? "Added to Favorites" : "Removed from Favorites",
      description: crashGame.title,
      variant: nextState ? "info" : "default",
      durationMs: 2200,
    });
  };

  const iframeSrc = session
    ? `${session.launchUrl}?sessionId=${encodeURIComponent(session.sessionId)}&balance=${encodeURIComponent(String(session.serverBalanceBDT))}`
    : null;

  const showLoadingOverlay =
    !isSelfExcluded &&
    !sessionError &&
    (loadingGame || sessionLoading || !iframeLoaded);

  return (
    <div className="space-y-5">
      {/* Page Header + Top Strip: Last 20 Round Multipliers */}
      <section
        aria-label="Last 20 crash round multipliers"
        className="space-y-2.5 rounded-card border border-border bg-card p-3.5 sm:p-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-primary" aria-hidden="true" />
            <h1 className="font-display text-sm font-semibold text-foreground sm:text-base">
              Last 20 Rounds
            </h1>
            <Badge variant="muted" className="text-[10px] uppercase tracking-wider">
              Shared History
            </Badge>
          </div>

          <div className="hidden items-center gap-3 text-[11px] text-muted-foreground sm:flex">
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-muted-foreground/70" />
              &lt;2x
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-primary" />
              2x–9.99x
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-gold" />
              10x+
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
          {loadingFeed
            ? Array.from({ length: 14 }).map((_, idx) => (
                <Skeleton key={idx} className="h-7 w-16 shrink-0 rounded-full" />
              ))
            : history.map((round) => (
                <span
                  key={round.id}
                  title={`Round #${round.roundNumber} — ${round.multiplier.toFixed(2)}x`}
                  aria-label={`Round ${round.roundNumber}: ${round.multiplier.toFixed(2)}x`}
                  className={cn(
                    "font-numeric inline-flex shrink-0 items-center rounded-full border px-2.5 py-1 text-xs font-bold",
                    getMultiplierPillClass(round.multiplier)
                  )}
                >
                  {round.multiplier.toFixed(2)}x
                </span>
              ))}
        </div>
      </section>

      {/* Main Two-Column Arena Layout */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Column: Stage, Mandatory Disclaimer, Crash Info Strip */}
        <div className="space-y-4 lg:col-span-8">
          <div className="overflow-hidden rounded-card border border-border bg-card shadow-xl shadow-black/30">
            <div
              ref={stageRef}
              className="relative aspect-video min-h-[360px] w-full bg-canvas sm:min-h-[460px]"
            >
              {isSelfExcluded ? (
                <div className="rg-calm-theme flex h-full w-full flex-col items-center justify-center bg-background p-6 text-center">
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-border bg-card text-primary">
                    <ShieldAlert className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <h2 className="font-display text-xl font-semibold text-foreground">
                    Self-Exclusion Is Active
                  </h2>
                  <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
                    The Crash Arena is paused while your self-exclusion period
                    is active. Review or manage your safety tools in Responsible
                    Gaming.
                  </p>
                  <Link href="/responsible-gaming" className="mt-5">
                    <Button variant="secondary" size="md">
                      <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                      Open Responsible Gaming
                    </Button>
                  </Link>
                </div>
              ) : sessionError ? (
                <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center">
                  <p className="font-display text-base font-semibold text-foreground">
                    Could not launch Crash Arena
                  </p>
                  <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
                    {sessionError}
                  </p>
                  {crashGame ? (
                    <Button
                      variant="primary"
                      size="md"
                      onClick={() => void startSession(crashGame.slug)}
                      className="mt-4"
                    >
                      <RefreshCw className="h-4 w-4" aria-hidden="true" />
                      Retry Session
                    </Button>
                  ) : null}
                </div>
              ) : (
                <>
                  {iframeSrc && crashGame ? (
                    <iframe
                      ref={iframeRef}
                      src={iframeSrc}
                      title={`${crashGame.title} — BN911 Crash Arena`}
                      allow="fullscreen"
                      sandbox="allow-scripts allow-same-origin"
                      onLoad={() => {
                        setIframeLoaded(true);
                        postSyncToIframe({
                          balanceBDT:
                            useAppStore.getState().balance.availableBDT,
                          status: "idle",
                        });
                      }}
                      className="h-full w-full border-0"
                    />
                  ) : null}

                  {showLoadingOverlay ? (
                    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-canvas/95 p-6 text-center backdrop-blur-sm">
                      <div className="relative flex h-14 w-14 items-center justify-center rounded-full border border-primary/40 bg-primary/10 text-primary">
                        <Loader2
                          className="h-7 w-7 animate-spin"
                          aria-hidden="true"
                        />
                        <Lock
                          className="absolute h-3 w-3 text-primary"
                          aria-hidden="true"
                        />
                      </div>
                      <div className="space-y-1">
                        <p className="font-display text-base font-semibold text-foreground">
                          Launching secure session...
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Connecting via BN911 seamless wallet (
                          {formatBDT(balanceBDT)})
                        </p>
                      </div>
                    </div>
                  ) : null}
                </>
              )}
            </div>

            {/* Compact Stage Toolbar */}
            <div className="flex flex-col justify-between gap-3 border-t border-border bg-card px-4 py-3.5 sm:flex-row sm:items-center sm:px-5">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-btn border border-danger/40 bg-danger/15 text-danger">
                  <Flame className="h-4 w-4" aria-hidden="true" />
                </span>
                <h2 className="font-display text-lg font-bold text-foreground">
                  {crashGame?.title ?? "Aviator"}
                </h2>
                <Badge variant="muted">{crashGame?.provider ?? "Spribe"}</Badge>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!crashGame}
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
                  <span>{isFavorite ? "Favorited" : "Favorite"}</span>
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  disabled={!crashGame || sessionLoading || isSelfExcluded}
                  onClick={() =>
                    crashGame ? void startSession(crashGame.slug) : undefined
                  }
                >
                  <RefreshCw
                    className={cn("h-4 w-4", sessionLoading && "animate-spin")}
                    aria-hidden="true"
                  />
                  <span>Reload Session</span>
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  disabled={isSelfExcluded}
                  onClick={() => void handleToggleFullscreen()}
                  aria-label={
                    isFullscreen ? "Exit fullscreen" : "Enter fullscreen"
                  }
                >
                  {isFullscreen ? (
                    <Minimize2 className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Maximize2 className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span className="hidden sm:inline">
                    {isFullscreen ? "Exit" : "Fullscreen"}
                  </span>
                </Button>

                <Link
                  href="/responsible-gaming"
                  className="ml-1 inline-flex items-center gap-1.5 rounded-btn px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-elevated hover:text-foreground"
                >
                  <ShieldCheck
                    className="h-3.5 w-3.5 text-teal-400"
                    aria-hidden="true"
                  />
                  Set a limit
                </Link>
              </div>
            </div>
          </div>

          {/* Mandatory Multiplayer & Seamless-Wallet Disclaimer Banner */}
          <div
            role="note"
            aria-label="Shared multiplayer and seamless wallet notice"
            className="flex items-start gap-3 rounded-card border border-primary/30 bg-primary/10 p-4 text-xs leading-relaxed text-foreground"
          >
            <Info
              className="mt-0.5 h-4 w-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <p className="font-semibold text-foreground">
                Shared Multiplayer Rounds & Server-Callback Wallet
              </p>
              <p className="text-muted-foreground">
                {COMPLIANCE_COPY.crashMultiplayerDisclaimer}
              </p>
              <p className="text-muted-foreground">
                Crash rounds are{" "}
                <strong className="text-foreground">
                  shared synchronously across all players
                </strong>{" "}
                with identical server-side outcomes, and{" "}
                <strong className="text-foreground">
                  player BDT balances update strictly via BN911 backend server
                  callbacks
                </strong>
                .
              </p>
            </div>
          </div>

          {/* Compact Crash Info Strip + Other Crash Titles */}
          <Card>
            <CardContent className="space-y-4 p-4 sm:p-5">
              {crashGame ? (
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-btn border border-border bg-elevated/60 p-3">
                    <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                      Theoretical RTP
                    </p>
                    <p className="font-numeric mt-1 text-sm font-bold text-primary">
                      {crashGame.rtp.toFixed(1)}%
                    </p>
                  </div>
                  <div className="rounded-btn border border-border bg-elevated/60 p-3">
                    <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                      Volatility
                    </p>
                    <p
                      className={cn(
                        "mt-1 font-display text-sm font-semibold",
                        VOLATILITY_COLOR[crashGame.volatility]
                      )}
                    >
                      {crashGame.volatility}
                    </p>
                  </div>
                  <div className="rounded-btn border border-border bg-elevated/60 p-3">
                    <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                      Stake Range
                    </p>
                    <p className="font-numeric mt-1 text-sm font-semibold text-foreground">
                      {formatBDT(crashGame.minBetBDT, { decimals: 0 })} –{" "}
                      {formatBDT(crashGame.maxBetBDT, { decimals: 0 })}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-3">
                  <Skeleton className="h-16 w-full" />
                  <Skeleton className="h-16 w-full" />
                  <Skeleton className="h-16 w-full" />
                </div>
              )}

              {otherCrashGames.length > 0 ? (
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3.5">
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    More Instant & Crash Titles
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {otherCrashGames.map((item) => (
                      <Link
                        key={item.id}
                        href={`/game/${item.slug}`}
                        className="inline-flex items-center gap-1 rounded-btn border border-border bg-elevated px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:border-primary/50 hover:text-primary"
                      >
                        <span>{item.title}</span>
                        <ArrowUpRight
                          className="h-3.5 w-3.5 text-muted-foreground"
                          aria-hidden="true"
                        />
                      </Link>
                    ))}
                  </div>
                </div>
              ) : null}
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Live Bet Feed */}
        <div className="lg:col-span-4">
          <CrashLiveBetFeed
            bets={liveBets}
            loading={loadingFeed}
            refreshing={refreshingFeed}
            onRefresh={() => void loadFeed(true)}
          />
        </div>
      </div>
    </div>
  );
}
