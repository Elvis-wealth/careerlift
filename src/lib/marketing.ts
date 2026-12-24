export const marketingSections = [
  { id: "pricing", label: "Pricing", enabled: true },
  { id: "about", label: "About", enabled: true },
  { id: "testimonials", label: "Testimonials", enabled: true },
] as const;

export type MarketingSectionId = (typeof marketingSections)[number]["id"];

export function isSectionEnabled(id: MarketingSectionId): boolean {
  return marketingSections.find((section) => section.id === id)?.enabled ?? false;
}
