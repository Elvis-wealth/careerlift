"use client";

import { useEffect } from "react";
import { useMarketingView } from "@/components/marketing-view";
import { allMarketingViews } from "@/lib/marketing";
import { HOME_TITLE, pageTitle } from "@/lib/site";

export function MarketingTitle() {
  const { activeView } = useMarketingView();

  useEffect(() => {
    const section = allMarketingViews.find((item) => item.id === activeView);
    document.title = section ? pageTitle(section.label) : HOME_TITLE;
  }, [activeView]);

  return null;
}
