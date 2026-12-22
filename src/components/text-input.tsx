import { AlertCircle } from "lucide-react";
import type { InputHTMLAttributes } from "react";

export interface TextInputProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  error?: string;
}

export function TextInput({ id, label, error, className = "", ...props }: TextInputProps) {
  const errorId = error ? `${id}-error` : undefined;
  const inputClasses = [
    "focus-ring w-full rounded-token-sm border border-border bg-background px-3 py-2.5 text-sm text-foreground",
    error ? "border-2" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-foreground">
        {label}
      </label>
      <input
        id={id}
        className={inputClasses}
        aria-invalid={error ? true : undefined}
        aria-describedby={errorId}
        {...props}
      />
      {error ? (
        <p id={errorId} role="alert" className="flex items-start gap-1.5 text-sm text-foreground">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}
