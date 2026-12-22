import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const HEADER_ROUTES = [
  { path: "/pricing", label: "Pricing", heading: "Pricing" },
  { path: "/about", label: "About", heading: "About CareerLift" },
  { path: "/testimonials", label: "Testimonials", heading: "Testimonials" },
] as const;

const MARKETING_ROUTES = [
  { path: "/", heading: "Fix your CV and write cover letters for real jobs." },
  ...HEADER_ROUTES,
  { path: "/faq", heading: "FAQ" },
] as const;

test("header has logo home link, 3 centered nav links, and single Get Started button", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");

  const header = page.getByRole("banner");
  await expect(header.getByRole("link", { name: "Log in" })).toHaveCount(0);
  await expect(header.getByRole("link", { name: "FAQ" })).toHaveCount(0);
  await expect(header.getByRole("link", { name: "Home" })).toHaveCount(0);
  await expect(header.getByRole("link", { name: "Get Started" })).toHaveAttribute(
    "href",
    "/sign-up",
  );
  await expect(header.getByRole("link", { name: "CareerLift" })).toHaveAttribute("href", "/");

  for (const route of HEADER_ROUTES) {
    await page
      .getByRole("navigation", { name: "Main navigation" })
      .getByRole("link", { name: route.label })
      .click();
    await expect(page).toHaveURL(route.path);
    await expect(page.getByRole("heading", { name: route.heading })).toBeVisible();
  }

  await header.getByRole("link", { name: "CareerLift" }).click();
  await expect(page).toHaveURL("/");
});

test("mobile menu opens and closes with keyboard on a 320px screen", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/");

  const menuButton = page.getByRole("button", { name: "Open menu" });
  await menuButton.focus();
  await page.keyboard.press("Enter");

  const mobileNav = page.getByRole("navigation", { name: "Mobile navigation" });
  await expect(mobileNav).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(mobileNav).toBeHidden();
});

test("home fits one screen at 360x640 and 1440x900", async ({ page }) => {
  for (const size of [
    { width: 360, height: 640 },
    { width: 1440, height: 900 },
  ]) {
    await page.setViewportSize(size);
    await page.goto("/");
    const scrollHeight = await page.evaluate(() => document.documentElement.scrollHeight);
    expect(scrollHeight).toBeLessThanOrEqual(size.height);
  }
});

test("all marketing pages avoid sideways scroll and pass accessibility checks", async ({
  page,
}) => {
  for (const route of MARKETING_ROUTES) {
    for (const width of [320, 360, 768, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(route.path);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflow, `Overflow on ${route.path} at ${width}px`).toBe(false);
    }

    const axeResults = await new AxeBuilder({ page }).analyze();
    expect(axeResults.violations, `Axe violations on ${route.path}`).toEqual([]);
  }
});
