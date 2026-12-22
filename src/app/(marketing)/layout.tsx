import type { ReactNode } from "react";
import { MarketingHeader } from "@/components/marketing-header";

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <div className="screen-height flex flex-col bg-background text-foreground">
      <MarketingHeader />
      {children}
    </div>
  );
}
