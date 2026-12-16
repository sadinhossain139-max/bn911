"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  CreditCard,
  Facebook,
  Loader2,
  Mail,
  MessageCircle,
  Send,
  Smartphone,
  UserCheck,
  UserPen,
} from "lucide-react";

import { SubpageHeader } from "@/components/layout/SubpageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import {
  IS_LIVE_API,
  confirmVerificationCode,
  getMe,
  sendVerificationCode,
  updateProfile,
} from "@/lib/api";
import { useAppStore } from "@/store/useAppStore";

function formatLocalDisplay(phone?: string | null): string {
  if (!phone) return "";
  if (phone.startsWith("+880")) return `0${phone.slice(4)}`;
  return phone;
}

export default function MyAccountPage() {
  const router = useRouter();
  const user = useAppStore((s) => s.user);
  const setUser = useAppStore((s) => s.setUser);
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);

  const [withdrawerName, setWithdrawerName] = React.useState("");
  const [displayName, setDisplayName] = React.useState("");
  const [facebookId, setFacebookId] = React.useState("");
  const [googleAccount, setGoogleAccount] = React.useState("");
  const [whatsappNumber, setWhatsappNumber] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");

  const [saving, setSaving] = React.useState(false);
  const [otpChannel, setOtpChannel] = React.useState<"email" | "phone" | null>(
    null
  );
  const [otpCode, setOtpCode] = React.useState("");
  const [otpHint, setOtpHint] = React.useState<string | null>(null);
  const [sendingOtp, setSendingOtp] = React.useState<"email" | "phone" | null>(
    null
  );
  const [confirmingOtp, setConfirmingOtp] = React.useState(false);

  React.useEffect(() => {
    if (!user) return;
    setWithdrawerName(user.withdrawerName ?? "");
    setDisplayName(user.displayName ?? "");
    setFacebookId(user.facebookId ?? "");
    setGoogleAccount(user.googleAccount ?? "");
    setWhatsappNumber(user.whatsappNumber ?? "");
    setEmail(user.email ?? "");
    setPhone(formatLocalDisplay(user.phone));
  }, [user]);

  const handleSendOtp = async (channel: "email" | "phone") => {
    if (IS_LIVE_API && !isAuthenticated) {
      router.push("/auth/login");
      return;
    }
    const target = channel === "email" ? email.trim() : phone.trim();
    if (!target) {
      toast({
        title: channel === "email" ? "ইমেইল লিখুন" : "মোবাইল নম্বর লিখুন",
        variant: "danger",
      });
      return;
    }
    setSendingOtp(channel);
    setOtpHint(null);
    try {
      const res = await sendVerificationCode({ channel, target });
      setOtpChannel(channel);
      setOtpCode("");
      setOtpHint(
        res.devCode
          ? `${res.message} (কোড: ${res.devCode})`
          : res.message
      );
      toast({
        title: "ভেরিফিকেশন কোড পাঠানো হয়েছে",
        description: res.devCode
          ? `আপনার OTP কোড: ${res.devCode}`
          : res.message,
        variant: "success",
      });
    } catch (err) {
      toast({
        title: "কোড পাঠানো যায়নি",
        description: err instanceof Error ? err.message : "আবার চেষ্টা করুন।",
        variant: "danger",
      });
    } finally {
      setSendingOtp(null);
    }
  };

  const handleConfirmOtp = async () => {
    if (!otpChannel || otpCode.trim().length < 4) return;
    setConfirmingOtp(true);
    try {
      const updated = await confirmVerificationCode({
        channel: otpChannel,
        code: otpCode.trim(),
      });
      setUser(updated);
      setOtpChannel(null);
      setOtpCode("");
      setOtpHint(null);
      toast({
        title: "ভেরিফিকেশন সম্পন্ন!",
        description:
          otpChannel === "phone"
            ? "মোবাইল নম্বর ভেরিফায়েড হয়েছে।"
            : "ইমেইল অ্যাড্রেস ভেরিফায়েড হয়েছে।",
        variant: "success",
      });
    } catch (err) {
      toast({
        title: "কোড যাচাই ব্যর্থ",
        description: err instanceof Error ? err.message : "সঠিক কোড লিখুন।",
        variant: "danger",
      });
    } finally {
      setConfirmingOtp(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (IS_LIVE_API && !isAuthenticated) {
      router.push("/auth/login");
      return;
    }
    setSaving(true);
    try {
      const updated = await updateProfile({
        withdrawerName: withdrawerName.trim(),
        displayName: displayName.trim() || undefined,
        facebookId: facebookId.trim(),
        googleAccount: googleAccount.trim(),
        whatsappNumber: whatsappNumber.trim(),
        email: email.trim() || undefined,
        phone: phone.trim() || undefined,
      });
      setUser(updated);
      const refreshed = await getMe().catch(() => null);
      if (refreshed) setUser(refreshed);
      toast({
        title: "অ্যাকাউন্ট তথ্য সংরক্ষিত হয়েছে",
        variant: "success",
      });
    } catch (err) {
      toast({
        title: "আপডেট ব্যর্থ",
        description:
          err instanceof Error ? err.message : "তথ্য সংরক্ষণ করা যায়নি।",
        variant: "danger",
      });
    } finally {
      setSaving(false);
    }
  };

  const usernameLabel = user
    ? formatLocalDisplay(user.phone) || user.username
    : "Guest";

  return (
    <div className="min-h-[100dvh] bg-white pb-24 text-slate-900">
      <SubpageHeader title="My Account" backHref="/profile" />

      <div className="mx-auto max-w-2xl p-4">
        <p className="mb-4 text-sm font-semibold text-slate-800">
          Username: <span className="font-numeric font-bold">{usernameLabel}</span>
        </p>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {/* Withdrawer Name */}
          <div className="space-y-1.5">
            <div className="flex h-12 items-center gap-3 rounded-lg bg-[#F3F4F6] px-3.5">
              <CreditCard className="h-5 w-5 shrink-0 text-slate-400" aria-hidden="true" />
              <input
                type="text"
                value={withdrawerName}
                onChange={(e) => setWithdrawerName(e.target.value)}
                placeholder="Please fill in Withdrawer Name"
                className="w-full bg-transparent text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
              />
            </div>
            <p className="text-xs font-semibold leading-snug text-[#DC2626]">
              Please ensure your name matches your withdrawal information to avoid
              withdrawal failure.
            </p>
          </div>

          {/* Nickname */}
          <div className="flex h-12 items-center gap-3 rounded-lg bg-[#F3F4F6] px-3.5">
            <UserPen className="h-5 w-5 shrink-0 text-slate-400" aria-hidden="true" />
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Please fill in Nickname"
              className="w-full bg-transparent text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
            />
          </div>

          {/* Facebook ID */}
          <div className="flex h-12 items-center gap-3 rounded-lg bg-[#F3F4F6] px-3.5">
            <Facebook className="h-5 w-5 shrink-0 text-slate-400" aria-hidden="true" />
            <input
              type="text"
              value={facebookId}
              onChange={(e) => setFacebookId(e.target.value)}
              placeholder="Please fill in Facebook ID"
              className="w-full bg-transparent text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
            />
          </div>

          {/* Google */}
          <div className="flex h-12 items-center gap-3 rounded-lg bg-[#F3F4F6] px-3.5">
            <UserCheck className="h-5 w-5 shrink-0 text-slate-400" aria-hidden="true" />
            <input
              type="text"
              value={googleAccount}
              onChange={(e) => setGoogleAccount(e.target.value)}
              placeholder="Please fill in Google"
              className="w-full bg-transparent text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
            />
          </div>

          {/* WhatsApp */}
          <div className="flex h-12 items-center gap-3 rounded-lg bg-[#F3F4F6] px-3.5">
            <MessageCircle className="h-5 w-5 shrink-0 text-slate-400" aria-hidden="true" />
            <input
              type="text"
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value)}
              placeholder="Please fill in WhatsApp"
              className="w-full bg-transparent text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
            />
          </div>

          {/* Mailbox + Send Verify */}
          <div className="grid grid-cols-[1fr_auto] items-center gap-2.5">
            <div className="flex h-12 items-center gap-3 rounded-lg bg-[#F3F4F6] px-3.5">
              <Mail className="h-5 w-5 shrink-0 text-slate-400" aria-hidden="true" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Mailbox"
                className="w-full bg-transparent text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
              />
              {user?.emailVerified && email.toLowerCase() === (user.email ?? "").toLowerCase() ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
              ) : null}
            </div>

            <button
              type="button"
              disabled={sendingOtp !== null}
              onClick={() => void handleSendOtp("email")}
              className="inline-flex h-12 min-w-[96px] items-center justify-center rounded-lg bg-[#2D8CF0] px-4 text-sm font-bold text-white shadow-sm transition-opacity hover:opacity-95 disabled:opacity-60"
            >
              {sendingOtp === "email" ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                "Send"
              )}
            </button>
          </div>

          {otpChannel === "email" ? (
            <div className="space-y-2 rounded-xl border border-blue-200 bg-blue-50/80 p-3">
              {otpHint ? (
                <p className="text-xs font-medium text-blue-900">{otpHint}</p>
              ) : null}
              <div className="flex items-center gap-2">
                <Input
                  type="text"
                  inputMode="numeric"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="৬ ডিজিটের OTP কোড লিখুন"
                  className="h-10 bg-white"
                />
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  disabled={confirmingOtp}
                  onClick={() => void handleConfirmOtp()}
                >
                  {confirmingOtp ? "..." : "Verify"}
                </Button>
              </div>
            </div>
          ) : null}

          {/* Mobile number + Send Verify */}
          <div className="grid grid-cols-[1fr_auto] items-center gap-2.5">
            <div className="flex h-12 items-center gap-3 rounded-lg bg-[#F3F4F6] px-3.5">
              <Smartphone className="h-5 w-5 shrink-0 text-slate-400" aria-hidden="true" />
              <input
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Mobile number"
                className="font-numeric w-full bg-transparent text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
              />
              {user?.phoneVerified && phone === formatLocalDisplay(user.phone) ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
              ) : null}
            </div>

            <button
              type="button"
              disabled={sendingOtp !== null}
              onClick={() => void handleSendOtp("phone")}
              className="inline-flex h-12 min-w-[96px] items-center justify-center rounded-lg bg-[#2D8CF0] px-4 text-sm font-bold text-white shadow-sm transition-opacity hover:opacity-95 disabled:opacity-60"
            >
              {sendingOtp === "phone" ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                "Send"
              )}
            </button>
          </div>

          {otpChannel === "phone" ? (
            <div className="space-y-2 rounded-xl border border-blue-200 bg-blue-50/80 p-3">
              {otpHint ? (
                <p className="text-xs font-medium text-blue-900">{otpHint}</p>
              ) : null}
              <div className="flex items-center gap-2">
                <Input
                  type="text"
                  inputMode="numeric"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="৬ ডিজিটের OTP কোড লিখুন"
                  className="h-10 bg-white"
                />
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  disabled={confirmingOtp}
                  onClick={() => void handleConfirmOtp()}
                >
                  {confirmingOtp ? "..." : "Verify"}
                </Button>
              </div>
            </div>
          ) : null}

          <div className="space-y-1 pt-2">
            <p className="text-sm font-semibold text-[#2D8CF0]">
              We care about your privacy
            </p>
            <p className="text-xs text-slate-500">
              All user data is encrypted to protect your privacy.
            </p>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#EF4444] text-sm font-bold text-white shadow-sm transition-opacity hover:opacity-95 disabled:opacity-60"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Saving...
              </>
            ) : (
              <>
                <Send className="h-4 w-4" aria-hidden="true" />
                Submit
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
