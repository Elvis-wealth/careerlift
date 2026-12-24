import type { ReactNode } from "react";

export interface ContainerProps {
  children: ReactNode;
  className?: string;
}

export function Container({ children, className = "" }: ContainerProps) {
  const classes = ["page-shell", className].filter(Boolean).join(" ");
  return <div className={classes}>{children}</div>;
}
