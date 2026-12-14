"use client";

import * as React from "react";
import { Trophy } from "lucide-react";

import { GameCard } from "@/components/casino/GameCard";
import { AssetImage } from "@/components/common/AssetImage";
import { Skeleton } from "@/components/ui/skeleton";
import { getJackpotPool } from "@/lib/api";
import { CUSTOM_ASSETS } from "@/lib/custom-assets";
import type { Game } from "@/lib/types";
import { cn } from "@/lib/utils";

function formatJackpotCharacters(amount: number): string[] {
  const safe = Math.max(0, amount);
  const fixed = safe.toFixed(2);
  const [intPart, decPart] = fixed.split(".");
  const withCommas = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${withCommas}.${decPart}`.split("");
}

export interface JackpotBannerProps {
  games?: Game[];
}

export function JackpotBanner({ games = [] }: JackpotBannerProps) {
  const [poolBDT, setPoolBDT] = React.useState<number | null>(null);
  const [reducedMotion, setReducedMotion] = React.useState(false);

  React.useEffect(() => {
    let mounted = true;
    void getJackpotPool()
      .then((res) => {
        if (mounted) {
          setPoolBDT(res.amountBDT);
        }
      })
      .catch(() => {
        if (mounted) {
          setPoolBDT(18453596);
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
        prev === null ? null : prev + Math.floor(25 + Math.random() * 115)
      );
    }, 3000);
    return () => window.clearInterval(interval);
  }, [isLoaded, reducedMotion]);

  const chars = React.useMemo(
    () => (poolBDT === null ? [] : formatJackpotCharacters(poolBDT)),
    [poolBDT]
  );

  const featuredGames = games.slice(0, 3);

  return (
    <section
      aria-label="BN911 প্রোগ্রেসিভ জ্যাকপট"
      className="relative overflow-hidden rounded-2xl border border-[#0E4D57] bg-gradient-to-b from-[#041F29] via-[#052935] to-[#04222A] px-2.5 pb-3 pt-2 shadow-xl shadow-black/40 sm:px-5 sm:pb-4 sm:pt-3"
    >
      {/* Ambient highlights */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-8 -top-10 h-32 w-32 rounded-full bg-red-500/15 blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-8 right-2 h-32 w-40 rounded-full bg-[#F5B82E]/15 blur-2xl"
      />

      {/* Top Row: Uploaded Biplane Left + Uploaded 3D Jackpot Title Right */}
      <div className="relative z-10 grid grid-cols-12 items-center gap-1 sm:gap-3">
        <div className="col-span-5 flex items-center justify-center">
          <AssetImage
            src={CUSTOM_ASSETS.JACKPOT_PLANE}
            alt="BN911 Jackpot Biplane"
            width={180}
            height={128}
            eager
            className="h-24 w-full object-contain drop-shadow-[0_8px_18px_rgba(239,68,68,0.4)] sm:h-32"
            fallback={
              <div className="flex h-24 items-center justify-center text-[#F5B82E]">
                <Trophy className="h-10 w-10" aria-hidden="true" />
              </div>
            }
          />
        </div>

        <div className="col-span-7 flex flex-col items-center justify-center pr-1">
          <AssetImage
            src={CUSTOM_ASSETS.JACKPOT_TITLE}
            alt="Jackpot"
            width={240}
            height={72}
            eager
            className="h-12 w-full max-w-[220px] object-contain drop-shadow-[0_4px_12px_rgba(245,184,46,0.4)] sm:h-16 sm:max-w-[270px]"
            fallback={
              <h2 className="bg-gradient-to-b from-[#FFF3C4] via-[#FFD15C] to-[#D97706] bg-clip-text font-display text-3xl font-black tracking-tight text-transparent">
                Jackpot
              </h2>
            }
          />
        </div>
      </div>

      {/* Mechanical White Flip-Digit Row */}
      <div className="relative z-10 mt-1">
        {poolBDT === null ? (
          <Skeleton className="mx-auto h-9 w-full max-w-md bg-[#0A4B47]" />
        ) : (
          <div className="flex flex-nowrap items-center justify-center gap-[3px] sm:gap-1.5">
            {chars.map((ch, idx) => {
              const isSeparator = ch === "," || ch === ".";
              if (isSeparator) {
                return (
                  <span
                    key={`sep-${idx}`}
                    className={cn(
                      "font-numeric shrink-0 self-end pb-0.5 font-black text-[#F5B82E] drop-shadow",
                      ch === "," ? "text-base sm:text-xl" : "text-lg sm:text-2xl"
                    )}
                  >
                    {ch}
                  </span>
                );
              }

              return (
                <span
                  key={`dig-${idx}`}
                  className="font-numeric relative inline-flex h-9 flex-1 max-w-[28px] shrink-0 items-center justify-center overflow-hidden rounded-[6px] border border-slate-200 bg-gradient-to-b from-white via-[#F8FAFC] to-[#E2E8F0] text-lg font-black text-[#0B2220] shadow-md sm:h-12 sm:max-w-[38px] sm:text-2xl"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-slate-300/60"
                  />
                  <span className="relative z-10">{ch}</span>
                </span>
              );
            })}
          </div>
        )}
      </div>

      {/* Featured 3-Column Jackpot Games Strip Inside Container */}
      {featuredGames.length > 0 ? (
        <div className="relative z-10 mt-3 grid grid-cols-3 gap-2 sm:gap-3">
          {featuredGames.map((game) => (
            <GameCard key={game.id} game={game} variant="compact" />
          ))}
        </div>
      ) : null}
    </section>
  );
}
