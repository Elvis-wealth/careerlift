export const marketingSections = [
  { id: "pricing", label: "Pricing", enabled: true },
  { id: "about", label: "About", enabled: true },
  { id: "testimonials", label: "Testimonials", enabled: true },
] as const;

export const footerSections = [
  { id: "privacy", label: "Privacy Policy", enabled: true },
  { id: "terms", label: "Terms of Service", enabled: true },
] as const;

export const allViews = [...marketingSections, ...footerSections] as const;

export type MarketingSectionId = (typeof marketingSections)[number]["id"];
export type FooterSectionId = (typeof footerSections)[number]["id"];
export type MarketingViewId = (typeof allViews)[number]["id"];

export function isSectionEnabled(id: MarketingViewId): boolean {
  return allViews.find((section) => section.id === id)?.enabled ?? false;
}
