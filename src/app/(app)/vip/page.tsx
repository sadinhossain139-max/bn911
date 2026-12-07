"use client";

import * as React from "react";
import { Check, Crown, Minus, Sparkles } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getVipTiers } from "@/lib/api";
import type { VipTier, VipTierName } from "@/lib/types";
import { cn, formatBDT } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";

const TIER_ORDER: VipTierName[] = [
  "Bronze",
  "Silver",
  "Gold",
  "Platinum",
  "Diamond",
];

export default function VipClubPage() {
  const user = useAppStore((state) => state.user);
  const [tiers, setTiers] = React.useState<VipTier[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let active = true;
    void getVipTiers().then((data) => {
      if (!active) return;
      setTiers(data);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const currentTierName: VipTierName = user?.vipTier ?? "Bronze";
  const currentTierIndex = TIER_ORDER.indexOf(currentTierName);
  const nextTier =
    currentTierIndex >= 0 && currentTierIndex < tiers.length - 1
      ? tiers[currentTierIndex + 1]
      : null;

  const totalWageredBDT = user?.totalWageredBDT ?? 0;
  const progressPercent = user?.vipProgressPercent ?? 0;
  const remainingBDT = nextTier
    ? Math.max(0, nextTier.minWagerBDT - totalWageredBDT)
    : 0;

  return (
    <div className="space-y-6">
      {/* Player VIP Status Hero Card */}
      <section
        aria-label="Current VIP status"
        className="relative overflow-hidden rounded-card border border-gold/40 bg-gradient-to-br from-gold/15 via-card to-card p-6 sm:p-8"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-14 -top-14 h-52 w-52 rounded-full bg-gold/15 blur-3xl"
        />

        <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="space-y-3">
            <Badge variant="gold" className="uppercase tracking-wider">
              <Crown className="h-3.5 w-3.5" aria-hidden="true" />
              BN911 VIP Club
            </Badge>

            <div className="flex flex-wrap items-baseline gap-3">
              <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                {currentTierName} Tier
              </h1>
              <span className="text-sm text-muted-foreground">
                {user ? `@${user.username}` : "Guest Preview"}
              </span>
            </div>

            <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
              VIP tiers reflect cumulative settled BDT wagering over time.
              Higher tiers provide increased weekly cashback rates, birthday
              rewards, and higher daily withdrawal limits.
            </p>
          </div>

          <div className="w-full max-w-md space-y-3 rounded-card border border-gold/30 bg-canvas/75 p-4 backdrop-blur-sm">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Total Wagered (BDT)</span>
              <span className="font-numeric font-bold text-gold">
                {formatBDT(totalWageredBDT, { decimals: 0 })}
              </span>
            </div>

            <div
              role="progressbar"
              aria-label="Progress toward next VIP tier"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progressPercent}
              className="h-2.5 w-full overflow-hidden rounded-full bg-elevated"
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-gold/80 to-gold transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(0, progressPercent))}%` }}
              />
            </div>

            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-medium text-foreground">
                {nextTier
                  ? `${currentTierName} → ${nextTier.name}`
                  : "Maximum Tier Reached"}
              </span>
              <span className="font-numeric text-muted-foreground">
                {nextTier
                  ? `${formatBDT(remainingBDT, { decimals: 0 })} remaining (${progressPercent}%)`
                  : "100%"}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 5-Tier Visual Ladder */}
      <section aria-label="VIP tier ladder" className="space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-gold" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold text-foreground">
            VIP Tier Progression
          </h2>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {Array.from({ length: 5 }).map((_, idx) => (
              <Skeleton key={idx} className="h-52 w-full rounded-card" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {tiers.map((tier, idx) => {
              const isCurrent = tier.name === currentTierName;
              const isUnlocked = idx < currentTierIndex;

              return (
                <Card
                  key={tier.name}
                  className={cn(
                    "relative flex flex-col justify-between transition-colors",
                    isCurrent &&
                      "border-gold bg-gradient-to-b from-gold/15 via-card to-card shadow-lg shadow-gold/15"
                  )}
                >
                  <CardHeader className="space-y-2 pb-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-base font-bold text-foreground">
                        {tier.name}
                      </span>
                      {isCurrent ? (
                        <Badge variant="gold" className="text-[10px]">
                          Current
                        </Badge>
                      ) : isUnlocked ? (
                        <span
                          aria-label="Unlocked tier"
                          className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-success/20 text-success"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                      ) : null}
                    </div>

                    <p className="font-numeric text-xs text-muted-foreground">
                      {tier.minWagerBDT === 0
                        ? "Entry Tier"
                        : `${formatBDT(tier.minWagerBDT, { decimals: 0 })} wagered`}
                    </p>
                  </CardHeader>

                  <CardContent className="space-y-2.5 text-xs">
                    <div className="flex items-center justify-between rounded-btn border border-border/70 bg-elevated/50 px-2.5 py-1.5">
                      <span className="text-muted-foreground">Cashback</span>
                      <span className="font-numeric font-bold text-gold">
                        {tier.cashbackPercent}%
                      </span>
                    </div>
                    <div className="flex items-center justify-between rounded-btn border border-border/70 bg-elevated/50 px-2.5 py-1.5">
                      <span className="text-muted-foreground">Weekly Bonus</span>
                      <span className="font-numeric font-semibold text-foreground">
                        {formatBDT(tier.weeklyBonusBDT, { decimals: 0 })}
                      </span>
                    </div>

                    <ul className="space-y-1.5 pt-1 text-[11px] text-muted-foreground">
                      {tier.perks.map((perk) => (
                        <li key={perk} className="flex items-start gap-1.5">
                          <Check
                            className="mt-0.5 h-3 w-3 shrink-0 text-gold"
                            aria-hidden="true"
                          />
                          <span>{perk}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Perk Comparison Table */}
      <section aria-label="VIP perk comparison" className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-foreground">
          Tier Perk Comparison
        </h2>

        <div className="overflow-hidden rounded-card border border-border bg-card">
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-elevated/60">
                  <th
                    scope="col"
                    className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground"
                  >
                    Benefit
                  </th>
                  {tiers.map((tier) => {
                    const isCurrent = tier.name === currentTierName;
                    return (
                      <th
                        key={tier.name}
                        scope="col"
                        className={cn(
                          "px-4 py-3.5 text-center font-display text-xs font-bold uppercase tracking-wider",
                          isCurrent
                            ? "bg-gold/15 text-gold"
                            : "text-foreground"
                        )}
                      >
                        {tier.name}
                        {isCurrent ? " (You)" : ""}
                      </th>
                    );
                  })}
                </tr>
              </thead>

              <tbody className="divide-y divide-border/70">
                <tr>
                  <th
                    scope="row"
                    className="px-4 py-3.5 text-xs font-medium text-muted-foreground"
                  >
                    Minimum Wager Threshold (BDT)
                  </th>
                  {tiers.map((tier) => (
                    <td
                      key={tier.name}
                      className={cn(
                        "font-numeric px-4 py-3.5 text-center text-xs font-semibold text-foreground",
                        tier.name === currentTierName && "bg-gold/10 text-gold"
                      )}
                    >
                      {formatBDT(tier.minWagerBDT, { decimals: 0 })}
                    </td>
                  ))}
                </tr>

                <tr>
                  <th
                    scope="row"
                    className="px-4 py-3.5 text-xs font-medium text-muted-foreground"
                  >
                    Weekly Cashback Rate
                  </th>
                  {tiers.map((tier) => (
                    <td
                      key={tier.name}
                      className={cn(
                        "font-numeric px-4 py-3.5 text-center text-xs font-bold text-foreground",
                        tier.name === currentTierName && "bg-gold/10 text-gold"
                      )}
                    >
                      {tier.cashbackPercent}%
                    </td>
                  ))}
                </tr>

                <tr>
                  <th
                    scope="row"
                    className="px-4 py-3.5 text-xs font-medium text-muted-foreground"
                  >
                    Weekly Bonus (BDT)
                  </th>
                  {tiers.map((tier) => (
                    <td
                      key={tier.name}
                      className={cn(
                        "font-numeric px-4 py-3.5 text-center text-xs font-semibold text-foreground",
                        tier.name === currentTierName && "bg-gold/10 text-gold"
                      )}
                    >
                      {formatBDT(tier.weeklyBonusBDT, { decimals: 0 })}
                    </td>
                  ))}
                </tr>

                <tr>
                  <th
                    scope="row"
                    className="px-4 py-3.5 text-xs font-medium text-muted-foreground"
                  >
                    Daily Withdrawal Limit (BDT)
                  </th>
                  {tiers.map((tier) => (
                    <td
                      key={tier.name}
                      className={cn(
                        "font-numeric px-4 py-3.5 text-center text-xs font-semibold text-foreground",
                        tier.name === currentTierName && "bg-gold/10 text-gold"
                      )}
                    >
                      {formatBDT(tier.dailyWithdrawLimitBDT, { decimals: 0 })}
                    </td>
                  ))}
                </tr>

                <tr>
                  <th
                    scope="row"
                    className="px-4 py-3.5 text-xs font-medium text-muted-foreground"
                  >
                    Birthday Gift (BDT)
                  </th>
                  {tiers.map((tier) => (
                    <td
                      key={tier.name}
                      className={cn(
                        "font-numeric px-4 py-3.5 text-center text-xs font-semibold text-foreground",
                        tier.name === currentTierName && "bg-gold/10 text-gold"
                      )}
                    >
                      {formatBDT(tier.birthdayGiftBDT, { decimals: 0 })}
                    </td>
                  ))}
                </tr>

                <tr>
                  <th
                    scope="row"
                    className="px-4 py-3.5 text-xs font-medium text-muted-foreground"
                  >
                    Dedicated VIP Host
                  </th>
                  {tiers.map((tier) => (
                    <td
                      key={tier.name}
                      className={cn(
                        "px-4 py-3.5 text-center",
                        tier.name === currentTierName && "bg-gold/10"
                      )}
                    >
                      {tier.dedicatedHost ? (
                        <Check
                          className="mx-auto h-4 w-4 text-gold"
                          aria-label="Included"
                        />
                      ) : (
                        <Minus
                          className="mx-auto h-4 w-4 text-muted-foreground/50"
                          aria-label="Not included"
                        />
                      )}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
