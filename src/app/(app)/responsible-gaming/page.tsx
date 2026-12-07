"use client";

import * as React from "react";
import Link from "next/link";
import {
  Clock,
  ExternalLink,
  Headphones,
  HeartHandshake,
  Info,
  Loader2,
  PauseCircle,
  ShieldAlert,
  ShieldCheck,
  Sliders,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { toast } from "@/components/ui/toast";
import {
  IS_LIVE_API,
  activateCoolingOff,
  activateSelfExclusion,
  updateResponsibleGamingLimits,
} from "@/lib/api";
import { COMPLIANCE_COPY } from "@/lib/mock-data";
import { cn, formatBDT } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";

const REMINDER_OPTIONS = [30, 60, 90, 120];
const LIMIT_PRESETS: Array<number | null> = [2000, 5000, 10000, 25000, null];

const COOLING_OFF_OPTIONS: Array<{
  label: string;
  hours: number;
  duration: "24h" | "7d" | "30d";
}> = [
  { label: "24 Hours", hours: 24, duration: "24h" },
  { label: "7 Days", hours: 24 * 7, duration: "7d" },
  { label: "30 Days", hours: 24 * 30, duration: "30d" },
];

const SELF_EXCLUSION_OPTIONS: Array<{
  label: string;
  days: number;
  duration: "6m" | "1y" | "5y";
}> = [
  { label: "6 Months", days: 180, duration: "6m" },
  { label: "1 Year", days: 365, duration: "1y" },
  { label: "5 Years", days: 365 * 5, duration: "5y" },
];

function formatElapsed(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return [hours, minutes, seconds]
    .map((unit) => String(unit).padStart(2, "0"))
    .join(":");
}

function formatIsoReadable(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function isFutureIso(iso: string | null): boolean {
  if (!iso) return false;
  const ts = Date.parse(iso);
  return Number.isFinite(ts) && ts > Date.now();
}

export default function ResponsibleGamingPage() {
  const rgSettings = useAppStore((state) => state.rgSettings);
  const setRgSettings = useAppStore((state) => state.setRgSettings);
  const sessionStartedAt = useAppStore((state) => state.sessionStartedAt);

  // Live 1s session duration clock
  const [elapsedMs, setElapsedMs] = React.useState(0);
  React.useEffect(() => {
    const start = sessionStartedAt > 0 ? sessionStartedAt : Date.now();
    setElapsedMs(Date.now() - start);
    const interval = window.setInterval(() => {
      setElapsedMs(Date.now() - start);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [sessionStartedAt]);

  // Limit inputs (empty string = No Limit / null)
  const [dailyDepositInput, setDailyDepositInput] = React.useState<string>(
    rgSettings.dailyDepositLimitBDT !== null
      ? String(rgSettings.dailyDepositLimitBDT)
      : ""
  );
  const [weeklyLossInput, setWeeklyLossInput] = React.useState<string>(
    rgSettings.weeklyLossLimitBDT !== null
      ? String(rgSettings.weeklyLossLimitBDT)
      : ""
  );
  const [dailyWagerInput, setDailyWagerInput] = React.useState<string>(
    rgSettings.dailyWagerLimitBDT !== null
      ? String(rgSettings.dailyWagerLimitBDT)
      : ""
  );
  const [savingLimits, setSavingLimits] = React.useState(false);
  const [savingReminder, setSavingReminder] = React.useState(false);

  // Cooling-off modal state
  const [pendingCoolOff, setPendingCoolOff] = React.useState<{
    label: string;
    hours: number;
    duration: "24h" | "7d" | "30d";
  } | null>(null);
  const [savingCoolOff, setSavingCoolOff] = React.useState(false);

  // Self-exclusion modal state
  const [pendingExclusion, setPendingExclusion] = React.useState<{
    label: string;
    days: number;
    duration: "6m" | "1y" | "5y";
  } | null>(null);
  const [exclusionAcknowledged, setExclusionAcknowledged] =
    React.useState(false);
  const [savingExclusion, setSavingExclusion] = React.useState(false);

  const hasActiveCoolOff = isFutureIso(rgSettings.coolingOffUntil);
  const hasActiveExclusion = isFutureIso(rgSettings.selfExcludedUntil);

  const handleSelectReminder = async (minutes: number) => {
    setSavingReminder(true);
    try {
      const updated = await updateResponsibleGamingLimits({
        sessionReminderMinutes: minutes,
      });
      setRgSettings(updated);
      toast({
        title: "Session reminder updated",
        description: `Reality check set to every ${minutes} minutes.`,
        variant: "default",
      });
    } catch (err) {
      toast({
        title: "Could not update reminder",
        description:
          err instanceof Error ? err.message : "Please try again.",
        variant: "danger",
      });
    } finally {
      setSavingReminder(false);
    }
  };

  const handleSaveLimits = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const parseLimit = (raw: string): number | null => {
      const trimmed = raw.trim();
      if (!trimmed) return null;
      const num = Number(trimmed);
      return Number.isFinite(num) ? num : null;
    };

    setSavingLimits(true);
    try {
      const updated = await updateResponsibleGamingLimits({
        dailyDepositLimitBDT: parseLimit(dailyDepositInput),
        weeklyLossLimitBDT: parseLimit(weeklyLossInput),
        dailyWagerLimitBDT: parseLimit(dailyWagerInput),
      });
      setRgSettings(updated);
      toast({
        title: "Player limits saved",
        description: "Your BDT deposit, loss, and wager limits are now active.",
        variant: "success",
      });
    } catch (err) {
      toast({
        title: "Invalid limit value",
        description:
          err instanceof Error ? err.message : "Please check your limit inputs.",
        variant: "danger",
      });
    } finally {
      setSavingLimits(false);
    }
  };

  const handleConfirmCoolOff = async () => {
    if (!pendingCoolOff) return;
    setSavingCoolOff(true);
    try {
      const updated = await activateCoolingOff(pendingCoolOff.duration);
      setRgSettings(updated);
      toast({
        title: "Cooling-off break activated",
        description: `Deposits and gameplay are paused until ${formatIsoReadable(updated.coolingOffUntil)}.`,
        variant: "default",
      });
      setPendingCoolOff(null);
    } catch (err) {
      toast({
        title: "Could not activate cooling-off",
        description:
          err instanceof Error ? err.message : "Please try again.",
        variant: "danger",
      });
    } finally {
      setSavingCoolOff(false);
    }
  };

  const handleConfirmSelfExclusion = async () => {
    if (!pendingExclusion || !exclusionAcknowledged) return;
    setSavingExclusion(true);
    try {
      const updated = await activateSelfExclusion(
        pendingExclusion.duration,
        exclusionAcknowledged
      );
      setRgSettings(updated);
      toast({
        title: "Self-exclusion activated",
        description: `Game launches, deposits, and promo claims are disabled until ${formatIsoReadable(updated.selfExcludedUntil)}.`,
        variant: "default",
      });
      setPendingExclusion(null);
      setExclusionAcknowledged(false);
    } catch (err) {
      toast({
        title: "Could not activate self-exclusion",
        description:
          err instanceof Error ? err.message : "Please try again.",
        variant: "danger",
      });
    } finally {
      setSavingExclusion(false);
    }
  };

  const handleClearMockRestriction = async () => {
    const updated = await updateResponsibleGamingLimits({
      coolingOffUntil: null,
      selfExcludedUntil: null,
    });
    setRgSettings(updated);
    toast({
      title: "Mock restriction cleared",
      description: "Test games and deposits are re-enabled for local QA.",
      variant: "default",
    });
  };

  return (
    <div className="rg-calm-theme space-y-8 rounded-2xl border border-border/70 bg-background p-5 sm:p-8 lg:p-10">
      {/* Calm Header */}
      <header className="space-y-3 border-b border-border/70 pb-6">
        <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-primary">
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          Player Safety Center
        </div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Responsible Gaming &amp; Player Controls
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Stay in complete control of your time and BDT budget. Set clear
          boundaries, schedule session reminders, or take a break whenever you
          choose.
        </p>
      </header>

      {/* Active Restriction Banner (if any) */}
      {hasActiveExclusion || hasActiveCoolOff ? (
        <div
          role="status"
          className="flex flex-col gap-2 rounded-card border border-primary/40 bg-card p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <ShieldAlert
              className="mt-0.5 h-5 w-5 shrink-0 text-primary"
              aria-hidden="true"
            />
            <div className="space-y-0.5 text-sm">
              <p className="font-semibold text-foreground">
                {hasActiveExclusion
                  ? "Self-Exclusion Active"
                  : "Cooling-Off Break Active"}
              </p>
              <p className="text-xs text-muted-foreground">
                Active until{" "}
                <strong className="font-numeric text-foreground">
                  {formatIsoReadable(
                    hasActiveExclusion
                      ? rgSettings.selfExcludedUntil
                      : rgSettings.coolingOffUntil
                  )}
                </strong>
                . Remaining withdrawable cash balance stays accessible through
                Support.
              </p>
            </div>
          </div>
        </div>
      ) : null}

      {/* Section A — Live Session Tracker */}
      <section aria-label="Live session tracker">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Clock className="h-4 w-4 text-primary" aria-hidden="true" />
              Live Session Tracker &amp; Reality Check
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <p className="text-xs uppercase tracking-wider text-muted-foreground">
                Current Session Duration
              </p>
              <p className="font-numeric text-3xl font-bold tracking-tight text-foreground">
                {formatElapsed(elapsedMs)}
              </p>
              <p className="text-xs text-muted-foreground">
                Tracks elapsed time since this browser session began.
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground">
                Reality-check reminder interval
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {REMINDER_OPTIONS.map((mins) => {
                  const active = rgSettings.sessionReminderMinutes === mins;
                  return (
                    <button
                      key={mins}
                      type="button"
                      disabled={savingReminder}
                      onClick={() => void handleSelectReminder(mins)}
                      aria-pressed={active}
                      className={cn(
                        "font-numeric rounded-btn border px-3 py-1.5 text-xs font-semibold transition-colors",
                        active
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-elevated text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {mins} min
                    </button>
                  );
                })}
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Section B — Deposit, Loss & Wager Limits */}
      <section aria-label="Deposit, loss, and wager limits">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Sliders className="h-4 w-4 text-primary" aria-hidden="true" />
              Deposit, Loss &amp; Wager Limits (BDT ৳)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveLimits} className="space-y-6">
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
                {[
                  {
                    id: "rg-daily-deposit",
                    label: "Daily Deposit Limit",
                    value: dailyDepositInput,
                    setValue: setDailyDepositInput,
                    current: rgSettings.dailyDepositLimitBDT,
                  },
                  {
                    id: "rg-weekly-loss",
                    label: "Weekly Loss Limit",
                    value: weeklyLossInput,
                    setValue: setWeeklyLossInput,
                    current: rgSettings.weeklyLossLimitBDT,
                  },
                  {
                    id: "rg-daily-wager",
                    label: "Daily Wager Limit",
                    value: dailyWagerInput,
                    setValue: setDailyWagerInput,
                    current: rgSettings.dailyWagerLimitBDT,
                  },
                ].map((field) => (
                  <div
                    key={field.id}
                    className="space-y-3 rounded-card border border-border bg-elevated/40 p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor={field.id}
                        className="text-sm font-semibold text-foreground"
                      >
                        {field.label}
                      </label>
                      <span className="font-numeric text-xs text-muted-foreground">
                        {field.current !== null
                          ? formatBDT(field.current, { decimals: 0 })
                          : "No limit"}
                      </span>
                    </div>

                    <div className="relative">
                      <span
                        aria-hidden="true"
                        className="font-numeric pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground"
                      >
                        ৳
                      </span>
                      <Input
                        id={field.id}
                        type="number"
                        min={500}
                        step={500}
                        placeholder="No limit"
                        value={field.value}
                        onChange={(e) => field.setValue(e.target.value)}
                        className="font-numeric pl-7"
                      />
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {LIMIT_PRESETS.map((preset) => {
                        const presetStr = preset === null ? "" : String(preset);
                        const selected = field.value === presetStr;
                        return (
                          <button
                            key={presetStr || "none"}
                            type="button"
                            onClick={() => field.setValue(presetStr)}
                            className={cn(
                              "font-numeric rounded-md border px-2 py-1 text-[11px] font-medium transition-colors",
                              selected
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-border bg-card text-muted-foreground hover:text-foreground"
                            )}
                          >
                            {preset === null
                              ? "No Limit"
                              : formatBDT(preset, { decimals: 0 })}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-col justify-between gap-4 border-t border-border/70 pt-4 sm:flex-row sm:items-center">
                <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
                  <Info
                    className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <span>
                    Lowering a limit takes effect immediately. On the live
                    server, raising or removing a limit requires a 24-hour
                    cooling-off confirmation.
                  </span>
                </p>

                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  disabled={savingLimits}
                  className="shrink-0"
                >
                  {savingLimits ? (
                    <>
                      <Loader2
                        className="h-4 w-4 animate-spin"
                        aria-hidden="true"
                      />
                      Saving...
                    </>
                  ) : (
                    "Save Limits"
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </section>

      {/* Sections C & D — Take a Break & Self-Exclusion */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Section C — Cooling-Off */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <PauseCircle
                className="h-4 w-4 text-primary"
                aria-hidden="true"
              />
              Take a Break (Cooling-Off Period)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm leading-relaxed text-muted-foreground">
              Need a short pause? Activate a cooling-off period to temporarily
              suspend deposits and gameplay while keeping access to your
              withdrawable cash balance.
            </p>
            <div className="grid grid-cols-3 gap-2.5">
              {COOLING_OFF_OPTIONS.map((opt) => (
                <Button
                  key={opt.label}
                  variant="secondary"
                  size="md"
                  onClick={() => setPendingCoolOff(opt)}
                >
                  {opt.label}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Section D — Self-Exclusion */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldAlert
                className="h-4 w-4 text-danger"
                aria-hidden="true"
              />
              Self-Exclusion
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm leading-relaxed text-muted-foreground">
              If you want a longer-term safeguard, self-exclusion immediately
              blocks all game launches, deposits, and promotional claims for the
              selected duration.
            </p>
            <div className="grid grid-cols-3 gap-2.5">
              {SELF_EXCLUSION_OPTIONS.map((opt) => (
                <Button
                  key={opt.label}
                  variant="outline"
                  size="md"
                  onClick={() => {
                    setExclusionAcknowledged(false);
                    setPendingExclusion(opt);
                  }}
                >
                  {opt.label}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Section E — Independent Help & Support Resources */}
      <section aria-label="Independent help and support resources">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <HeartHandshake
                className="h-4 w-4 text-primary"
                aria-hidden="true"
              />
              Independent Help &amp; Healthy Play Guidelines
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-2 rounded-btn border border-border bg-elevated/40 p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Healthy Play Reminders
                </h3>
                <ul className="space-y-1.5 text-xs leading-relaxed text-muted-foreground">
                  <li>• Treat gaming strictly as entertainment, never income.</li>
                  <li>• Set a fixed BDT budget and time boundary beforehand.</li>
                  <li>• Avoid chasing losses or playing when stressed.</li>
                  <li>• Use cooling-off breaks or self-exclusion early.</li>
                </ul>
              </div>

              <div className="flex flex-col justify-between space-y-3 rounded-btn border border-border bg-elevated/40 p-4">
                <div className="space-y-1">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Talk to a Human Agent
                  </h3>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {COMPLIANCE_COPY.responsibleGamingNotice}
                  </p>
                </div>
                <div>
                  <Link href="/support">
                    <Button variant="secondary" size="sm">
                      <Headphones className="h-4 w-4" aria-hidden="true" />
                      Contact BN911 Support
                    </Button>
                  </Link>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {[
                {
                  name: "BeGambleAware",
                  url: "https://www.begambleaware.org",
                  description:
                    "Independent self-assessment tools and budgeting guidance.",
                },
                {
                  name: "GamCare",
                  url: "https://www.gamcare.org.uk",
                  description:
                    "Confidential advice, peer forums, and practical support.",
                },
                {
                  name: "Gambling Therapy",
                  url: "https://www.gamblingtherapy.org",
                  description:
                    "Free international 24/7 online support in multiple languages.",
                },
              ].map((resource) => (
                <a
                  key={resource.name}
                  href={resource.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="flex flex-col justify-between gap-2 rounded-btn border border-border bg-card p-3.5 transition-colors hover:border-primary/50"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-foreground">
                      {resource.name}
                    </span>
                    <ExternalLink
                      className="h-3.5 w-3.5 text-muted-foreground"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {resource.description}
                  </p>
                </a>
              ))}
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Mock QA Escape Hatch (ONLY visible in mock mode when a test restriction is active) */}
      {!IS_LIVE_API && (hasActiveCoolOff || hasActiveExclusion) ? (
        <div className="flex items-center justify-between border-t border-border/60 pt-4 text-xs text-muted-foreground">
          <span>
            Mock Preview Mode: Test safeguard is active across deposits and
            games.
          </span>
          <button
            type="button"
            onClick={() => void handleClearMockRestriction()}
            className="font-medium text-primary hover:underline"
          >
            Mock Preview Mode: Clear test restriction
          </button>
        </div>
      ) : null}

      {/* Cooling-Off Confirmation Modal */}
      <Modal
        open={Boolean(pendingCoolOff)}
        onClose={() => setPendingCoolOff(null)}
        title={`Activate ${pendingCoolOff?.label ?? ""} Cooling-Off Break?`}
        description="Pause deposits and gameplay while keeping access to your withdrawable balance."
        className="rg-calm-theme"
      >
        <div className="space-y-4">
          <p className="text-sm leading-relaxed text-muted-foreground">
            During this{" "}
            <strong className="text-foreground">{pendingCoolOff?.label}</strong>{" "}
            break, you will not be able to deposit funds or place wagers. Your
            remaining withdrawable cash balance stays accessible.
          </p>
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              size="md"
              onClick={() => setPendingCoolOff(null)}
              disabled={savingCoolOff}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="md"
              disabled={savingCoolOff}
              onClick={() => void handleConfirmCoolOff()}
            >
              {savingCoolOff ? "Activating..." : "Confirm Break"}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Self-Exclusion Confirmation Modal */}
      <Modal
        open={Boolean(pendingExclusion)}
        onClose={() => {
          setPendingExclusion(null);
          setExclusionAcknowledged(false);
        }}
        title={`Confirm ${pendingExclusion?.label ?? ""} Self-Exclusion`}
        description="Please review the consequences carefully before activating."
        className="rg-calm-theme"
      >
        <div className="space-y-4">
          <ul className="space-y-2 rounded-btn border border-border bg-card p-3.5 text-xs leading-relaxed text-foreground">
            <li>
              1. All casino, slot, live, and crash game launches are immediately
              blocked.
            </li>
            <li>
              2. Deposits and promotional claims are disabled for the entire
              duration.
            </li>
            <li>
              3. Self-exclusion cannot be reversed early once confirmed on a
              live account.
            </li>
            <li>
              4. You may still contact Support to withdraw any remaining cash
              balance.
            </li>
          </ul>

          <div className="flex items-start gap-2.5">
            <input
              id="rg-exclusion-confirm"
              type="checkbox"
              checked={exclusionAcknowledged}
              onChange={(e) => setExclusionAcknowledged(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-border bg-elevated"
            />
            <label
              htmlFor="rg-exclusion-confirm"
              className="text-xs leading-relaxed text-foreground select-none"
            >
              I understand these consequences and want to activate
              self-exclusion.
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <Button
              variant="outline"
              size="md"
              onClick={() => {
                setPendingExclusion(null);
                setExclusionAcknowledged(false);
              }}
              disabled={savingExclusion}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              size="md"
              disabled={!exclusionAcknowledged || savingExclusion}
              onClick={() => void handleConfirmSelfExclusion()}
            >
              {savingExclusion ? "Activating..." : "Activate Self-Exclusion"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
