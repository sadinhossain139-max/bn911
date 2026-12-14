"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { create } from "zustand";

import { cn } from "@/lib/utils";

export type ToastVariant = "default" | "success" | "danger" | "info";

export interface ToastInput {
  title: string;
  description?: string;
  variant?: ToastVariant;
  durationMs?: number;
}

interface ToastRecord extends ToastInput {
  id: string;
  variant: ToastVariant;
}

interface ToastStore {
  toasts: ToastRecord[];
  addToast: (input: ToastInput) => string;
  dismissToast: (id: string) => void;
}

let toastCounter = 0;

export const useToastStore = create<ToastStore>((set) => ({
  toasts: [],
  addToast: (input) => {
    const id = `toast-${++toastCounter}-${Date.now()}`;
    const variant: ToastVariant = input.variant ?? "default";
    const duration = input.durationMs ?? 4200;

    set((state) => ({
      toasts: [...state.toasts, { ...input, id, variant }].slice(-4),
    }));

    if (duration > 0) {
      setTimeout(() => {
        set((state) => ({
          toasts: state.toasts.filter((item) => item.id !== id),
        }));
      }, duration);
    }

    return id;
  },
  dismissToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((item) => item.id !== id),
    })),
}));

/**
 * Triggers a BN911 toast notification from any client component or handler.
 */
export function toast(input: ToastInput): string {
  return useToastStore.getState().addToast(input);
}

const VARIANT_STYLES: Record<ToastVariant, string> = {
  default: "border-border bg-elevated text-foreground",
  success: "border-success/40 bg-elevated text-foreground",
  danger: "border-danger/45 bg-elevated text-foreground",
  info: "border-primary/40 bg-elevated text-foreground",
};

function ToastIcon({ variant }: { variant: ToastVariant }) {
  switch (variant) {
    case "success":
      return <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />;
    case "danger":
      return <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />;
    case "info":
      return <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />;
    default:
      return <Info className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />;
  }
}

export function Toaster() {
  const toasts = useToastStore((state) => state.toasts);
  const dismissToast = useToastStore((state) => state.dismissToast);

  return (
    <div
      aria-live="polite"
      aria-label="Notifications"
      className="pointer-events-none fixed bottom-20 right-4 z-[80] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2.5 lg:bottom-6 lg:right-6"
    >
      <AnimatePresence initial={false}>
        {toasts.map((item) => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            role="status"
            className={cn(
              "pointer-events-auto flex items-start gap-3 rounded-card border bg-card p-3.5 shadow-lg shadow-slate-900/15 backdrop-blur-md",
              VARIANT_STYLES[item.variant]
            )}
          >
            <ToastIcon variant={item.variant} />
            <div className="min-w-0 flex-1 space-y-0.5">
              <p className="text-sm font-semibold leading-snug text-foreground">
                {item.title}
              </p>
              {item.description ? (
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(item.id)}
              aria-label="Dismiss notification"
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-btn text-muted-foreground transition-colors hover:bg-card hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
