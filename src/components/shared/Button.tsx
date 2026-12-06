import React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/class-names";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "danger" | "ghost";
  size?: "sm" | "md" | "lg";
  isLoading?: boolean;
}

const VARIANT_CLASSES: Record<NonNullable<ButtonProps["variant"]>, string> = {
  primary:
    "bg-primary text-primary-foreground hover:bg-primary-800 active:bg-primary-900 border border-transparent",
  secondary:
    "bg-secondary text-secondary-foreground hover:bg-neutral-200 active:bg-neutral-300 border border-border",
  outline:
    "bg-background text-foreground hover:bg-neutral-50 active:bg-neutral-100 border border-input",
  danger:
    "bg-danger text-danger-foreground hover:bg-red-700 active:bg-red-800 border border-transparent",
  ghost:
    "bg-transparent text-foreground hover:bg-neutral-100 active:bg-neutral-200 border border-transparent",
};

const SIZE_CLASSES: Record<NonNullable<ButtonProps["size"]>, string> = {
  sm: "h-8 px-3 text-xs gap-1.5",
  md: "h-10 px-4 text-sm gap-2",
  lg: "h-11 px-5 text-base gap-2",
};

const BASE_CLASSES =
  "inline-flex select-none items-center justify-center rounded-md font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60";

export function getButtonClasses(opts?: {
  variant?: ButtonProps["variant"] | undefined;
  size?: ButtonProps["size"] | undefined;
  className?: string | undefined;
}): string {
  const variant = opts?.variant ?? "primary";
  const size = opts?.size ?? "md";
  return cn(BASE_CLASSES, VARIANT_CLASSES[variant], SIZE_CLASSES[size], opts?.className);
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      children,
      className,
      variant = "primary",
      size = "md",
      isLoading = false,
      disabled,
      type = "button",
      ...props
    },
    ref
  ) => (
    <button
      ref={ref}
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      className={getButtonClasses({ variant, size, className })}
      {...props}
    >
      {isLoading && (
        <Loader2
          className="h-4 w-4 animate-spin motion-reduce:animate-none"
          aria-hidden="true"
        />
      )}
      {children}
    </button>
  )
);

Button.displayName = "Button";
