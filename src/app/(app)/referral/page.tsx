"use client";

import * as React from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  Gift,
  LogIn,
  MessageCircle,
  Send,
  Share2,
  UserCheck,
  Users,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { getMyReferral, IS_LIVE_API } from "@/lib/api";
import type { ReferralSummary } from "@/lib/types";
import { formatBDT } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export default function ReferralPage() {
  const isAuthenticated = useAppStore((state) => state.isAuthenticated);
  const authHydrating = useAppStore((state) => state.authHydrating);

  const [summary, setSummary] = React.useState<ReferralSummary | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [copiedKey, setCopiedKey] = React.useState<"code" | "link" | null>(null);

  React.useEffect(() => {
    if (authHydrating) return;
    if (IS_LIVE_API && !isAuthenticated) {
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    void getMyReferral()
      .then((res) => {
        if (active) setSummary(res);
      })
      .catch((err) => {
        if (!active) return;
        toast({
          title: "Could not load referral data",
          description: err instanceof Error ? err.message : "Please try again.",
          variant: "danger",
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isAuthenticated, authHydrating]);

  const handleCopy = async (text: string, kind: "code" | "link") => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(kind);
      toast({
        title: kind === "code" ? "রেফারেল কোড কপি হয়েছে" : "রেফারেল লিংক কপি হয়েছে",
        description: text,
        variant: "success",
        durationMs: 2200,
      });
      window.setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      toast({ title: "Copy failed", description: text, variant: "info" });
    }
  };

  if (IS_LIVE_API && !authHydrating && !isAuthenticated) {
    return (
      <Card className="mx-auto max-w-lg p-8 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-primary">
          <Users className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="font-display text-xl font-bold text-foreground">
          বন্ধুদের রেফার করে বোনাস অর্জন করুন
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          আপনার ইউনিক রেফারেল কোড এবং ইনভাইট লিংক দেখতে লগ ইন করুন।
        </p>
        <div className="mt-5 flex justify-center gap-2.5">
          <Link href="/auth/login">
            <Button variant="primary" size="md">
              <LogIn className="h-4 w-4" aria-hidden="true" />
              Log In
            </Button>
          </Link>
          <Link href="/auth/register">
            <Button variant="outline" size="md">
              Sign Up
            </Button>
          </Link>
        </div>
      </Card>
    );
  }

  const shareText = summary
    ? `BN911-এ যোগ দিন আমার রেফারেল কোড (${summary.referralCode}) দিয়ে! ${summary.referralLink}`
    : "";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-1.5">
        <Badge variant="cyan" className="uppercase tracking-wider">
          <Share2 className="h-3 w-3" aria-hidden="true" />
          Refer &amp; Earn • BN911
        </Badge>
        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          বন্ধুদের রেফার করুন — BDT বোনাস পান
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          আপনার রেফারেল লিংক বন্ধুদের সাথে শেয়ার করুন। বন্ধুরা রেজিস্ট্রেশন ও সক্রিয়
          হলে আপনার রেফারেল ড্যাশবোর্ডে অগ্রগতি ও বোনাস ট্র্যাক করুন।
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Total Invited
              </p>
              {loading ? (
                <Skeleton className="mt-2 h-8 w-16" />
              ) : (
                <p className="font-numeric mt-1 text-2xl font-bold text-foreground">
                  {summary?.totalReferredCount ?? 0}
                </p>
              )}
            </div>
            <span className="flex h-11 w-11 items-center justify-center rounded-btn bg-emerald-50 text-primary">
              <Users className="h-5 w-5" aria-hidden="true" />
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Active Friends
              </p>
              {loading ? (
                <Skeleton className="mt-2 h-8 w-16" />
              ) : (
                <p className="font-numeric mt-1 text-2xl font-bold text-primary">
                  {summary?.activeReferredCount ?? 0}
                </p>
              )}
            </div>
            <span className="flex h-11 w-11 items-center justify-center rounded-btn bg-emerald-50 text-primary">
              <UserCheck className="h-5 w-5" aria-hidden="true" />
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Bonus Earned (BDT)
              </p>
              {loading ? (
                <Skeleton className="mt-2 h-8 w-28" />
              ) : (
                <p className="font-numeric mt-1 text-2xl font-bold text-gold">
                  {formatBDT(summary?.totalBonusEarnedBDT ?? 0, { decimals: 0 })}
                </p>
              )}
            </div>
            <span className="flex h-11 w-11 items-center justify-center rounded-btn bg-amber-50 text-gold">
              <Gift className="h-5 w-5" aria-hidden="true" />
            </span>
          </CardContent>
        </Card>
      </div>

      {/* Referral Code & Share Card */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">আপনার রেফারেল কোড ও লিংক</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : summary ? (
            <>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="flex items-center justify-between gap-2 rounded-btn border border-border bg-secondary/70 px-3.5 py-2.5">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Referral Code
                    </p>
                    <p className="font-numeric text-lg font-extrabold tracking-widest text-primary">
                      {summary.referralCode}
                    </p>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => void handleCopy(summary.referralCode, "code")}
                  >
                    {copiedKey === "code" ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-success" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy Code
                      </>
                    )}
                  </Button>
                </div>

                <div className="flex items-center justify-between gap-2 rounded-btn border border-border bg-secondary/70 px-3.5 py-2.5">
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Invite Link
                    </p>
                    <p className="truncate text-xs font-medium text-foreground">
                      {summary.referralLink}
                    </p>
                  </div>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => void handleCopy(summary.referralLink, "link")}
                    className="shrink-0"
                  >
                    {copiedKey === "link" ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy Link
                      </>
                    )}
                  </Button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex items-center gap-2 rounded-btn bg-[#25D366] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:opacity-95"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  Share on WhatsApp
                </a>
                <a
                  href={`https://t.me/share/url?url=${encodeURIComponent(summary.referralLink)}&text=${encodeURIComponent("BN911-এ যোগ দিন আমার রেফারেল লিংক দিয়ে!")}`}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex items-center gap-2 rounded-btn bg-[#229ED9] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:opacity-95"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  Share on Telegram
                </a>
              </div>
            </>
          ) : null}
        </CardContent>
      </Card>

      {/* 3-Step Guide */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">কিভাবে কাজ করে (৩টি সহজ ধাপ)</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            {
              step: "01",
              title: "লিংক শেয়ার করুন",
              desc: "আপনার ইউনিক রেফারেল লিংক বা কোড কপি করে WhatsApp বা Telegram-এ বন্ধুদের পাঠান।",
            },
            {
              step: "02",
              title: "বন্ধু রেজিস্ট্রেশন করবে",
              desc: "আপনার লিংক দিয়ে রেজিস্ট্রেশন করলে রেফারেল কোড অটোমেটিক যুক্ত হয়ে যাবে।",
            },
            {
              step: "03",
              title: "বোনাস ও প্রগ্রেস দেখুন",
              desc: "বন্ধু সক্রিয় হলে আপনার রেফারেল ড্যাশবোর্ডে সক্রিয় সংখ্যা ও অর্জিত BDT বোনাস আপডেট হবে।",
            },
          ].map((item) => (
            <div
              key={item.step}
              className="space-y-1.5 rounded-btn border border-border bg-secondary/50 p-4"
            >
              <span className="font-numeric inline-flex rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary">
                ধাপ {item.step}
              </span>
              <h3 className="font-display text-sm font-bold text-foreground">
                {item.title}
              </h3>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {item.desc}
              </p>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Invited Friends Table */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">আমন্ত্রিত বন্ধুদের তালিকা</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : !summary || summary.referrals.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              এখনও কোনো বন্ধু আপনার রেফারেল লিংক দিয়ে যোগ দেয়নি। উপরে থেকে লিংক শেয়ার করুন!
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs uppercase tracking-wider text-muted-foreground">
                    <th className="pb-2.5 font-semibold">Player</th>
                    <th className="pb-2.5 font-semibold">Joined</th>
                    <th className="pb-2.5 text-right font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {summary.referrals.map((item) => (
                    <tr key={item.id}>
                      <td className="py-3 font-medium text-foreground">
                        {item.usernameMasked}
                      </td>
                      <td className="font-numeric py-3 text-xs text-muted-foreground">
                        {formatDate(item.joinedAt)}
                      </td>
                      <td className="py-3 text-right">
                        <Badge variant={item.isActive ? "success" : "muted"}>
                          {item.isActive ? "Active" : "Joined"}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
