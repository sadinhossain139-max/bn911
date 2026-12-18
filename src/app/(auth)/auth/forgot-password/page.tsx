"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
} from "lucide-react";

import { AssetImage } from "@/components/common/AssetImage";
import { toast } from "@/components/ui/toast";
import {
  forgotPasswordReset,
  forgotPasswordSend,
  forgotPasswordVerify,
} from "@/lib/api";
import { CUSTOM_ASSETS } from "@/lib/custom-assets";

type ResetStep = "request" | "verify" | "reset";

export default function ForgotPasswordPage() {
  const router = useRouter();

  const [step, setStep] = React.useState<ResetStep>("request");
  const [identifier, setIdentifier] = React.useState("");
  const [maskedEmail, setMaskedEmail] = React.useState("");
  const [devCodeHint, setDevCodeHint] = React.useState<string | null>(null);
  const [otpCode, setOtpCode] = React.useState("");
  const [resetToken, setResetToken] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [showNewPassword, setShowNewPassword] = React.useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = React.useState(false);
  const [cooldown, setCooldown] = React.useState(0);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const handleSendOtp = async (event?: React.FormEvent<HTMLFormElement>) => {
    if (event) event.preventDefault();
    setErrorMsg(null);
    const trimmed = identifier.trim();
    if (!trimmed) {
      setErrorMsg("Please enter your registered email, phone number, or username.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await forgotPasswordSend(trimmed);
      setMaskedEmail(res.emailMasked);
      setDevCodeHint(res.devCode ?? null);
      setCooldown(res.resendCooldownSeconds || 60);
      setStep("verify");
      toast({
        title: "Verification Code Sent",
        description: res.devCode
          ? `${res.message} (Dev OTP: ${res.devCode})`
          : res.message,
        variant: "success",
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Unable to send verification code. Please try again.";
      setErrorMsg(message);
      toast({
        title: "Could Not Send OTP",
        description: message,
        variant: "danger",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMsg(null);
    const cleanCode = otpCode.trim();
    if (cleanCode.length < 4) {
      setErrorMsg("Please enter the 6-digit verification code sent to your email.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await forgotPasswordVerify({
        identifier: identifier.trim(),
        code: cleanCode,
      });
      setResetToken(res.resetToken);
      setStep("reset");
      toast({
        title: "Code Verified",
        description: "Set your new BN911 login password below.",
        variant: "success",
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Invalid or expired verification code.";
      setErrorMsg(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    setErrorMsg(null);
    if (newPassword.length < 6) {
      setErrorMsg("New password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await forgotPasswordReset({
        resetToken,
        newPassword,
        confirmPassword,
      });
      toast({
        title: "Password Reset Complete",
        description: res.message,
        variant: "success",
      });
      router.push("/auth/login");
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Unable to reset password. Please try again.";
      setErrorMsg(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full space-y-6">
      {/* Brand Wordmark + Title */}
      <div className="flex flex-col items-center text-center">
        <div className="flex items-center gap-2.5">
          <span className="bn-logo-glow flex h-11 w-11 items-center justify-center overflow-hidden rounded-xl border border-[#F5C42E]/70 bg-[#042826] shadow-lg">
            <AssetImage
              src={CUSTOM_ASSETS.SITE_LOGO}
              alt="BN911"
              width={44}
              height={44}
              eager
              className="h-full w-full object-cover"
              fallback={
                <span className="font-display text-sm font-black text-[#F5C42E]">
                  BN
                </span>
              }
            />
          </span>
          <span className="font-display text-3xl font-black tracking-tight text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.5)]">
            <span className="bg-gradient-to-b from-[#FFE680] via-[#F5C42E] to-[#D97706] bg-clip-text text-transparent">
              BN911
            </span>
            <span className="ml-1.5 text-lg font-extrabold text-[#2EE6B8]">
              VIP
            </span>
          </span>
        </div>

        <h1 className="mt-5 font-display text-2xl font-black tracking-wide text-[#F5C42E]">
          Reset Password
        </h1>
        <p className="mt-2 max-w-xs text-xs font-medium leading-relaxed text-white/85">
          {step === "request"
            ? "Enter your email, phone number, or username. We will send a 6-digit OTP to your linked email."
            : step === "verify"
              ? `Enter the 6-digit OTP sent to ${maskedEmail}.`
              : "Choose a strong new password for your BN911 account."}
        </p>

        {/* 3-Step Indicator */}
        <div className="mt-4 flex items-center gap-2 text-[11px] font-bold">
          <span
            className={
              step === "request"
                ? "rounded-full bg-[#F5C42E] px-2.5 py-0.5 text-[#053835]"
                : "rounded-full bg-[#0A4A46] px-2.5 py-0.5 text-[#2EE6B8]"
            }
          >
            1. Account
          </span>
          <span className="text-white/40">&rarr;</span>
          <span
            className={
              step === "verify"
                ? "rounded-full bg-[#F5C42E] px-2.5 py-0.5 text-[#053835]"
                : step === "reset"
                  ? "rounded-full bg-[#0A4A46] px-2.5 py-0.5 text-[#2EE6B8]"
                  : "rounded-full bg-white/10 px-2.5 py-0.5 text-white/60"
            }
          >
            2. Verify OTP
          </span>
          <span className="text-white/40">&rarr;</span>
          <span
            className={
              step === "reset"
                ? "rounded-full bg-[#F5C42E] px-2.5 py-0.5 text-[#053835]"
                : "rounded-full bg-white/10 px-2.5 py-0.5 text-white/60"
            }
          >
            3. New Password
          </span>
        </div>
      </div>

      {errorMsg ? (
        <div
          role="alert"
          className="rounded-xl border border-rose-400/50 bg-rose-950/60 px-3.5 py-2.5 text-xs font-medium text-rose-200"
        >
          {errorMsg}
        </div>
      ) : null}

      {/* Step 1: Request OTP */}
      {step === "request" ? (
        <form onSubmit={handleSendOtp} noValidate className="space-y-4">
          <div className="relative flex h-12 items-center rounded-xl border border-[#156460] bg-[#032425]/85 px-3.5 shadow-inner backdrop-blur-sm focus-within:border-[#2EE6B8]">
            <Mail
              className="mr-3 h-4 w-4 shrink-0 text-[#2EE6B8]"
              aria-hidden="true"
            />
            <input
              id="forgot-identifier"
              name="identifier"
              type="text"
              autoComplete="username"
              placeholder="Email, phone number, or username"
              value={identifier}
              onChange={(e) => {
                setIdentifier(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              className="h-full w-full bg-transparent text-sm font-semibold text-white placeholder:text-[#4AD7C2]/80 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#FFF2A6]/80 bg-gradient-to-b from-[#FFE159] via-[#F7BE26] to-[#E59E0B] text-base font-extrabold text-[#8A3B00] shadow-[0_8px_22px_rgba(245,184,46,0.35)] transition-transform hover:brightness-105 active:scale-[0.98] disabled:opacity-65"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Sending OTP...</span>
              </>
            ) : (
              <span>Send Verification Code</span>
            )}
          </button>
        </form>
      ) : null}

      {/* Step 2: Verify OTP */}
      {step === "verify" ? (
        <form onSubmit={handleVerifyOtp} noValidate className="space-y-4">
          {devCodeHint ? (
            <div className="rounded-xl border border-[#2EE6B8]/40 bg-[#053633]/80 px-3.5 py-2.5 text-xs font-medium text-[#A7F3D0]">
              Dev preview code:{" "}
              <span className="font-mono font-extrabold text-[#F5C42E]">
                {devCodeHint}
              </span>
            </div>
          ) : null}

          <div className="relative flex h-12 items-center rounded-xl border border-[#156460] bg-[#032425]/85 px-3.5 shadow-inner backdrop-blur-sm focus-within:border-[#2EE6B8]">
            <ShieldCheck
              className="mr-3 h-4 w-4 shrink-0 text-[#2EE6B8]"
              aria-hidden="true"
            />
            <input
              id="forgot-otp"
              name="otpCode"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="Enter 6-digit OTP"
              value={otpCode}
              onChange={(e) => {
                setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6));
                if (errorMsg) setErrorMsg(null);
              }}
              className="font-numeric h-full w-full bg-transparent text-base font-bold tracking-[0.25em] text-white placeholder:tracking-normal placeholder:font-semibold placeholder:text-[#4AD7C2]/80 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#FFF2A6]/80 bg-gradient-to-b from-[#FFE159] via-[#F7BE26] to-[#E59E0B] text-base font-extrabold text-[#8A3B00] shadow-[0_8px_22px_rgba(245,184,46,0.35)] transition-transform hover:brightness-105 active:scale-[0.98] disabled:opacity-65"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Verifying...</span>
              </>
            ) : (
              <span>Verify OTP</span>
            )}
          </button>

          <div className="flex items-center justify-between text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setStep("request");
                setOtpCode("");
                setErrorMsg(null);
              }}
              className="text-[#7CE5D5] hover:text-white"
            >
              Change account
            </button>
            <button
              type="button"
              disabled={cooldown > 0 || submitting}
              onClick={() => void handleSendOtp()}
              className="text-[#F5C42E] transition-opacity hover:text-[#FFE066] disabled:opacity-50"
            >
              {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend OTP"}
            </button>
          </div>
        </form>
      ) : null}

      {/* Step 3: Set New Password */}
      {step === "reset" ? (
        <form onSubmit={handleResetPassword} noValidate className="space-y-3.5">
          <div className="flex items-center gap-2 rounded-xl border border-emerald-400/35 bg-emerald-950/50 px-3.5 py-2 text-xs font-semibold text-emerald-200">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
            <span>Email OTP verified for {maskedEmail}</span>
          </div>

          <div className="relative flex h-12 items-center rounded-xl border border-[#156460] bg-[#032425]/85 px-3.5 shadow-inner backdrop-blur-sm focus-within:border-[#2EE6B8]">
            <Lock
              className="mr-3 h-4 w-4 shrink-0 text-[#2EE6B8]"
              aria-hidden="true"
            />
            <input
              id="forgot-new-password"
              name="newPassword"
              type={showNewPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="New password (min 6 characters)"
              value={newPassword}
              onChange={(e) => {
                setNewPassword(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              className="h-full w-full bg-transparent pr-9 text-sm font-semibold text-white placeholder:text-[#4AD7C2]/80 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowNewPassword((prev) => !prev)}
              aria-label={showNewPassword ? "Hide password" : "Show password"}
              className="absolute right-2.5 inline-flex h-8 w-8 items-center justify-center rounded-full text-[#2EE6B8] hover:bg-white/10"
            >
              {showNewPassword ? (
                <Eye className="h-4 w-4" aria-hidden="true" />
              ) : (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>

          <div className="relative flex h-12 items-center rounded-xl border border-[#156460] bg-[#032425]/85 px-3.5 shadow-inner backdrop-blur-sm focus-within:border-[#2EE6B8]">
            <KeyRound
              className="mr-3 h-4 w-4 shrink-0 text-[#2EE6B8]"
              aria-hidden="true"
            />
            <input
              id="forgot-confirm-password"
              name="confirmPassword"
              type={showConfirmPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Confirm new password"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              className="h-full w-full bg-transparent pr-9 text-sm font-semibold text-white placeholder:text-[#4AD7C2]/80 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              aria-label={
                showConfirmPassword ? "Hide password" : "Show password"
              }
              className="absolute right-2.5 inline-flex h-8 w-8 items-center justify-center rounded-full text-[#2EE6B8] hover:bg-white/10"
            >
              {showConfirmPassword ? (
                <Eye className="h-4 w-4" aria-hidden="true" />
              ) : (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-1 flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#FFF2A6]/80 bg-gradient-to-b from-[#FFE159] via-[#F7BE26] to-[#E59E0B] text-base font-extrabold text-[#8A3B00] shadow-[0_8px_22px_rgba(245,184,46,0.35)] transition-transform hover:brightness-105 active:scale-[0.98] disabled:opacity-65"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Updating Password...</span>
              </>
            ) : (
              <span>Save New Password</span>
            )}
          </button>
        </form>
      ) : null}

      {/* Back to Login */}
      <div className="pt-1 text-center">
        <Link
          href="/auth/login"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#2EE6B8] transition-colors hover:text-[#5EEAD4]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Login</span>
        </Link>
      </div>
    </div>
  );
}
