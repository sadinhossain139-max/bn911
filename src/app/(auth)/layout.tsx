import * as React from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";

import { Toaster } from "@/components/ui/toast";

export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="emerald-lobby-theme relative flex min-h-[100dvh] w-full flex-col overflow-x-clip bg-[#053835] text-white">
      {/* Atmospheric Emerald Stadium & Trophy Silhouette Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        {/* Subtle photographic banner layer tinted deep monochrome emerald */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/hero-banner-1.png"
          alt=""
          className="h-full w-full scale-110 object-cover opacity-[0.13] grayscale contrast-125 mix-blend-luminosity"
        />

        {/* Stadium floodlight beams & emerald radial atmosphere */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(46,230,184,0.16),transparent_52%),radial-gradient(ellipse_at_bottom,rgba(3,34,33,0.92),transparent_70%)]" />

        {/* Celebratory sports / stadium silhouette watermark */}
        <svg
          viewBox="0 0 420 760"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 h-full w-full opacity-[0.14]"
        >
          <defs>
            <linearGradient id="bn-auth-beam" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#5EEAD4" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#053835" stopOpacity="0" />
            </linearGradient>
          </defs>
          {/* Stadium spotlight beams */}
          <polygon points="0,0 140,0 240,480 40,480" fill="url(#bn-auth-beam)" />
          <polygon points="280,0 420,0 380,480 180,480" fill="url(#bn-auth-beam)" />
          {/* Subtle stadium arc */}
          <ellipse
            cx="210"
            cy="560"
            rx="240"
            ry="110"
            fill="none"
            stroke="#2EE6B8"
            strokeWidth="2"
            strokeOpacity="0.22"
          />
          {/* Stylized victory figures silhouettes */}
          <g fill="#2EE6B8" fillOpacity="0.32">
            <circle cx="92" cy="285" r="24" />
            <path d="M44 430 C48 345 136 345 140 430 L152 560 L32 560 Z" />
            <circle cx="322" cy="272" r="26" />
            <path d="M270 425 C276 332 368 332 374 425 L388 565 L256 565 Z" />
            <circle cx="210" cy="310" r="28" />
            <path d="M150 455 C158 360 262 360 270 455 L286 610 L134 610 Z" />
          </g>
        </svg>

        {/* Deep emerald vignette so form inputs stay ultra-legible */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#04312F]/85 via-[#053835]/72 to-[#032625]/92" />
      </div>

      {/* Minimal Top Back Button matching reference */}
      <header className="relative z-10 flex h-12 items-center px-3 pt-1">
        <Link
          href="/"
          aria-label="Back to BN911 Lobby"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#F5C42E] transition-colors hover:bg-white/10"
        >
          <ChevronLeft className="h-6 w-6 stroke-[2.5]" aria-hidden="true" />
        </Link>
      </header>

      {/* Centered Floating Auth Form */}
      <main className="relative z-10 flex flex-1 flex-col items-center justify-start px-5 pb-10 pt-2 sm:justify-center sm:px-6">
        <div className="w-full max-w-[400px]">{children}</div>
      </main>

      <Toaster />
    </div>
  );
}
