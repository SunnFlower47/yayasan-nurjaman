import React, { useId } from "react";
import { cn } from "@/lib/class-names";

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string | undefined;
  error?: string | undefined;
  helperText?: string | undefined;
}

function renderHintOrError(
  error: string | undefined,
  helperText: string | undefined,
  errorId: string,
  helperId: string
) {
  if (error) {
    return (
      <p id={errorId} role="alert" className="text-xs font-medium text-red-700">
        {error}
      </p>
    );
  }
  if (helperText) {
    return (
      <p id={helperId} className="text-xs text-muted-foreground">
        {helperText}
      </p>
    );
  }
  return null;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    { label, error, helperText, id: customId, required, className, rows = 3, ...props },
    ref
  ) => {
    const generatedId = useId();
    const id = customId || generatedId;
    const errorId = `${id}-error`;
    const helperId = `${id}-helper`;
    const describedBy = error ? errorId : helperText ? helperId : undefined;

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label htmlFor={id} className="block text-sm font-medium text-neutral-800">
            {label}
            {required && (
              <span className="ml-0.5 text-danger" aria-hidden="true">
                *
              </span>
            )}
          </label>
        )}
        <textarea
          ref={ref}
          id={id}
          rows={rows}
          required={required}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={describedBy}
          className={cn(
            "w-full rounded-md border bg-background px-3 py-2 text-sm text-foreground transition-colors duration-150 placeholder:text-neutral-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:text-muted-foreground",
            error
              ? "border-danger focus-visible:ring-danger"
              : "border-input focus-visible:border-primary focus-visible:ring-ring",
            className
          )}
          {...props}
        />
        {renderHintOrError(error, helperText, errorId, helperId)}
      </div>
    );
  }
);

Textarea.displayName = "Textarea";
