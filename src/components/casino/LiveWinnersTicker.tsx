"use client";

import * as React from "react";
import Link from "next/link";
import { Radio } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { getLiveWinners } from "@/lib/api";
import type { LiveWinner } from "@/lib/types";
import { formatBDT } from "@/lib/utils";

function WinnerPill({ winner }: { winner: LiveWinner }) {
  return (
    <div className="flex shrink-0 items-center gap-2.5 rounded-btn border border-border bg-elevated/75 px-3 py-1.5 text-xs">
      <span className="font-medium text-muted-foreground">
        {winner.playerMasked}
      </span>
      <Link
        href={`/game/${winner.gameSlug}`}
        className="font-semibold text-foreground transition-colors hover:text-primary"
      >
        {winner.gameTitle}
      </Link>
      <Badge variant="cyan" className="font-numeric px-1.5 py-0 text-[10px]">
        {winner.multiplier.toFixed(1)}x
      </Badge>
      <span className="font-numeric font-bold text-success">
        {formatBDT(winner.payoutBDT, { decimals: 0 })}
      </span>
    </div>
  );
}

export function LiveWinnersTicker() {
  const [winners, setWinners] = React.useState<LiveWinner[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let mounted = true;
    void getLiveWinners().then((data) => {
      if (mounted) {
        setWinners(data);
        setLoading(false);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <section
      aria-label="Recent live winners"
      className="flex items-center gap-3 overflow-hidden rounded-card border border-border bg-card px-3.5 py-2.5"
    >
      <div className="flex shrink-0 items-center gap-1.5 border-r border-border pr-3 text-xs font-semibold uppercase tracking-wider text-primary">
        <Radio className="h-3.5 w-3.5 animate-pulse" aria-hidden="true" />
        <span className="hidden sm:inline">Live Wins</span>
      </div>

      {loading ? (
        <div className="flex flex-1 items-center gap-3 overflow-hidden">
          {Array.from({ length: 4 }).map((_, idx) => (
            <Skeleton key={idx} className="h-7 w-52 shrink-0" />
          ))}
        </div>
      ) : (
        <div className="relative min-w-0 flex-1 overflow-hidden">
          <div className="animate-marquee gap-3">
            {winners.map((winner) => (
              <WinnerPill key={`a-${winner.id}`} winner={winner} />
            ))}
            {winners.map((winner) => (
              <WinnerPill key={`b-${winner.id}`} winner={winner} />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
