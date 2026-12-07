"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, Lock, User } from "lucide-react";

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
import { IS_LIVE_API, login } from "@/lib/api";
import { useAppStore } from "@/store/useAppStore";

interface LoginErrors {
  identifier?: string;
  password?: string;
}

function validateIdentifier(raw: string): string | undefined {
  const value = raw.trim();
  if (!value) {
    return "Enter your username, email address, or Bangladesh mobile number.";
  }

  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  const normalizedPhone = value.replace(/[\s-]/g, "");
  const isBdMobile = /^(\+?880)?0?1[3-9]\d{8}$/.test(normalizedPhone);
  const isUsername = /^[a-zA-Z0-9_]{3,24}$/.test(value);

  if (!isEmail && !isBdMobile && !isUsername) {
    return "Enter a valid username (3+ chars), email, or 01XXXXXXXXX mobile number.";
  }
  return undefined;
}

export default function LoginPage() {
  const router = useRouter();
  const signIn = useAppStore((state) => state.signIn);
  const setUser = useAppStore((state) => state.setUser);
  const syncBalanceFromServer = useAppStore(
    (state) => state.syncBalanceFromServer
  );

  const [identifier, setIdentifier] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [rememberDevice, setRememberDevice] = React.useState(true);
  const [errors, setErrors] = React.useState<LoginErrors>({});
  const [submitting, setSubmitting] = React.useState(false);

  const handleForgotPassword = () => {
    toast({
      title: "Password recovery (Demo)",
      description:
        "In production, password resets route through backend SMS/email OTP verification.",
      variant: "info",
    });
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const nextErrors: LoginErrors = {};
    const identifierError = validateIdentifier(identifier);
    if (identifierError) nextErrors.identifier = identifierError;

    if (!password) {
      nextErrors.password = "Password is required.";
    } else if (password.length < 6) {
      nextErrors.password = "Password must be at least 6 characters.";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    const trimmed = identifier.trim();

    if (IS_LIVE_API) {
      try {
        const profile = await login({
          identifier: trimmed,
          password,
          rememberMe: rememberDevice,
        });
        if (profile) {
          setUser(profile);
          void syncBalanceFromServer();
        }
        toast({
          title: "Welcome back to BN911",
          description: "Your BDT seamless wallet session is ready.",
          variant: "success",
        });
        router.push("/");
      } catch (err) {
        toast({
          title: "Sign in failed",
          description:
            err instanceof Error
              ? err.message
              : "Invalid credentials. Please check your details and try again.",
          variant: "danger",
        });
      } finally {
        setSubmitting(false);
      }
      return;
    }

    await new Promise((resolve) => setTimeout(resolve, 400));

    const isEmail = trimmed.includes("@");
    const isPhone = /^(\+?880)?0?1[3-9]\d{8}$/.test(trimmed.replace(/[\s-]/g, ""));

    signIn(
      isEmail
        ? { email: trimmed }
        : isPhone
          ? { phone: trimmed }
          : { username: trimmed }
    );

    toast({
      title: "Welcome back to BN911",
      description: "Your BDT seamless wallet session is ready.",
      variant: "success",
    });

    setSubmitting(false);
    router.push("/");
  };

  return (
    <Card glow className="shadow-2xl shadow-black/40">
      <CardHeader className="space-y-1.5 pb-4">
        <CardTitle className="text-2xl">Sign in to BN911</CardTitle>
        <CardDescription>
          Access your BDT seamless wallet, casino lobby, and live crash rounds.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {/* Identifier */}
          <div className="space-y-1.5">
            <label
              htmlFor="login-identifier"
              className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground"
            >
              Username, Email, or Mobile
            </label>
            <div className="relative">
              <User
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="login-identifier"
                name="identifier"
                type="text"
                autoComplete="username"
                placeholder="rafiq_bd911 or 01712348842"
                value={identifier}
                onChange={(e) => {
                  setIdentifier(e.target.value);
                  if (errors.identifier) {
                    setErrors((prev) => ({ ...prev, identifier: undefined }));
                  }
                }}
                error={Boolean(errors.identifier)}
                aria-describedby={
                  errors.identifier ? "login-identifier-error" : undefined
                }
                className="pl-9"
              />
            </div>
            {errors.identifier ? (
              <p
                id="login-identifier-error"
                role="alert"
                className="text-xs text-danger"
              >
                {errors.identifier}
              </p>
            ) : null}
          </div>

          {/* Password */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="login-password"
                className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground"
              >
                Password
              </label>
              <button
                type="button"
                onClick={handleForgotPassword}
                className="text-xs font-medium text-primary hover:underline"
              >
                Forgot password?
              </button>
            </div>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="login-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errors.password) {
                    setErrors((prev) => ({ ...prev, password: undefined }));
                  }
                }}
                error={Boolean(errors.password)}
                aria-describedby={
                  errors.password ? "login-password-error" : undefined
                }
                className="pl-9 pr-10"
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
            {errors.password ? (
              <p
                id="login-password-error"
                role="alert"
                className="text-xs text-danger"
              >
                {errors.password}
              </p>
            ) : null}
          </div>

          {/* Remember device */}
          <div className="flex items-center gap-2.5 pt-0.5">
            <input
              id="login-remember"
              type="checkbox"
              checked={rememberDevice}
              onChange={(e) => setRememberDevice(e.target.checked)}
              className="h-4 w-4 rounded border-border bg-elevated text-primary accent-[#00E5FF]"
            />
            <label
              htmlFor="login-remember"
              className="text-xs text-muted-foreground select-none"
            >
              Remember this device
            </label>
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
                Signing in...
              </>
            ) : (
              "Sign In"
            )}
          </Button>
        </form>

        <p className="mt-4 text-center text-[11px] text-muted-foreground/80">
          Demo mode: enter any valid username, email, or BD mobile with a 6+
          character password.
        </p>
      </CardContent>

      <CardFooter className="justify-center border-t border-border/70 pt-4">
        <p className="text-sm text-muted-foreground">
          New to BN911?{" "}
          <Link
            href="/auth/register"
            className="font-semibold text-primary hover:underline"
          >
            Create an account
          </Link>
        </p>
      </CardFooter>
    </Card>
  );
}
