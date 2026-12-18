"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Lock,
  MailCheck,
  PencilLine,
  Shield,
  Smartphone,
  User as UserIcon,
  Wallet,
  Zap,
} from "lucide-react";

import { SubpageHeader } from "@/components/layout/SubpageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { toast } from "@/components/ui/toast";
import {
  IS_LIVE_API,
  changeLoginPassword,
  confirmVerificationCode,
  getMe,
  sendVerificationCode,
  setWithdrawPassword,
} from "@/lib/api";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";

export default function SecurityCenterPage() {
  const router = useRouter();
  const user = useAppStore((s) => s.user);
  const setUser = useAppStore((s) => s.setUser);
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);

  // Change login password modal
  const [pwModalOpen, setPwModalOpen] = React.useState(false);
  const [curLoginPw, setCurLoginPw] = React.useState("");
  const [newLoginPw, setNewLoginPw] = React.useState("");
  const [confirmLoginPw, setConfirmLoginPw] = React.useState("");
  const [pwError, setPwError] = React.useState<string | null>(null);
  const [savingPw, setSavingPw] = React.useState(false);

  // Transaction password modal
  const [txPinModalOpen, setTxPinModalOpen] = React.useState(false);
  const [curTxPin, setCurTxPin] = React.useState("");
  const [newTxPin, setNewTxPin] = React.useState("");
  const [confirmTxPin, setConfirmTxPin] = React.useState("");
  const [txPinError, setTxPinError] = React.useState<string | null>(null);
  const [savingTxPin, setSavingTxPin] = React.useState(false);

  // OTP verification modal
  const [otpModalChannel, setOtpModalChannel] = React.useState<
    "phone" | "email" | null
  >(null);
  const [otpTarget, setOtpTarget] = React.useState("");
  const [otpCode, setOtpCode] = React.useState("");
  const [otpSentMsg, setOtpSentMsg] = React.useState<string | null>(null);
  const [otpError, setOtpError] = React.useState<string | null>(null);
  const [otpCooldown, setOtpCooldown] = React.useState(0);
  const [sendingOtp, setSendingOtp] = React.useState(false);
  const [confirmingOtp, setConfirmingOtp] = React.useState(false);

  React.useEffect(() => {
    if (otpCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setOtpCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [otpCooldown]);

  React.useEffect(() => {
    if (IS_LIVE_API && !isAuthenticated) return;
    void getMe()
      .then((profile) => {
        if (profile) setUser(profile);
      })
      .catch(() => null);
  }, [isAuthenticated, setUser]);

  const personalOk = Boolean(user?.withdrawerName && user?.displayName);
  const ewalletOk = (user?.boundEwalletsCount ?? 0) > 0;
  const txPinOk = Boolean(user?.hasWithdrawPassword);
  const phoneOk = Boolean(user?.phoneVerified);
  const emailOk = Boolean(user?.emailVerified);

  const computedScore =
    user?.securityScore ??
    (personalOk ? 20 : 0) +
      (ewalletOk ? 20 : 0) +
      (txPinOk ? 20 : 0) +
      (phoneOk ? 20 : 0) +
      (emailOk ? 20 : 0);

  const computedLevel =
    user?.securityLevel ??
    (computedScore >= 80 ? "High" : computedScore >= 40 ? "Medium" : "Low");

  const litBolts = Math.min(5, Math.floor(computedScore / 20));
  const ringRadius = 34;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc - (computedScore / 100) * ringCirc;

  const openOtpModal = (channel: "phone" | "email") => {
    if (IS_LIVE_API && !isAuthenticated) {
      router.push("/auth/login");
      return;
    }
    setOtpModalChannel(channel);
    setOtpTarget(
      channel === "phone" ? user?.phone ?? "" : user?.email ?? ""
    );
    setOtpCode("");
    setOtpSentMsg(null);
    setOtpError(null);
    setOtpCooldown(0);
  };

  const handleSendOtp = async () => {
    if (!otpModalChannel || otpCooldown > 0) return;
    setOtpError(null);
    setSendingOtp(true);
    try {
      const res = await sendVerificationCode({
        channel: otpModalChannel,
        target: otpTarget.trim() || undefined,
      });
      setOtpCooldown(res.resendCooldownSeconds ?? 60);
      setOtpSentMsg(
        res.devCode ? `${res.message} (Dev OTP: ${res.devCode})` : res.message
      );
      toast({
        title: "Verification Code Sent",
        description: res.devCode ? `Dev OTP: ${res.devCode}` : res.message,
        variant: "success",
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to send OTP. Please try again.";
      setOtpError(message);
      toast({
        title: "Could Not Send OTP",
        description: message,
        variant: "danger",
      });
    } finally {
      setSendingOtp(false);
    }
  };

  const handleConfirmOtp = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!otpModalChannel) return;
    setOtpError(null);
    setConfirmingOtp(true);
    try {
      const updated = await confirmVerificationCode({
        channel: otpModalChannel,
        code: otpCode.trim(),
      });
      setUser(updated);
      setOtpModalChannel(null);
      toast({
        title:
          otpModalChannel === "email"
            ? "Email Verified"
            : "Phone Number Verified",
        description: "Your security score has been updated.",
        variant: "success",
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Invalid verification code.";
      setOtpError(message);
      toast({
        title: "Verification Failed",
        description: message,
        variant: "danger",
      });
    } finally {
      setConfirmingOtp(false);
    }
  };

  const handleSaveLoginPassword = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    setPwError(null);
    if (newLoginPw.length < 6) {
      setPwError("নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।");
      return;
    }
    if (newLoginPw !== confirmLoginPw) {
      setPwError("নতুন পাসওয়ার্ড দুটি মেলেনি।");
      return;
    }
    setSavingPw(true);
    try {
      const res = await changeLoginPassword({
        currentPassword: curLoginPw,
        newPassword: newLoginPw,
        confirmPassword: confirmLoginPw,
      });
      setPwModalOpen(false);
      setCurLoginPw("");
      setNewLoginPw("");
      setConfirmLoginPw("");
      toast({ title: "পাসওয়ার্ড আপডেট হয়েছে", description: res.message, variant: "success" });
    } catch (err) {
      setPwError(
        err instanceof Error ? err.message : "পাসওয়ার্ড পরিবর্তন করা যায়নি।"
      );
    } finally {
      setSavingPw(false);
    }
  };

  const handleSaveTxPin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setTxPinError(null);
    if (newTxPin.trim().length < 4 || newTxPin.trim().length > 20) {
      setTxPinError("Transaction Password ৪-২০ অক্ষরের মধ্যে হতে হবে।");
      return;
    }
    if (newTxPin.trim() !== confirmTxPin.trim()) {
      setTxPinError("পাসওয়ার্ড দুটি মেলেনি।");
      return;
    }
    setSavingTxPin(true);
    try {
      await setWithdrawPassword({
        currentPassword: txPinOk ? curTxPin.trim() : undefined,
        newPassword: newTxPin.trim(),
        confirmPassword: confirmTxPin.trim(),
      });
      const updated = await getMe().catch(() => null);
      if (updated) setUser(updated);
      else if (user) setUser({ ...user, hasWithdrawPassword: true });
      setTxPinModalOpen(false);
      setCurTxPin("");
      setNewTxPin("");
      setConfirmTxPin("");
      toast({ title: "Transaction Password সংরক্ষিত হয়েছে", variant: "success" });
    } catch (err) {
      setTxPinError(
        err instanceof Error ? err.message : "সংরক্ষণ করা যায়নি।"
      );
    } finally {
      setSavingTxPin(false);
    }
  };

  const rows: Array<{
    title: string;
    subtitle: string;
    done: boolean;
    showEdit?: boolean;
    icon: React.ReactNode;
    href?: string;
    onClick?: () => void;
  }> = [
    {
      title: "Personal information",
      subtitle: "Complete personal information.",
      done: personalOk,
      showEdit: true,
      icon: <UserIcon className="h-6 w-6 text-[#60A5FA]" strokeWidth={1.8} />,
      href: "/account",
    },
    {
      title: "Link E-wallet",
      subtitle: "Link E-wallet for withdrawal.",
      done: ewalletOk,
      showEdit: true,
      icon: <Wallet className="h-6 w-6 text-slate-400" strokeWidth={1.8} />,
      href: "/withdraw",
    },
    {
      title: "Change login password",
      subtitle: "Recommended letter and number combination",
      done: true,
      showEdit: true,
      icon: <Lock className="h-6 w-6 text-[#A855F7]" strokeWidth={1.8} />,
      onClick: () => {
        setPwError(null);
        setPwModalOpen(true);
      },
    },
    {
      title: "Transaction Password",
      subtitle: "Set a fund password to improve the security of fund operations",
      done: txPinOk,
      showEdit: true,
      icon: <Shield className="h-6 w-6 text-[#3B82F6]" strokeWidth={1.8} />,
      onClick: () => {
        setTxPinError(null);
        setTxPinModalOpen(true);
      },
    },
    {
      title: "Phone verification",
      subtitle: "Phone verification",
      done: phoneOk,
      icon: <Smartphone className="h-6 w-6 text-[#A855F7]" strokeWidth={1.8} />,
      onClick: () => openOtpModal("phone"),
    },
    {
      title: "Email Verification",
      subtitle: "Email Verification",
      done: emailOk,
      icon: <MailCheck className="h-6 w-6 text-slate-400" strokeWidth={1.8} />,
      onClick: () => openOtpModal("email"),
    },
  ];

  return (
    <div className="min-h-[100dvh] bg-[#F5F7FA] pb-24 text-slate-900">
      <SubpageHeader title="Security Center" backHref="/profile" />

      <div className="mx-auto max-w-2xl space-y-4 p-3.5 sm:p-5">
        {/* Top Security Gauge Card */}
        <div className="flex items-center gap-4 rounded-2xl bg-white p-5 shadow-[0_4px_16px_rgba(15,23,42,0.06)]">
          <div className="relative flex h-20 w-20 shrink-0 items-center justify-center">
            <svg className="h-20 w-20 -rotate-90" viewBox="0 0 80 80" aria-hidden="true">
              <circle
                cx="40"
                cy="40"
                r={ringRadius}
                fill="none"
                stroke="#E5E7EB"
                strokeWidth="4"
              />
              <circle
                cx="40"
                cy="40"
                r={ringRadius}
                fill="none"
                stroke={
                  computedScore >= 80
                    ? "#10B981"
                    : computedScore >= 40
                      ? "#F59E0B"
                      : "#6366F1"
                }
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeDasharray={ringCirc}
                strokeDashoffset={ringOffset}
              />
            </svg>
            <span className="font-numeric absolute text-sm font-bold text-[#6366F1]">
              {computedScore}{" "}
              <span className="text-[10px] font-semibold">%</span>
            </span>
          </div>

          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-extrabold text-slate-800">
                Security Level: {computedLevel}
              </p>
              <div className="flex items-center gap-0.5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Zap
                    key={i}
                    className={cn(
                      "h-4 w-4",
                      i < litBolts
                        ? "fill-[#FACC15] text-[#F59E0B]"
                        : "fill-slate-300 text-slate-300"
                    )}
                    aria-hidden="true"
                  />
                ))}
              </div>
            </div>
            <p className="text-[11px] font-medium text-slate-500">
              {litBolts}/5 নিরাপত্তা ধাপ সম্পন্ন হয়েছে
            </p>
          </div>
        </div>

        <p
          className={cn(
            "px-2 text-center text-xs font-bold",
            computedScore >= 80 ? "text-emerald-700" : "text-[#DC2626]"
          )}
        >
          {computedScore >= 80
            ? "আপনার অ্যাকাউন্টের নিরাপত্তা স্তর শক্তিশালী ও সুরক্ষিত।"
            : `Your account security level is ${computedLevel}, Please improve your safety information`}
        </p>

        {/* 6 Interactive Verification Rows */}
        <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white shadow-sm">
          {rows.map((row) => {
            const inner = (
              <div className="flex w-full items-center gap-3.5 px-4 py-3.5 text-left transition-colors hover:bg-slate-50">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-50">
                  {row.icon}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-sm font-bold text-slate-800">
                      {row.title}
                    </span>
                    {row.done ? (
                      <CheckCircle2
                        className="h-4 w-4 shrink-0 fill-[#22C55E] text-white"
                        aria-hidden="true"
                      />
                    ) : (
                      <AlertCircle
                        className="h-4 w-4 shrink-0 fill-[#EF4444] text-white"
                        aria-hidden="true"
                      />
                    )}
                    {row.showEdit ? (
                      <PencilLine
                        className="h-3.5 w-3.5 shrink-0 text-slate-400"
                        aria-hidden="true"
                      />
                    ) : null}
                  </div>
                  <p className="mt-0.5 text-[11px] leading-snug text-slate-400">
                    {row.subtitle}
                  </p>
                </div>

                <ChevronRight
                  className="h-4 w-4 shrink-0 text-slate-400"
                  aria-hidden="true"
                />
              </div>
            );

            if (row.href) {
              return (
                <Link key={row.title} href={row.href} className="block">
                  {inner}
                </Link>
              );
            }

            return (
              <button
                key={row.title}
                type="button"
                onClick={row.onClick}
                className="block w-full"
              >
                {inner}
              </button>
            );
          })}
        </div>
      </div>

      {/* Change Login Password Modal */}
      <Modal
        open={pwModalOpen}
        onClose={() => setPwModalOpen(false)}
        title="লগইন পাসওয়ার্ড পরিবর্তন করুন"
      >
        <form onSubmit={handleSaveLoginPassword} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              বর্তমান পাসওয়ার্ড
            </label>
            <Input
              type="password"
              value={curLoginPw}
              onChange={(e) => setCurLoginPw(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              নতুন পাসওয়ার্ড
            </label>
            <Input
              type="password"
              value={newLoginPw}
              onChange={(e) => setNewLoginPw(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              নতুন পাসওয়ার্ড নিশ্চিত করুন
            </label>
            <Input
              type="password"
              value={confirmLoginPw}
              onChange={(e) => setConfirmLoginPw(e.target.value)}
              required
            />
          </div>
          {pwError ? (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {pwError}
            </p>
          ) : null}
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setPwModalOpen(false)}
            >
              বাতিল
            </Button>
            <Button type="submit" variant="primary" disabled={savingPw}>
              {savingPw ? "আপডেট হচ্ছে..." : "পরিবর্তন করুন"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Transaction Password Modal */}
      <Modal
        open={txPinModalOpen}
        onClose={() => setTxPinModalOpen(false)}
        title={
          txPinOk
            ? "Transaction Password পরিবর্তন করুন"
            : "Transaction Password সেট করুন"
        }
      >
        <form onSubmit={handleSaveTxPin} className="space-y-3">
          {txPinOk ? (
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                বর্তমান Transaction Password
              </label>
              <Input
                type="password"
                value={curTxPin}
                onChange={(e) => setCurTxPin(e.target.value)}
                required
              />
            </div>
          ) : null}
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              নতুন Transaction Password
            </label>
            <Input
              type="password"
              value={newTxPin}
              onChange={(e) => setNewTxPin(e.target.value)}
              placeholder="৪ থেকে ২০ অক্ষর"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              পাসওয়ার্ড নিশ্চিত করুন
            </label>
            <Input
              type="password"
              value={confirmTxPin}
              onChange={(e) => setConfirmTxPin(e.target.value)}
              required
            />
          </div>
          {txPinError ? (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {txPinError}
            </p>
          ) : null}
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setTxPinModalOpen(false)}
            >
              বাতিল
            </Button>
            <Button type="submit" variant="primary" disabled={savingTxPin}>
              {savingTxPin ? "সংরক্ষণ হচ্ছে..." : "সংরক্ষণ করুন"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Phone / Email OTP Modal */}
      <Modal
        open={otpModalChannel !== null}
        onClose={() => setOtpModalChannel(null)}
        title={
          otpModalChannel === "phone"
            ? "Phone Verification"
            : "Email Verification"
        }
      >
        <form onSubmit={handleConfirmOtp} className="space-y-3">
          <p className="text-xs text-slate-600">
            {otpModalChannel === "email"
              ? "Enter your email address to receive a 6-digit verification code via email. Verified emails can also be used for password recovery."
              : "Enter your Bangladesh mobile number to receive a 6-digit verification code."}
          </p>

          <div className="flex gap-2">
            <Input
              type={otpModalChannel === "email" ? "email" : "tel"}
              value={otpTarget}
              onChange={(e) => {
                setOtpTarget(e.target.value);
                if (otpError) setOtpError(null);
              }}
              placeholder={
                otpModalChannel === "email"
                  ? "you@example.com"
                  : "017XXXXXXXX"
              }
              required
            />
            <Button
              type="button"
              variant="outline"
              disabled={sendingOtp || otpCooldown > 0}
              onClick={() => void handleSendOtp()}
              className="shrink-0"
            >
              {sendingOtp
                ? "Sending..."
                : otpCooldown > 0
                  ? `${otpCooldown}s`
                  : "Send OTP"}
            </Button>
          </div>

          {otpSentMsg ? (
            <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-900">
              {otpSentMsg}
            </p>
          ) : null}

          {otpError ? (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {otpError}
            </p>
          ) : null}

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              6-Digit OTP Code
            </label>
            <Input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={otpCode}
              onChange={(e) => {
                setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6));
                if (otpError) setOtpError(null);
              }}
              placeholder="Enter 6-digit code"
              required
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOtpModalChannel(null)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={confirmingOtp}>
              {confirmingOtp ? "Verifying..." : "Verify"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
