"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";

import { cn } from "@/lib/utils";

export interface SubpageHeaderProps {
  title: string;
  backHref?: string;
  rightHref?: string;
  rightAriaLabel?: string;
  rightIcon?: React.ReactNode;
  rightSlot?: React.ReactNode;
  className?: string;
}

export function SubpageHeader({
  title,
  backHref = "/profile",
  rightHref,
  rightAriaLabel,
  rightIcon,
  rightSlot,
  className,
}: SubpageHeaderProps) {
  const router = useRouter();

  const handleBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
      return;
    }
    router.push(backHref);
  };

  return (
    <header
      className={cn(
        "sticky top-0 z-30 flex h-[52px] w-full items-center justify-between border-b border-[#116460] bg-[#0B4F4C] px-2.5 text-[#F5B82E] shadow-sm sm:h-14 sm:px-4",
        className
      )}
    >
      <button
        type="button"
        onClick={handleBack}
        aria-label="Back"
        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#F5B82E] transition-colors hover:bg-white/10 active:scale-95"
      >
        <ChevronLeft className="h-5 w-5 stroke-[2.4]" aria-hidden="true" />
      </button>

      <h1 className="truncate px-2 text-center font-display text-base font-extrabold tracking-wide text-[#F5B82E] sm:text-lg">
        {title}
      </h1>

      <div className="flex h-9 min-w-[36px] shrink-0 items-center justify-end">
        {rightSlot ? (
          rightSlot
        ) : rightHref && rightIcon ? (
          <Link
            href={rightHref}
            aria-label={rightAriaLabel ?? "View records"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#F5B82E] transition-colors hover:bg-white/10"
          >
            {rightIcon}
          </Link>
        ) : (
          <span className="w-9" aria-hidden="true" />
        )}
      </div>
    </header>
  );
}
