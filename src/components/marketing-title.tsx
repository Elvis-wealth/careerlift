"use client";

import { useEffect } from "react";
import { useMarketingView } from "@/components/marketing-view";
import { allViews } from "@/lib/marketing";
import { HOME_TITLE, pageTitle } from "@/lib/site";

export function MarketingTitle() {
  const { activeView } = useMarketingView();

  useEffect(() => {
    const section = allViews.find((item) => item.id === activeView);
    document.title = section ? pageTitle(section.label) : HOME_TITLE;
  }, [activeView]);

  return null;
}
