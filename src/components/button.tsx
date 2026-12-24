import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

export type ButtonVariant = "primary" | "secondary";

const BASE_CLASSES =
  "focus-ring inline-flex items-center justify-center gap-2 rounded-token-sm border px-4 py-2.5 text-sm font-medium whitespace-nowrap cursor-pointer active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "border-primary bg-primary text-primary-foreground hover:bg-background hover:text-foreground hover:border-border active:bg-primary active:text-primary-foreground",
  secondary:
    "border-border bg-background text-foreground hover:bg-primary hover:text-primary-foreground hover:border-primary active:bg-background active:text-foreground",
};

export function buttonClasses(variant: ButtonVariant = "primary", extraClass = ""): string {
  return [BASE_CLASSES, VARIANT_CLASSES[variant], extraClass].filter(Boolean).join(" ");
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  children: ReactNode;
}

export function Button({
  variant = "primary",
  className = "",
  type = "button",
  children,
  ...props
}: ButtonProps) {
  return (
    <button type={type} className={buttonClasses(variant, className)} {...props}>
      {children}
    </button>
  );
}

export interface ButtonLinkProps {
  href: string;
  variant?: ButtonVariant;
  className?: string;
  children: ReactNode;
}

export function ButtonLink({
  href,
  variant = "primary",
  className = "",
  children,
}: ButtonLinkProps) {
  return (
    <Link href={href} className={buttonClasses(variant, className)}>
      {children}
    </Link>
  );
}
