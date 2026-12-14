"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  AlertCircle,
  Loader2,
  Play,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MOCK_GAMES } from "@/lib/mock-data";
import { cn, formatBDT } from "@/lib/utils";

interface SessionSyncMessage {
  type: "BN911_SESSION_SYNC";
  sessionId?: string;
  balanceBDT: number;
  status?: "idle" | "settled" | "error";
  message?: string;
  reference?: string;
}

function MockFrameInner({ slug }: { slug: string }) {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("sessionId") ?? "local-preview";
  const initialBalanceParam = Number(searchParams.get("balance"));

  const game = React.useMemo(
    () => MOCK_GAMES.find((item) => item.slug === slug) ?? null,
    [slug]
  );

  const stakePresets = React.useMemo(() => {
    if (!game) return [10, 20, 50, 100];
    const multipliers = [1, 2, 5, 10];
    return multipliers
      .map((m) => Math.min(game.minBetBDT * m, game.maxBetBDT))
      .filter((val, idx, arr) => arr.indexOf(val) === idx);
  }, [game]);

  const [selectedStake, setSelectedStake] = React.useState<number>(
    stakePresets[0] ?? 10
  );
  const [balanceBDT, setBalanceBDT] = React.useState<number | null>(
    Number.isFinite(initialBalanceParam) && initialBalanceParam >= 0
      ? initialBalanceParam
      : null
  );
  const [betting, setBetting] = React.useState(false);
  const [roundFeedback, setRoundFeedback] = React.useState<{
    status: "idle" | "settled" | "error";
    message: string;
  }>({
    status: "idle",
    message:
      "Demo simulator ready. Test a mock wager to verify live BDT seamless-wallet synchronization.",
  });

  React.useEffect(() => {
    setSelectedStake(stakePresets[0] ?? 10);
  }, [stakePresets]);

  React.useEffect(() => {
    const handleMessage = (event: MessageEvent<unknown>) => {
      if (event.origin !== window.location.origin) return;
      if (!event.data || typeof event.data !== "object") return;

      const data = event.data as Partial<SessionSyncMessage>;
      if (data.type !== "BN911_SESSION_SYNC") return;

      if (typeof data.balanceBDT === "number" && Number.isFinite(data.balanceBDT)) {
        setBalanceBDT(data.balanceBDT);
      }

      if (data.status === "settled") {
        setBetting(false);
        setRoundFeedback({
          status: "settled",
          message:
            data.message ??
            `Mock round settled (${data.reference ?? "verified"}). Balance synced from server.`,
        });
      } else if (data.status === "error") {
        setBetting(false);
        setRoundFeedback({
          status: "error",
          message: data.message ?? "Mock wager could not be placed.",
        });
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, []);

  if (!game) {
    return (
      <div className="flex h-[100dvh] w-full flex-col items-center justify-center overflow-hidden bg-slate-950 p-6 text-center text-slate-100">
        <Badge variant="danger" className="mb-3">
          Sandbox Error
        </Badge>
        <h1 className="font-display text-xl font-bold">
          Unknown Game Slug: {slug}
        </h1>
        <p className="mt-2 max-w-md text-sm text-slate-400">
          The requested presentation-layer mock title could not be resolved.
        </p>
      </div>
    );
  }

  const handleTestMockRound = () => {
    if (window.parent === window) {
      setRoundFeedback({
        status: "error",
        message:
          "Opened outside the BN911 launcher frame. Open this title from /game/" +
          game.slug +
          " to test seamless-wallet sync.",
      });
      return;
    }

    setBetting(true);
    window.parent.postMessage(
      {
        type: "BN911_MOCK_BET",
        gameSlug: game.slug,
        amountBDT: selectedStake,
      },
      window.location.origin
    );
  };

  return (
    <div className="relative flex h-[100dvh] w-full flex-col justify-between overflow-hidden bg-slate-950 px-3 pb-3 pt-14 text-slate-100 sm:px-6 sm:pb-5 sm:pt-14">
      {/* Subtle accent backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          background: `radial-gradient(circle at 75% 20%, ${game.accentColor}40, transparent 55%)`,
        }}
      />

      {/* Top Sandbox Telemetry Bar */}
      <header className="relative z-10 flex flex-wrap items-center justify-between gap-2 rounded-card border border-slate-800 bg-slate-900/85 px-3.5 py-2.5 backdrop-blur-md sm:px-4 sm:py-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="cyan" className="uppercase tracking-wider">
            <ShieldCheck className="h-3 w-3" aria-hidden="true" />
            BN911 Mock Provider Sandbox
          </Badge>
          <span className="font-numeric text-[11px] text-slate-400">
            Session: <span className="text-slate-200">{sessionId}</span>
          </span>
        </div>

        <div className="flex items-center gap-2 rounded-btn border border-slate-700 bg-slate-800/80 px-3 py-1 text-xs">
          <span className="text-slate-400">Server Balance:</span>
          <span className="font-numeric font-bold text-emerald-400">
            {balanceBDT !== null ? formatBDT(balanceBDT) : "Syncing..."}
          </span>
        </div>
      </header>

      {/* Center Stage Preview */}
      <main className="relative z-10 my-2 flex min-h-0 flex-1 flex-col items-center justify-center text-center">
        <div className="max-w-lg space-y-2.5 sm:space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900/80 px-3 py-1 text-xs text-slate-300">
            <Sparkles className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            <span>{game.provider}</span>
            <span aria-hidden="true">•</span>
            <span className="font-numeric text-white">
              {game.rtp.toFixed(1)}% RTP
            </span>
            <span aria-hidden="true">•</span>
            <span>{game.volatility} Volatility</span>
          </div>

          <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-4xl">
            {game.title}
          </h1>

          <p className="text-xs leading-relaxed text-slate-300 sm:text-sm">
            Presentation-layer sandbox simulating an isolated game-provider
            iframe. Outcomes and wallet debits/credits in production are settled
            strictly by the BN911 backend.
          </p>

          {/* Status Feedback Banner */}
          <div
            role="status"
            aria-live="polite"
            className={cn(
              "mx-auto inline-flex max-w-md items-center gap-2 rounded-btn border px-3.5 py-2 text-xs",
              roundFeedback.status === "settled"
                ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                : roundFeedback.status === "error"
                  ? "border-rose-500/40 bg-rose-500/15 text-rose-300"
                  : "border-slate-800 bg-slate-900/80 text-slate-300"
            )}
          >
            {roundFeedback.status === "settled" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : roundFeedback.status === "error" ? (
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : null}
            <span>{roundFeedback.message}</span>
          </div>
        </div>
      </main>

      {/* Bottom Interactive Mock Control Bar */}
      <footer className="relative z-10 flex flex-col items-stretch justify-between gap-2.5 rounded-card border border-slate-800 bg-slate-900/90 p-3 backdrop-blur-md sm:flex-row sm:items-center sm:px-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
            Mock Stake:
          </span>
          {stakePresets.map((preset) => {
            const active = selectedStake === preset;
            return (
              <button
                key={preset}
                type="button"
                onClick={() => setSelectedStake(preset)}
                aria-pressed={active}
                className={cn(
                  "font-numeric rounded-btn border px-2.5 py-1.5 text-xs font-semibold transition-colors",
                  active
                    ? "border-emerald-500 bg-emerald-500/20 text-emerald-300"
                    : "border-slate-700 bg-slate-800 text-slate-300 hover:border-emerald-500/40 hover:text-white"
                )}
              >
                {formatBDT(preset, { decimals: 0 })}
              </button>
            );
          })}
        </div>

        <Button
          variant="primary"
          size="md"
          disabled={betting}
          onClick={handleTestMockRound}
          className="shrink-0"
        >
          {betting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Settling...
            </>
          ) : (
            <>
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              Test Mock Round ({formatBDT(selectedStake, { decimals: 0 })})
            </>
          )}
        </Button>
      </footer>
    </div>
  );
}

export default function MockFramePage({
  params,
}: {
  params: { slug: string };
}) {
  return (
    <React.Suspense
      fallback={
        <div className="flex h-[100dvh] w-full items-center justify-center overflow-hidden bg-slate-950 text-sm text-slate-400">
          Initializing sandbox...
        </div>
      }
    >
      <MockFrameInner slug={params.slug} />
    </React.Suspense>
  );
}
