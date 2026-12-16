import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Shield, ShieldCheck, Zap } from "lucide-react";

import { AssetImage } from "@/components/common/AssetImage";
import { Badge } from "@/components/ui/badge";
import { Toaster } from "@/components/ui/toast";
import { CUSTOM_ASSETS } from "@/lib/custom-assets";

export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="clean-white-theme relative flex min-h-[100dvh] w-full flex-col overflow-x-clip bg-background text-foreground">
      {/* Subtle radial emerald backdrop accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,rgba(5,150,105,0.06),transparent_55%)]"
      />

      {/* Minimal auth header */}
      <header className="relative z-10 border-b border-border/60 bg-canvas/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link
            href="/"
            className="group flex items-center gap-2.5 rounded-btn py-1"
            aria-label="BN911 Home"
          >
            <span className="bn-logo-glow relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl transition-transform group-hover:scale-105">
              <AssetImage
                src={CUSTOM_ASSETS.SITE_LOGO}
                alt="BN911"
                width={36}
                height={36}
                eager
                className="h-full w-full object-cover"
                fallback={
                  <span className="relative flex h-full w-full items-center justify-center text-[#F5B82E]">
                    <Shield className="h-5 w-5" aria-hidden="true" />
                    <Zap
                      className="absolute h-2.5 w-2.5 fill-primary text-primary"
                      aria-hidden="true"
                    />
                  </span>
                }
              />
            </span>
            <span className="font-display text-xl font-bold tracking-tight text-foreground">
              BN<span className="text-primary">911</span>
            </span>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-btn px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-elevated hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Lobby
          </Link>
        </div>
      </header>

      {/* Centered auth card slot */}
      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-md">{children}</div>
      </main>

      {/* Minimal compliance footer strip */}
      <footer className="relative z-10 border-t border-border/60 bg-card/60 px-4 py-4">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
          <Badge variant="danger" className="font-numeric font-bold">
            18+ Only
          </Badge>
          <Link
            href="/responsible-gaming"
            className="inline-flex items-center gap-1.5 font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ShieldCheck
              className="h-3.5 w-3.5 text-teal-400"
              aria-hidden="true"
            />
            Responsible Gaming
          </Link>
          <span className="text-border" aria-hidden="true">
            •
          </span>
          <span>
            Single-currency <strong className="font-numeric text-foreground">BDT (৳)</strong>{" "}
            seamless wallet
          </span>
        </div>
      </footer>

      <Toaster />
    </div>
  );
}
