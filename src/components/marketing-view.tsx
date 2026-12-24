"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import type { MarketingViewId } from "@/lib/marketing";

interface MarketingViewValue {
  activeView: MarketingViewId | null;
  setActiveView: (view: MarketingViewId | null) => void;
}

const MarketingViewContext = createContext<MarketingViewValue | null>(null);

export function MarketingViewProvider({ children }: { children: ReactNode }) {
  const [activeView, setActiveView] = useState<MarketingViewId | null>(null);

  return (
    <MarketingViewContext.Provider value={{ activeView, setActiveView }}>
      {children}
    </MarketingViewContext.Provider>
  );
}

export function useMarketingView(): MarketingViewValue {
  const value = useContext(MarketingViewContext);
  if (!value) {
    throw new Error("useMarketingView must be used inside MarketingViewProvider");
  }
  return value;
}
