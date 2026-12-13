"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Loader2, Users, Wallet } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { IS_LIVE_API, register } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";

interface RegisterErrors {
  username?: string;
  email?: string;
  phone?: string;
  password?: string;
  confirmPassword?: string;
  ageConfirmed?: string;
  termsAccepted?: string;
}

interface PasswordStrength {
  score: 0 | 1 | 2 | 3 | 4;
  label: "Weak" | "Fair" | "Good" | "Strong";
  barClass: string;
  textClass: string;
}

function getPasswordStrength(password: string): PasswordStrength {
  let score = 0;
  if (password.length >= 6) score += 1;
  if (password.length >= 10) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 1) {
    return {
      score: password.length === 0 ? 0 : 1,
      label: "Weak",
      barClass: "bg-danger",
      textClass: "text-danger",
    };
  }
  if (score === 2) {
    return {
      score: 2,
      label: "Fair",
      barClass: "bg-gold",
      textClass: "text-gold",
    };
  }
  if (score === 3) {
    return {
      score: 3,
      label: "Good",
      barClass: "bg-primary",
      textClass: "text-primary",
    };
  }
  return {
    score: 4,
    label: "Strong",
    barClass: "bg-success",
    textClass: "text-success",
  };
}

function RegisterFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const signIn = useAppStore((state) => state.signIn);
  const setUser = useAppStore((state) => state.setUser);
  const syncBalanceFromServer = useAppStore(
    (state) => state.syncBalanceFromServer
  );

  const [username, setUsername] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [referralCode, setReferralCode] = React.useState(
    () => (searchParams.get("ref") ?? "").trim().toUpperCase()
  );
  const [showPassword, setShowPassword] = React.useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = React.useState(false);
  const [ageConfirmed, setAgeConfirmed] = React.useState(false);
  const [termsAccepted, setTermsAccepted] = React.useState(false);
  const [errors, setErrors] = React.useState<RegisterErrors>({});
  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => {
    const refParam = (searchParams.get("ref") ?? "").trim().toUpperCase();
    if (refParam) {
      setReferralCode(refParam);
    }
  }, [searchParams]);

  const strength = React.useMemo(
    () => getPasswordStrength(password),
    [password]
  );

  const clearError = (field: keyof RegisterErrors) => {
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const nextErrors: RegisterErrors = {};
    const cleanUsername = username.trim();
    const cleanEmail = email.trim();
    const cleanPhone = phone.replace(/[\s-]/g, "");

    if (!/^[a-zA-Z0-9_]{3,20}$/.test(cleanUsername)) {
      nextErrors.username =
        "Username must be 3–20 characters using letters, numbers, or underscores.";
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      nextErrors.email = "Enter a valid email address.";
    }

    if (!/^0?1[3-9]\d{8}$/.test(cleanPhone)) {
      nextErrors.phone =
        "Enter a valid Bangladesh mobile number (e.g. 01712345678).";
    }

    if (password.length < 6) {
      nextErrors.password = "Password must be at least 6 characters.";
    }

    if (confirmPassword !== password) {
      nextErrors.confirmPassword = "Passwords do not match.";
    }

    if (!ageConfirmed) {
      nextErrors.ageConfirmed =
        "You must confirm you are at least 18 years old to register.";
    }

    if (!termsAccepted) {
      nextErrors.termsAccepted =
        "You must agree to the Terms of Service and Responsible Gaming policy.";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    const localDigits = cleanPhone.startsWith("0")
      ? cleanPhone.slice(1)
      : cleanPhone;

    if (IS_LIVE_API) {
      try {
        const profile = await register({
          username: cleanUsername,
          email: cleanEmail,
          phone: `0${localDigits}`,
          password,
          isAgeVerified: ageConfirmed,
          acceptedTerms: termsAccepted,
          referralCode: referralCode.trim().toUpperCase() || undefined,
        });
        if (profile) {
          setUser(profile);
          void syncBalanceFromServer();
        }
        toast({
          title: "Account created on BN911",
          description:
            "Welcome aboard! Your BDT seamless wallet is active. Complete KYC before withdrawing.",
          variant: "success",
        });
        router.push("/");
      } catch (err) {
        toast({
          title: "Registration failed",
          description:
            err instanceof Error
              ? err.message
              : "Could not create your account. Please try again.",
          variant: "danger",
        });
      } finally {
        setSubmitting(false);
      }
      return;
    }

    await new Promise((resolve) => setTimeout(resolve, 500));

    signIn({
      username: cleanUsername,
      displayName: cleanUsername,
      email: cleanEmail,
      phone: `+880 ${localDigits.slice(0, 4)}-${localDigits.slice(4)}`,
      isAgeVerified: true,
      kycStatus: "unverified",
    });

    toast({
      title: "Account created on BN911",
      description:
        "Welcome aboard! Your BDT seamless wallet is active. Complete KYC before withdrawing.",
      variant: "success",
    });

    setSubmitting(false);
    router.push("/");
  };

  return (
    <Card glow className="shadow-xl shadow-slate-900/10">
      <CardHeader className="space-y-1.5 pb-4">
        <CardTitle className="text-2xl">Create your BN911 account</CardTitle>
        <CardDescription>
          Join in under a minute with a verified 18+ player profile.
        </CardDescription>
      </CardHeader>

      <CardContent>
        {/* Single-currency BDT transparency notice */}
        <div className="mb-5 flex items-start gap-2.5 rounded-btn border border-primary/25 bg-primary/10 px-3 py-2.5 text-xs text-foreground">
          <Wallet
            className="mt-0.5 h-4 w-4 shrink-0 text-primary"
            aria-hidden="true"
          />
          <span>
            Account currency:{" "}
            <strong className="font-numeric text-primary">BDT (৳)</strong> —
            Seamless wallet synced with BN911 server.
          </span>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {/* Username */}
          <div className="space-y-1.5">
            <label
              htmlFor="reg-username"
              className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground"
            >
              Username
            </label>
            <Input
              id="reg-username"
              name="username"
              type="text"
              autoComplete="username"
              placeholder="e.g. tanvir_911"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                clearError("username");
              }}
              error={Boolean(errors.username)}
              aria-describedby={
                errors.username ? "reg-username-error" : undefined
              }
            />
            {errors.username ? (
              <p
                id="reg-username-error"
                role="alert"
                className="text-xs text-danger"
              >
                {errors.username}
              </p>
            ) : null}
          </div>

          {/* Email */}
          <div className="space-y-1.5">
            <label
              htmlFor="reg-email"
              className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground"
            >
              Email Address
            </label>
            <Input
              id="reg-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                clearError("email");
              }}
              error={Boolean(errors.email)}
              aria-describedby={errors.email ? "reg-email-error" : undefined}
            />
            {errors.email ? (
              <p
                id="reg-email-error"
                role="alert"
                className="text-xs text-danger"
              >
                {errors.email}
              </p>
            ) : null}
          </div>

          {/* Bangladesh Mobile */}
          <div className="space-y-1.5">
            <label
              htmlFor="reg-phone"
              className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground"
            >
              Bangladesh Mobile Number
            </label>
            <div className="flex items-stretch">
              <span
                aria-hidden="true"
                className="font-numeric inline-flex items-center rounded-l-btn border border-r-0 border-border bg-card px-3 text-xs font-semibold text-muted-foreground"
              >
                +880
              </span>
              <Input
                id="reg-phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                placeholder="01712345678"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  clearError("phone");
                }}
                error={Boolean(errors.phone)}
                aria-describedby={errors.phone ? "reg-phone-error" : undefined}
                className="rounded-l-none"
              />
            </div>
            {errors.phone ? (
              <p
                id="reg-phone-error"
                role="alert"
                className="text-xs text-danger"
              >
                {errors.phone}
              </p>
            ) : null}
          </div>

          {/* Password + 4-bar strength meter */}
          <div className="space-y-1.5">
            <label
              htmlFor="reg-password"
              className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground"
            >
              Password
            </label>
            <div className="relative">
              <Input
                id="reg-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="At least 6 characters"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  clearError("password");
                }}
                error={Boolean(errors.password)}
                aria-describedby={
                  errors.password
                    ? "reg-password-error"
                    : "reg-password-strength"
                }
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="absolute right-2.5 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-card hover:text-foreground"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>

            {password.length > 0 ? (
              <div id="reg-password-strength" className="space-y-1 pt-1">
                <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
                  {[1, 2, 3, 4].map((bar) => (
                    <div
                      key={bar}
                      className={cn(
                        "h-1 rounded-full transition-colors",
                        bar <= strength.score
                          ? strength.barClass
                          : "bg-border/80"
                      )}
                    />
                  ))}
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Password strength:{" "}
                  <span className={cn("font-semibold", strength.textClass)}>
                    {strength.label}
                  </span>
                </p>
              </div>
            ) : null}

            {errors.password ? (
              <p
                id="reg-password-error"
                role="alert"
                className="text-xs text-danger"
              >
                {errors.password}
              </p>
            ) : null}
          </div>

          {/* Confirm Password */}
          <div className="space-y-1.5">
            <label
              htmlFor="reg-confirm-password"
              className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground"
            >
              Confirm Password
            </label>
            <div className="relative">
              <Input
                id="reg-confirm-password"
                name="confirmPassword"
                type={showConfirmPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Re-enter your password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  clearError("confirmPassword");
                }}
                error={Boolean(errors.confirmPassword)}
                aria-describedby={
                  errors.confirmPassword ? "reg-confirm-error" : undefined
                }
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                aria-label={
                  showConfirmPassword
                    ? "Hide confirm password"
                    : "Show confirm password"
                }
                aria-pressed={showConfirmPassword}
                className="absolute right-2.5 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-card hover:text-foreground"
              >
                {showConfirmPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {errors.confirmPassword ? (
              <p
                id="reg-confirm-error"
                role="alert"
                className="text-xs text-danger"
              >
                {errors.confirmPassword}
              </p>
            ) : null}
          </div>

          {/* Optional Referral Code (auto-filled from ?ref=CODE) */}
          <div className="space-y-1.5">
            <label
              htmlFor="reg-referral"
              className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground"
            >
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              Referral Code (Optional)
            </label>
            <Input
              id="reg-referral"
              name="referralCode"
              type="text"
              placeholder="e.g. BN7K9P2M"
              value={referralCode}
              onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
              maxLength={16}
              className="font-numeric uppercase"
            />
          </div>

          {/* Mandatory 18+ & Terms checkboxes */}
          <div className="space-y-3 rounded-btn border border-border bg-secondary/60 p-3.5">
            <div className="space-y-1">
              <div className="flex items-start gap-2.5">
                <input
                  id="reg-age-18"
                  type="checkbox"
                  checked={ageConfirmed}
                  onChange={(e) => {
                    setAgeConfirmed(e.target.checked);
                    clearError("ageConfirmed");
                  }}
                  aria-invalid={Boolean(errors.ageConfirmed) || undefined}
                  aria-describedby={
                    errors.ageConfirmed ? "reg-age-error" : undefined
                  }
                  className="mt-0.5 h-4 w-4 shrink-0 rounded border-border accent-emerald-600"
                />
                <label
                  htmlFor="reg-age-18"
                  className="text-xs leading-relaxed text-foreground select-none"
                >
                  <Badge
                    variant="danger"
                    className="font-numeric mr-1.5 px-1.5 py-0 text-[10px] font-bold"
                  >
                    18+
                  </Badge>
                  I confirm that I am at least 18 years old and legally
                  permitted to play.
                </label>
              </div>
              {errors.ageConfirmed ? (
                <p
                  id="reg-age-error"
                  role="alert"
                  className="pl-6 text-xs text-danger"
                >
                  {errors.ageConfirmed}
                </p>
              ) : null}
            </div>

            <div className="space-y-1">
              <div className="flex items-start gap-2.5">
                <input
                  id="reg-terms"
                  type="checkbox"
                  checked={termsAccepted}
                  onChange={(e) => {
                    setTermsAccepted(e.target.checked);
                    clearError("termsAccepted");
                  }}
                  aria-invalid={Boolean(errors.termsAccepted) || undefined}
                  aria-describedby={
                    errors.termsAccepted ? "reg-terms-error" : undefined
                  }
                  className="mt-0.5 h-4 w-4 shrink-0 rounded border-border accent-emerald-600"
                />
                <label
                  htmlFor="reg-terms"
                  className="text-xs leading-relaxed text-muted-foreground select-none"
                >
                  I agree to the BN911 Terms of Service and acknowledge the{" "}
                  <Link
                    href="/responsible-gaming"
                    className="font-medium text-primary hover:underline"
                  >
                    Responsible Gaming policy
                  </Link>
                  .
                </label>
              </div>
              {errors.termsAccepted ? (
                <p
                  id="reg-terms-error"
                  role="alert"
                  className="pl-6 text-xs text-danger"
                >
                  {errors.termsAccepted}
                </p>
              ) : null}
            </div>
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            disabled={submitting}
            className="w-full"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Creating account...
              </>
            ) : (
              "Create Account"
            )}
          </Button>
        </form>
      </CardContent>

      <CardFooter className="justify-center border-t border-border/70 pt-4">
        <p className="text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link
            href="/auth/login"
            className="font-semibold text-primary hover:underline"
          >
            Sign in
          </Link>
        </p>
      </CardFooter>
    </Card>
  );
}

export default function RegisterPage() {
  return (
    <React.Suspense fallback={null}>
      <RegisterFormContent />
    </React.Suspense>
  );
}
