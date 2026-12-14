"use client";

import * as React from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { getProviders } from "@/lib/api";
import type { Provider } from "@/lib/types";
import { cn } from "@/lib/utils";

export interface ProviderFilterProps {
  activeProvider: string;
  onSelectProvider: (providerSlug: string) => void;
}

export function ProviderFilter({
  activeProvider,
  onSelectProvider,
}: ProviderFilterProps) {
  const [providers, setProviders] = React.useState<Provider[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let mounted = true;
    void getProviders().then((data) => {
      if (mounted) {
        setProviders(data);
        setLoading(false);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex items-center gap-2 overflow-hidden">
        {Array.from({ length: 6 }).map((_, idx) => (
          <Skeleton key={idx} className="h-8 w-24 shrink-0 rounded-full" />
        ))}
      </div>
    );
  }

  return (
    <div
      role="group"
      aria-label="Filter by game provider"
      className="flex max-w-full items-center gap-2 overflow-x-auto pb-1 scrollbar-thin"
    >
      <button
        type="button"
        onClick={() => onSelectProvider("all")}
        aria-pressed={activeProvider === "all"}
        className={cn(
          "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
          activeProvider === "all"
            ? "border-primary/60 bg-primary/15 text-primary"
            : "border-border bg-card text-muted-foreground hover:border-border/80 hover:bg-elevated hover:text-foreground"
        )}
      >
        <span>All Providers</span>
      </button>

      {providers.map((provider) => {
        const isActive = activeProvider === provider.slug;
        return (
          <button
            key={provider.id}
            type="button"
            onClick={() => onSelectProvider(provider.slug)}
            aria-pressed={isActive}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
              isActive
                ? "border-primary/60 bg-primary/15 text-primary"
                : "border-border bg-card text-muted-foreground hover:border-border/80 hover:bg-elevated hover:text-foreground"
            )}
          >
            <span>{provider.name}</span>
            <span
              className={cn(
                "font-numeric rounded-full px-1.5 py-0.5 text-[10px] leading-none",
                isActive
                  ? "bg-primary/25 text-primary"
                  : "bg-elevated text-muted-foreground"
              )}
            >
              {provider.gameCount}
            </span>
          </button>
        );
      })}
    </div>
  );
}
