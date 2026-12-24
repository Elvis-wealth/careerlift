export const marketingSections = [
  { id: "pricing", label: "Pricing", enabled: true },
  { id: "about", label: "About", enabled: true },
  { id: "testimonials", label: "Testimonials", enabled: true },
] as const;

export const footerSections = [
  { id: "privacy", label: "Privacy Policy", enabled: true },
  { id: "terms", label: "Terms of Service", enabled: true },
] as const;

export const allMarketingViews = [...marketingSections, ...footerSections] as const;

export type MarketingSectionId = (typeof marketingSections)[number]["id"];
export type FooterSectionId = (typeof footerSections)[number]["id"];
export type MarketingViewId = (typeof allMarketingViews)[number]["id"];

export function isSectionEnabled(id: MarketingViewId): boolean {
  return allMarketingViews.find((section) => section.id === id)?.enabled ?? false;
}
