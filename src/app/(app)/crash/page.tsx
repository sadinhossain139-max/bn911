"use client";

import * as React from "react";

import { GameStage } from "@/components/game/GameStage";
import { toast } from "@/components/ui/toast";
import {
  IS_LIVE_API,
  getCrashHistory,
  getCrashLiveBets,
  getCrashStreamUrl,
  getGameBySlug,
  getGames,
} from "@/lib/api";
import type { CrashBet, CrashRound, Game } from "@/lib/types";

export default function CrashArenaPage() {
  const [crashGame, setCrashGame] = React.useState<Game | null>(null);
  const [loadingGame, setLoadingGame] = React.useState(true);

  const [history, setHistory] = React.useState<CrashRound[]>([]);
  const [liveBets, setLiveBets] = React.useState<CrashBet[]>([]);
  const [loadingFeed, setLoadingFeed] = React.useState(true);
  const [refreshingFeed, setRefreshingFeed] = React.useState(false);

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
        title: "ক্র্যাশ ফিড আপডেট হয়েছে",
        description: `${rounds.length}টি রাউন্ড ও ${bets.length}টি লাইভ বেট সিঙ্ক হয়েছে।`,
        variant: "info",
        durationMs: 2200,
      });
    }
  }, []);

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
      setLoadingGame(false);
    }

    void init();
    void loadFeed(false);

    return () => {
      active = false;
    };
  }, [loadFeed]);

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

  return (
    <GameStage
      slug={crashGame?.slug ?? "aviator"}
      gameOverride={crashGame}
      externalLoading={loadingGame}
      isCrashArena
      crashHistory={history}
      crashLiveBets={liveBets}
      loadingCrashFeed={loadingFeed}
      refreshingCrashFeed={refreshingFeed}
      onRefreshCrashFeed={() => void loadFeed(true)}
    />
  );
}
