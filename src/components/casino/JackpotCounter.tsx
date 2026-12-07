"use client";

import * as React from "react";
import { Sparkles, Trophy } from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton";
import { getJackpotPool } from "@/lib/api";
import { formatBDT } from "@/lib/utils";

export function JackpotCounter() {
  const [poolBDT, setPoolBDT] = React.useState<number | null>(null);
  const [reducedMotion, setReducedMotion] = React.useState(false);

  React.useEffect(() => {
    let mounted = true;
    void getJackpotPool().then((res) => {
      if (mounted) {
        setPoolBDT(res.amountBDT);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  React.useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const handler = (event: MediaQueryListEvent) =>
      setReducedMotion(event.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  const isLoaded = poolBDT !== null;

  React.useEffect(() => {
    if (!isLoaded || reducedMotion) return;
    const interval = window.setInterval(() => {
      setPoolBDT((prev) =>
        prev === null ? null : prev + Math.floor(35 + Math.random() * 145)
      );
    }, 2500);
    return () => window.clearInterval(interval);
  }, [isLoaded, reducedMotion]);

  return (
    <div className="relative overflow-hidden rounded-card border border-gold/35 bg-gradient-to-br from-gold/15 via-card to-card p-5">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-gold/15 blur-2xl"
      />

      <div className="relative z-10 flex items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-gold">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            BN911 Progressive Jackpot Pool
          </div>

          {poolBDT === null ? (
            <Skeleton className="mt-2 h-8 w-44" />
          ) : (
            <p className="font-numeric text-2xl font-bold tracking-tight text-gold sm:text-[26px]">
              {formatBDT(poolBDT, { decimals: 0 })}
            </p>
          )}
        </div>

        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-btn border border-gold/35 bg-gold/15 text-gold">
          <Trophy className="h-5 w-5" aria-hidden="true" />
        </span>
      </div>

      <p className="relative z-10 mt-2 text-xs text-muted-foreground">
        Shared BDT jackpot pool synced across eligible slots & live tables.
      </p>
    </div>
  );
}
