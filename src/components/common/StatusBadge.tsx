import * as React from "react";

import { Badge, type BadgeProps } from "@/components/ui/badge";
import type { KycStatus, TransactionStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

export type SupportedStatus = TransactionStatus | KycStatus;

interface StatusMeta {
  label: string;
  variant: NonNullable<BadgeProps["variant"]>;
  dotClass: string;
}

const STATUS_MAP: Record<SupportedStatus, StatusMeta> = {
  completed: {
    label: "Completed",
    variant: "success",
    dotClass: "bg-success",
  },
  verified: {
    label: "Verified",
    variant: "success",
    dotClass: "bg-success",
  },
  processing: {
    label: "Processing",
    variant: "cyan",
    dotClass: "bg-primary animate-pulse",
  },
  pending: {
    label: "Pending",
    variant: "gold",
    dotClass: "bg-gold",
  },
  failed: {
    label: "Failed",
    variant: "danger",
    dotClass: "bg-danger",
  },
  unverified: {
    label: "Unverified",
    variant: "muted",
    dotClass: "bg-muted-foreground",
  },
};

export interface StatusBadgeProps {
  status: SupportedStatus;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const meta = STATUS_MAP[status];

  return (
    <Badge variant={meta.variant} className={cn("capitalize", className)}>
      <span
        aria-hidden="true"
        className={cn("h-1.5 w-1.5 rounded-full", meta.dotClass)}
      />
      {meta.label}
    </Badge>
  );
}
