import * as React from "react";

import { cn } from "@/lib/utils";

export interface EmptyInboxStateProps {
  label?: string;
  subtitle?: string;
  className?: string;
}

export function EmptyInboxState({
  label = "No data",
  subtitle,
  className,
}: EmptyInboxStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center py-16 text-center",
        className
      )}
    >
      <svg
        width="136"
        height="112"
        viewBox="0 0 136 112"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="mb-3"
      >
        {/* Decorative sparkles */}
        <path
          d="M27 32L28.5 36.5L33 38L28.5 39.5L27 44L25.5 39.5L21 38L25.5 36.5L27 32Z"
          fill="#2D8CF0"
        />
        <circle cx="110" cy="40" r="2.2" fill="#2D8CF0" />
        <circle cx="32" cy="54" r="1.8" fill="#60A5FA" />
        <circle cx="116" cy="54" r="1.6" fill="#93C5FD" />
        <circle cx="48" cy="24" r="1.6" fill="#93C5FD" />

        {/* Paper plane */}
        <path
          d="M106 18L78 30L89 36L106 18ZM106 18L95 45L89 36"
          stroke="#2D8CF0"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M89 36L88 43L94 39"
          stroke="#2D8CF0"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Dotted loop trail */}
        <path
          d="M86 45C78 56 64 56 64 47C64 40 73 41 72 49C71 57 60 63 59 71"
          stroke="#3B82F6"
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray="4 4"
        />

        {/* Empty inbox tray */}
        <path
          d="M44 59H92L102 74V96C102 98.2091 100.209 100 98 100H38C35.7909 100 34 98.2091 34 96V74L44 59Z"
          fill="#EFF6FF"
          stroke="#2D8CF0"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path
          d="M34 74H55C55.9 79.4 61.2 83 68 83C74.8 83 80.1 79.4 81 74H102"
          stroke="#2D8CF0"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      <p className="text-lg font-medium tracking-wide text-[#2D8CF0]">{label}</p>
      {subtitle ? (
        <p className="mt-1 max-w-xs text-xs text-slate-500">{subtitle}</p>
      ) : null}
    </div>
  );
}
