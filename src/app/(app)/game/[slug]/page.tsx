"use client";

import * as React from "react";
import Link from "next/link";
import {
  ChevronRight,
  Crown,
  Flame,
  Gamepad2,
  Heart,
  Info,
  Loader2,
  Lock,
  Maximize2,
  Minimize2,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";

import { GameCard, GameCardSkeleton } from "@/components/casino/GameCard";
import { EmptyState } from "@/components/common/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import {
  getGameBySlug,
  getRelatedGames,
  launchGameSession,
  placeMockBet,
} from "@/lib/api";
import type { Game, GameSession, PlayableGameCategory, Volatility } from "@/lib/types";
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

export default function GameLaunchPage({
  params,
}: {
  params: { slug: string };
}) {
  const { slug } = params;

  const isFavorite = useAppStore((state) => state.favorites.includes(slug));
  const toggleFavorite = useAppStore((state) => state.toggleFavorite);
  const addRecentlyPlayed = useAppStore((state) => state.addRecentlyPlayed);
  const setBalance = useAppStore((state) => state.setBalance);
  const balanceBDT = useAppStore((state) => state.balance.availableBDT);
  const selfExcludedUntil = useAppStore(
    (state) => state.rgSettings.selfExcludedUntil
  );

  const [game, setGame] = React.useState<Game | null>(null);
  const [relatedGames, setRelatedGames] = React.useState<Game[]>([]);
  const [loadingGame, setLoadingGame] = React.useState(true);
  const [loadingRelated, setLoadingRelated] = React.useState(true);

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
      // Production note: this calls the BN911 backend endpoint, which caches a
      // short-lived session token in Redis and returns the aggregator's
      // one-time launch URL. The frontend never talks to providers or holds API keys.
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

  // Load game metadata & related games
  React.useEffect(() => {
    let active = true;
    setLoadingGame(true);
    setLoadingRelated(true);

    void getGameBySlug(slug).then((found) => {
      if (!active) return;
      setGame(found);
      setLoadingGame(false);
    });

    void getRelatedGames(slug, 6).then((items) => {
      if (!active) return;
      setRelatedGames(items);
      setLoadingRelated(false);
    });

    return () => {
      active = false;
    };
  }, [slug]);

  // Launch session when game exists and player is not self-excluded
  React.useEffect(() => {
    if (loadingGame || !game) return;
    if (isSelfExcluded) {
      setSession(null);
      setSessionLoading(false);
      return;
    }

    addRecentlyPlayed(slug);
    void startSession();
  }, [loadingGame, game, isSelfExcluded, slug, addRecentlyPlayed, startSession]);

  // Listen for verified same-origin postMessage mock bets from the sandbox iframe
  React.useEffect(() => {
    const handleMessage = async (event: MessageEvent<unknown>) => {
      if (event.origin !== window.location.origin) return;
      if (!event.data || typeof event.data !== "object") return;

      const data = event.data as Partial<MockBetMessage>;
      if (data.type !== "BN911_MOCK_BET") return;

      const amountBDT = Number(data.amountBDT);
      const targetSlug =
        typeof data.gameSlug === "string" ? data.gameSlug : slug;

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
          title: "Mock wager synced",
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
  }, [slug, setBalance, postSyncToIframe]);

  // Sync fullscreen state with browser events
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
    const nextState = !isFavorite;
    toggleFavorite(slug);
    toast({
      title: nextState ? "Added to Favorites" : "Removed from Favorites",
      description: game?.title,
      variant: nextState ? "info" : "default",
      durationMs: 2200,
    });
  };

  if (loadingGame) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-5 w-60" />
        <Skeleton className="aspect-video min-h-[360px] w-full rounded-card" />
        <Skeleton className="h-28 w-full rounded-card" />
      </div>
    );
  }

  if (!game) {
    return (
      <EmptyState
        icon={Gamepad2}
        title="Game not found"
        description={`We couldn't locate "${slug}" in the BN911 catalog. It may have been moved or removed.`}
        actionLabel="Back to Lobby"
        actionHref="/"
      />
    );
  }

  const iframeSrc = session
    ? `${session.launchUrl}?sessionId=${encodeURIComponent(session.sessionId)}&balance=${encodeURIComponent(String(session.serverBalanceBDT))}`
    : null;

  const showLoadingOverlay =
    !isSelfExcluded && !sessionError && (sessionLoading || !iframeLoaded);

  return (
    <div className="space-y-6">
      {/* Breadcrumb Bar */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground"
      >
        <Link href="/" className="transition-colors hover:text-foreground">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-border" aria-hidden="true" />
        <Link
          href={`/?category=${game.category}`}
          className="transition-colors hover:text-foreground"
        >
          {CATEGORY_LABELS[game.category]}
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-border" aria-hidden="true" />
        <span className="font-medium text-foreground">{game.title}</span>
      </nav>

      {/* Main 16:9 Stage + Action Toolbar */}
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
                Game launches are paused while your self-exclusion period is in
                effect. Your safety settings remain protected until the chosen
                period concludes.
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
                Could not launch game session
              </p>
              <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
                {sessionError}
              </p>
              <Button
                variant="primary"
                size="md"
                onClick={() => void startSession()}
                className="mt-4"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Retry Launch
              </Button>
            </div>
          ) : (
            <>
              {iframeSrc ? (
                <iframe
                  ref={iframeRef}
                  src={iframeSrc}
                  title={`${game.title} — BN911 Game Frame`}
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
                      Connecting via BN911 seamless wallet ({formatBDT(balanceBDT)})
                    </p>
                  </div>
                </div>
              ) : null}
            </>
          )}
        </div>

        {/* Game Action Toolbar */}
        <div className="flex flex-col justify-between gap-3 border-t border-border bg-card px-4 py-3.5 sm:flex-row sm:items-center sm:px-5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-lg font-bold text-foreground sm:text-xl">
              {game.title}
            </h1>
            <Badge variant="muted">{game.provider}</Badge>
            {game.badge === "NEW" ? (
              <Badge variant="cyan">NEW</Badge>
            ) : game.badge === "HOT" ? (
              <Badge variant="danger">
                <Flame className="h-3 w-3" aria-hidden="true" />
                HOT
              </Badge>
            ) : game.badge === "EXCLUSIVE" ? (
              <Badge variant="gold">
                <Crown className="h-3 w-3" aria-hidden="true" />
                EXCLUSIVE
              </Badge>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleToggleFavorite}
              aria-pressed={isFavorite}
              aria-label={
                isFavorite
                  ? `Remove ${game.title} from favorites`
                  : `Add ${game.title} to favorites`
              }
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
              disabled={sessionLoading || isSelfExcluded}
              onClick={() => void startSession()}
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
              aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            >
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Maximize2 className="h-4 w-4" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">
                {isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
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

      {/* Game Info & Transparency Panel */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Info className="h-4 w-4 text-primary" aria-hidden="true" />
            Game Specifications & Rules
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-btn border border-border bg-elevated/60 p-3">
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                Provider
              </p>
              <p className="mt-1 font-display text-sm font-semibold text-foreground">
                {game.provider}
              </p>
            </div>
            <div className="rounded-btn border border-border bg-elevated/60 p-3">
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                Theoretical RTP
              </p>
              <p className="font-numeric mt-1 text-sm font-bold text-primary">
                {game.rtp.toFixed(2)}%
              </p>
            </div>
            <div className="rounded-btn border border-border bg-elevated/60 p-3">
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                Volatility
              </p>
              <p
                className={cn(
                  "mt-1 font-display text-sm font-semibold",
                  VOLATILITY_COLOR[game.volatility]
                )}
              >
                {game.volatility}
              </p>
            </div>
            <div className="rounded-btn border border-border bg-elevated/60 p-3">
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                Stake Range (BDT)
              </p>
              <p className="font-numeric mt-1 text-sm font-semibold text-foreground">
                {formatBDT(game.minBetBDT, { decimals: 0 })} –{" "}
                {formatBDT(game.maxBetBDT, { decimals: 0 })}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 border-t border-border/70 pt-4 md:grid-cols-2">
            <div className="space-y-1">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Overview
              </h3>
              <p className="text-sm leading-relaxed text-foreground/90">
                {game.description}
              </p>
            </div>
            <div className="space-y-1">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Rules Summary
              </h3>
              <p className="text-sm leading-relaxed text-foreground/90">
                {game.rulesSummary}
              </p>
            </div>
          </div>

          <p className="rounded-btn border border-border/80 bg-elevated/40 px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
            <strong className="text-foreground">Seamless Wallet Architecture:</strong>{" "}
            Your BDT balance is synchronized via authoritative server callbacks
            on every settled round. Client frames never store credentials or
            modify balances directly.
          </p>
        </CardContent>
      </Card>

      {/* Related Games Shelf */}
      <section aria-label="Related games" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-foreground">
            Related Games
          </h2>
          <Link
            href={`/?category=${game.category}`}
            className="text-xs font-medium text-primary hover:underline"
          >
            View all {CATEGORY_LABELS[game.category]}
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {loadingRelated
            ? Array.from({ length: 6 }).map((_, idx) => (
                <GameCardSkeleton key={idx} variant="compact" />
              ))
            : relatedGames.map((item) => (
                <GameCard key={item.id} game={item} variant="compact" />
              ))}
        </div>
      </section>
    </div>
  );
}
