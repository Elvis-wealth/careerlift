import type { ReactNode } from "react";
import { MarketingFooter } from "@/components/marketing-footer";
import { MarketingHeader } from "@/components/marketing-header";
import { MarketingViewProvider } from "@/components/marketing-view";

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <MarketingViewProvider>
      <div className="screen-height flex flex-col bg-background text-foreground">
        <MarketingHeader />
        {children}
        <MarketingFooter />
      </div>
    </MarketingViewProvider>
  );
}
