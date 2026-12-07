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
      <div className="flex min-h-screen flex-col items-center justify-center bg-canvas p-6 text-center text-foreground">
        <Badge variant="danger" className="mb-3">
          Sandbox Error
        </Badge>
        <h1 className="font-display text-xl font-bold">
          Unknown Game Slug: {slug}
        </h1>
        <p className="mt-2 max-w-md text-sm text-muted-foreground">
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
    <div className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-canvas p-4 text-foreground sm:p-6">
      {/* Subtle accent backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          background: `radial-gradient(circle at 75% 20%, ${game.accentColor}40, transparent 55%)`,
        }}
      />

      {/* Top Sandbox Telemetry Bar */}
      <header className="relative z-10 flex flex-wrap items-center justify-between gap-3 rounded-card border border-border bg-card/85 px-4 py-3 backdrop-blur-md">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="cyan" className="uppercase tracking-wider">
            <ShieldCheck className="h-3 w-3" aria-hidden="true" />
            BN911 Mock Provider Sandbox
          </Badge>
          <span className="font-numeric text-[11px] text-muted-foreground">
            Session: <span className="text-foreground/90">{sessionId}</span>
          </span>
        </div>

        <div className="flex items-center gap-2 rounded-btn border border-border bg-elevated px-3 py-1.5 text-xs">
          <span className="text-muted-foreground">Server Balance:</span>
          <span className="font-numeric font-bold text-primary">
            {balanceBDT !== null ? formatBDT(balanceBDT) : "Syncing..."}
          </span>
        </div>
      </header>

      {/* Center Stage Preview */}
      <main className="relative z-10 my-4 flex flex-1 flex-col items-center justify-center text-center">
        <div className="max-w-lg space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-elevated/80 px-3 py-1 text-xs text-muted-foreground">
            <Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            <span>{game.provider}</span>
            <span aria-hidden="true">•</span>
            <span className="font-numeric text-foreground">
              {game.rtp.toFixed(1)}% RTP
            </span>
            <span aria-hidden="true">•</span>
            <span>{game.volatility} Volatility</span>
          </div>

          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-4xl">
            {game.title}
          </h1>

          <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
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
                ? "border-success/40 bg-success/10 text-success"
                : roundFeedback.status === "error"
                  ? "border-danger/40 bg-danger/10 text-danger"
                  : "border-border bg-card/80 text-muted-foreground"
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
      <footer className="relative z-10 flex flex-col items-stretch justify-between gap-3 rounded-card border border-border bg-card/90 p-3.5 backdrop-blur-md sm:flex-row sm:items-center sm:px-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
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
                    ? "border-primary bg-primary/15 text-primary"
                    : "border-border bg-elevated text-muted-foreground hover:border-primary/40 hover:text-foreground"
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
        <div className="flex min-h-screen items-center justify-center bg-canvas text-sm text-muted-foreground">
          Initializing sandbox...
        </div>
      }
    >
      <MockFrameInner slug={params.slug} />
    </React.Suspense>
  );
}
