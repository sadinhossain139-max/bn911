import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

export const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold leading-tight transition-colors",
  {
    variants: {
      variant: {
        default: "border-transparent bg-elevated text-foreground",
        cyan: "border-primary/35 bg-primary/15 text-primary",
        gold: "border-gold/40 bg-gold/15 text-gold",
        success: "border-success/35 bg-success/15 text-success",
        danger: "border-danger/35 bg-danger/15 text-danger",
        muted: "border-border bg-elevated/60 text-muted-foreground",
        outline: "border-border bg-transparent text-foreground",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
