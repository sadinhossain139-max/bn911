import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-btn font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 select-none",
  {
    variants: {
      variant: {
        primary:
          "bg-primary text-primary-foreground font-semibold hover:bg-primary/90 active:bg-primary/85 shadow-sm shadow-primary/20",
        secondary:
          "bg-elevated text-foreground border border-border hover:bg-elevated/80 hover:border-border/80",
        gold: "bg-gold text-gold-foreground font-semibold hover:bg-gold/90 active:bg-gold/85 shadow-sm shadow-gold/20",
        outline:
          "border border-border bg-transparent text-foreground hover:bg-elevated hover:text-foreground",
        ghost:
          "bg-transparent text-muted-foreground hover:bg-elevated hover:text-foreground",
        danger:
          "bg-danger text-danger-foreground font-semibold hover:bg-danger/90 active:bg-danger/85",
      },
      size: {
        sm: "h-8 px-3 text-xs",
        md: "h-10 px-4 text-sm",
        lg: "h-11 px-6 text-base",
        icon: "h-10 w-10 p-0",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, type = "button", ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      />
    );
  }
);

Button.displayName = "Button";
