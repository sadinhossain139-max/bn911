"use client";

import * as React from "react";
import { RefreshCw, Users } from "lucide-react";

import { EmptyState } from "@/components/common/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { CrashBet } from "@/lib/types";
import { cn, formatBDT } from "@/lib/utils";

type BetFilter = "all" | "cashed_out" | "active";

export interface CrashLiveBetFeedProps {
  bets: CrashBet[];
  loading: boolean;
  refreshing: boolean;
  onRefresh: () => void;
}

export function CrashLiveBetFeed({
  bets,
  loading,
  refreshing,
  onRefresh,
}: CrashLiveBetFeedProps) {
  const [filter, setFilter] = React.useState<BetFilter>("all");

  const stats = React.useMemo(() => {
    const activeCount = bets.filter((b) => b.status === "active").length;
    const totalStakeBDT = bets.reduce((sum, b) => sum + b.betBDT, 0);
    return { activeCount, totalStakeBDT };
  }, [bets]);

  const filteredBets = React.useMemo(() => {
    if (filter === "all") return bets;
    return bets.filter((b) => b.status === filter);
  }, [bets, filter]);

  const tabs: Array<{ value: BetFilter; label: string }> = [
    { value: "all", label: "All Bets" },
    { value: "cashed_out", label: "Cashed Out" },
    { value: "active", label: "In Flight" },
  ];

  return (
    <Card className="flex flex-col overflow-hidden lg:sticky lg:top-20">
      <CardHeader className="space-y-3 border-b border-border pb-3.5">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-full bg-success motion-safe:animate-pulse"
            />
            Live Round Bets
          </CardTitle>

          <Button
            variant="ghost"
            size="sm"
            disabled={loading || refreshing}
            onClick={onRefresh}
            className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
            aria-label="Refresh live bet feed and round history"
          >
            <RefreshCw
              className={cn("h-3.5 w-3.5", refreshing && "animate-spin")}
              aria-hidden="true"
            />
            Refresh Feed
          </Button>
        </div>

        {/* Summary KPIs */}
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-btn border border-border bg-elevated/60 px-3 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Active Players
            </p>
            {loading ? (
              <Skeleton className="mt-1 h-4 w-12" />
            ) : (
              <p className="font-numeric mt-0.5 text-sm font-bold text-foreground">
                {stats.activeCount}{" "}
                <span className="font-sans text-xs font-normal text-muted-foreground">
                  in flight
                </span>
              </p>
            )}
          </div>
          <div className="rounded-btn border border-border bg-elevated/60 px-3 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Round Stake
            </p>
            {loading ? (
              <Skeleton className="mt-1 h-4 w-20" />
            ) : (
              <p className="font-numeric mt-0.5 text-sm font-bold text-primary">
                {formatBDT(stats.totalStakeBDT, { decimals: 0 })}
              </p>
            )}
          </div>
        </div>

        {/* Filter tabs */}
        <div
          role="tablist"
          aria-label="Filter live crash bets"
          className="grid grid-cols-3 gap-1 rounded-btn border border-border bg-canvas/70 p-1"
        >
          {tabs.map((tab) => {
            const active = filter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(tab.value)}
                className={cn(
                  "rounded-md px-2 py-1.5 text-xs font-semibold transition-colors",
                  active
                    ? "bg-elevated text-primary shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {/* Column headers */}
        <div className="grid grid-cols-12 border-b border-border/70 bg-elevated/40 px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          <span className="col-span-4">Player</span>
          <span className="col-span-3 text-right">Stake</span>
          <span className="col-span-5 text-right">Status / Payout</span>
        </div>

        <div className="max-h-[540px] divide-y divide-border/60 overflow-y-auto scrollbar-thin">
          {loading ? (
            Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="grid grid-cols-12 items-center gap-2 px-4 py-3"
              >
                <Skeleton className="col-span-4 h-3.5 w-20" />
                <Skeleton className="col-span-3 ml-auto h-3.5 w-14" />
                <Skeleton className="col-span-5 ml-auto h-5 w-24" />
              </div>
            ))
          ) : filteredBets.length === 0 ? (
            <div className="p-4">
              <EmptyState
                icon={Users}
                title="No bets in this view"
                description="Switch tabs or refresh the feed to view current round participants."
                className="border-0 bg-transparent py-8"
              />
            </div>
          ) : (
            filteredBets.map((bet) => {
              const isHighMultiplier =
                bet.cashoutMultiplier !== null && bet.cashoutMultiplier >= 10;

              return (
                <div
                  key={bet.id}
                  className={cn(
                    "grid grid-cols-12 items-center gap-2 px-4 py-2.5 text-xs transition-colors",
                    bet.status === "cashed_out" && "bg-success/[0.04]",
                    bet.status === "busted" && "opacity-80"
                  )}
                >
                  <span className="col-span-4 truncate font-medium text-foreground/90">
                    {bet.playerMasked}
                  </span>

                  <span className="font-numeric col-span-3 text-right text-muted-foreground">
                    {formatBDT(bet.betBDT, { decimals: 0 })}
                  </span>

                  <div className="col-span-5 flex items-center justify-end gap-1.5">
                    {bet.status === "cashed_out" &&
                    bet.cashoutMultiplier !== null ? (
                      <>
                        <Badge
                          variant={isHighMultiplier ? "gold" : "cyan"}
                          className="font-numeric px-1.5 py-0 text-[10px]"
                        >
                          {bet.cashoutMultiplier.toFixed(2)}x
                        </Badge>
                        <span className="font-numeric font-bold text-success">
                          {formatBDT(bet.payoutBDT ?? 0, { decimals: 0 })}
                        </span>
                      </>
                    ) : bet.status === "active" ? (
                      <Badge variant="cyan" className="px-2 py-0 text-[10px]">
                        In Flight
                      </Badge>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <Badge
                          variant="danger"
                          className="px-1.5 py-0 text-[10px]"
                        >
                          Crashed
                        </Badge>
                        <span className="font-numeric text-muted-foreground">
                          ৳0
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </CardContent>
    </Card>
  );
}
