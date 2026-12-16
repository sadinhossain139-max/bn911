"use client";

import * as React from "react";
import Link from "next/link";
import {
  Calendar,
  CheckCircle2,
  FileText,
  Gift,
  ShieldAlert,
  Sparkles,
} from "lucide-react";

import { EmptyState } from "@/components/common/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { claimPromotion, getPromotions } from "@/lib/api";
import type { Promotion, PromotionCategory } from "@/lib/types";
import { cn, formatBDT } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";

type FilterCategory = "all" | PromotionCategory;

const CATEGORY_TABS: Array<{ value: FilterCategory; label: string }> = [
  { value: "all", label: "সব" },
  { value: "welcome", label: "ওয়েলকাম" },
  { value: "reload", label: "রিলোড" },
  { value: "cashback", label: "ক্যাশব্যাক" },
  { value: "tournament", label: "টুর্নামেন্ট" },
];

const CATEGORY_LABELS: Record<PromotionCategory, string> = {
  welcome: "ওয়েলকাম",
  reload: "রিলোড",
  cashback: "ক্যাশব্যাক",
  tournament: "টুর্নামেন্ট",
};

function formatExpiryDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export default function PromotionsPage() {
  const selfExcludedUntil = useAppStore(
    (state) => state.rgSettings.selfExcludedUntil
  );

  const [promotions, setPromotions] = React.useState<Promotion[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [activeCategory, setActiveCategory] =
    React.useState<FilterCategory>("all");
  const [claimedIds, setClaimedIds] = React.useState<string[]>([]);
  const [selectedPromo, setSelectedPromo] = React.useState<Promotion | null>(
    null
  );

  const isSelfExcluded = React.useMemo(() => {
    if (!selfExcludedUntil) return false;
    const ts = Date.parse(selfExcludedUntil);
    return Number.isFinite(ts) && ts > Date.now();
  }, [selfExcludedUntil]);

  React.useEffect(() => {
    let active = true;
    void getPromotions().then((items) => {
      if (!active) return;
      setPromotions(items);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const categoryCounts = React.useMemo(() => {
    const counts: Record<FilterCategory, number> = {
      all: promotions.length,
      welcome: 0,
      reload: 0,
      cashback: 0,
      tournament: 0,
    };
    for (const promo of promotions) {
      counts[promo.category] += 1;
    }
    return counts;
  }, [promotions]);

  const filteredPromotions = React.useMemo(() => {
    if (activeCategory === "all") return promotions;
    return promotions.filter((p) => p.category === activeCategory);
  }, [promotions, activeCategory]);

  const handleOptIn = async (promo: Promotion) => {
    if (isSelfExcluded) return;
    if (claimedIds.includes(promo.id)) return;

    try {
      await claimPromotion(promo.slug);
      setClaimedIds((prev) => [...prev, promo.id]);
      toast({
        title: "প্রমোশন ক্লেইম সম্পন্ন হয়েছে",
        description: `${promo.title} (${promo.wageringRequirement} ওয়েজারিং) আপনার অ্যাকাউন্টে চালু হয়েছে।`,
        variant: "success",
      });
    } catch (err) {
      toast({
        title: "প্রমোশন ক্লেইম ব্যর্থ হয়েছে",
        description:
          err instanceof Error ? err.message : "অনুগ্রহ করে লগইন করে আবার চেষ্টা করুন।",
        variant: "danger",
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="relative overflow-hidden rounded-card border border-[#0F5E59] bg-gradient-to-br from-[#0A4B47] via-[#063634] to-[#042624] p-5 shadow-md sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-[#F5B82E]/10 blur-3xl"
        />
        <div className="relative z-10 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="cyan" className="uppercase tracking-wider">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              BN911 রিওয়ার্ডস
            </Badge>
            <Badge variant="muted">BDT (৳) সিঙ্গেল কারেন্সি</Badge>
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            প্রমোশন ও বোনাস
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            স্বচ্ছ ওয়েজারিং শর্ত, ন্যূনতম ডিপোজিট এবং স্পষ্ট নিয়মাবলীসহ সকল BDT বোনাস অফার।
          </p>
        </div>
      </section>

      {/* Self-exclusion calm notice */}
      {isSelfExcluded ? (
        <div className="rg-calm-theme flex flex-wrap items-center justify-between gap-3 rounded-card border border-border bg-card px-4 py-3 text-xs text-muted-foreground">
          <div className="flex items-center gap-2.5">
            <ShieldAlert
              className="h-4 w-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <span>
              সেল্ফ-এক্সক্লুশন চালু থাকা অবস্থায় প্রমোশন ক্লেইম বন্ধ রয়েছে।
            </span>
          </div>
          <Link
            href="/responsible-gaming"
            className="font-medium text-primary hover:underline"
          >
            দায়িত্বশীল গেমিং
          </Link>
        </div>
      ) : null}

      {/* Category Filter Tabs */}
      <div
        role="tablist"
        aria-label="Promotion categories"
        className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin"
      >
        {CATEGORY_TABS.map((tab) => {
          const isActive = activeCategory === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveCategory(tab.value)}
              className={cn(
                "inline-flex shrink-0 items-center gap-2 rounded-btn border px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm",
                isActive
                  ? "border-primary bg-primary text-primary-foreground shadow-sm shadow-primary/25"
                  : "border-border bg-elevated/70 text-muted-foreground hover:border-primary/40 hover:text-foreground"
              )}
            >
              <span>{tab.label}</span>
              <span
                className={cn(
                  "font-numeric rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none",
                  isActive
                    ? "bg-primary-foreground/20 text-primary-foreground"
                    : "bg-card text-foreground"
                )}
              >
                {loading ? "–" : categoryCounts[tab.value]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Promotions Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="space-y-4 rounded-card border border-border bg-card p-5"
            >
              <div className="flex items-center justify-between">
                <Skeleton className="h-5 w-20 rounded-full" />
                <Skeleton className="h-5 w-16 rounded-full" />
              </div>
              <Skeleton className="h-7 w-44" />
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ))}
        </div>
      ) : filteredPromotions.length === 0 ? (
        <EmptyState
          icon={Gift}
          title="No promotions in this category"
          description="Check back soon or view all currently available BN911 promotions."
          actionLabel="Show All Promotions"
          onAction={() => setActiveCategory("all")}
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredPromotions.map((promo) => {
            const isClaimed = claimedIds.includes(promo.id);
            const isGoldAccent =
              promo.category === "cashback" || promo.category === "tournament";

            return (
              <Card key={promo.id} glow className="flex flex-col">
                <CardHeader className="space-y-3 pb-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge variant="muted">
                      {CATEGORY_LABELS[promo.category]}
                    </Badge>
                    {promo.badge ? (
                      <Badge variant={isGoldAccent ? "gold" : "cyan"}>
                        {promo.badge}
                      </Badge>
                    ) : null}
                  </div>

                  <div className="space-y-1">
                    <p
                      className={cn(
                        "font-numeric text-2xl font-bold tracking-tight",
                        isGoldAccent ? "text-gold" : "text-primary"
                      )}
                    >
                      {promo.headlineAmount}
                    </p>
                    <CardTitle className="text-lg">{promo.title}</CardTitle>
                  </div>
                </CardHeader>

                <CardContent className="flex-1 space-y-4">
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {promo.summary}
                  </p>

                  {/* Structured Transparency Strip */}
                  <div className="grid grid-cols-3 gap-2 rounded-btn border border-border bg-elevated/60 p-3 text-xs">
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                        Wagering
                      </p>
                      <p className="font-numeric mt-0.5 font-bold text-foreground">
                        {promo.wageringRequirement}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                        Min Deposit
                      </p>
                      <p className="font-numeric mt-0.5 font-bold text-foreground">
                        {promo.minDepositBDT > 0
                          ? formatBDT(promo.minDepositBDT, { decimals: 0 })
                          : "None"}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                        Valid Until
                      </p>
                      <p className="font-numeric mt-0.5 font-semibold text-foreground">
                        {formatExpiryDate(promo.expiresAt)}
                      </p>
                    </div>
                  </div>
                </CardContent>

                <CardFooter className="gap-2 border-t border-border/70 pt-4">
                  <Button
                    variant={isClaimed ? "secondary" : "primary"}
                    size="md"
                    disabled={isSelfExcluded || isClaimed}
                    onClick={() => void handleOptIn(promo)}
                    title={
                      isSelfExcluded
                        ? "Disabled during active self-exclusion"
                        : undefined
                    }
                    className="flex-1"
                  >
                    {isClaimed ? (
                      <>
                        <CheckCircle2
                          className="h-4 w-4 text-success"
                          aria-hidden="true"
                        />
                        Opted In
                      </>
                    ) : promo.category === "welcome" ? (
                      "Claim Bonus"
                    ) : (
                      "Opt In"
                    )}
                  </Button>

                  <Button
                    variant="outline"
                    size="md"
                    onClick={() => setSelectedPromo(promo)}
                  >
                    <FileText className="h-4 w-4" aria-hidden="true" />
                    Full Terms
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}

      {/* Full Terms Modal */}
      <Modal
        open={Boolean(selectedPromo)}
        onClose={() => setSelectedPromo(null)}
        title={selectedPromo?.title ?? "Promotion Terms"}
        description={
          selectedPromo
            ? `${selectedPromo.headlineAmount} • ${selectedPromo.wageringRequirement} wagering requirement`
            : undefined
        }
      >
        {selectedPromo ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3 rounded-btn border border-border bg-card px-3.5 py-2.5 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                Expires{" "}
                <strong className="font-numeric text-foreground">
                  {formatExpiryDate(selectedPromo.expiresAt)}
                </strong>
              </span>
              <span aria-hidden="true">•</span>
              <span>
                Min Deposit:{" "}
                <strong className="font-numeric text-foreground">
                  {selectedPromo.minDepositBDT > 0
                    ? formatBDT(selectedPromo.minDepositBDT, { decimals: 0 })
                    : "None"}
                </strong>
              </span>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Key Terms &amp; Wagering Rules
              </h3>
              <ul className="space-y-2 text-sm leading-relaxed text-foreground/90">
                {selectedPromo.terms.map((term, index) => (
                  <li key={index} className="flex items-start gap-2">
                    <span
                      aria-hidden="true"
                      className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary"
                    />
                    <span>{term}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
              <Button
                variant="outline"
                size="md"
                onClick={() => setSelectedPromo(null)}
              >
                Close
              </Button>
              <Button
                variant="primary"
                size="md"
                disabled={
                  isSelfExcluded || claimedIds.includes(selectedPromo.id)
                }
                onClick={() => {
                  void handleOptIn(selectedPromo);
                  setSelectedPromo(null);
                }}
              >
                {claimedIds.includes(selectedPromo.id) ? "Opted In" : "Opt In"}
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
