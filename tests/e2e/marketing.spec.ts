import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const VIEW_TABS = [
  { label: "Pricing", heading: "Pricing", title: "Pricing | CareerLift" },
  { label: "About", heading: "About CareerLift", title: "About | CareerLift" },
  { label: "Testimonials", heading: "Testimonials", title: "Testimonials | CareerLift" },
] as const;

const FOOTER_TABS = [
  { label: "Privacy Policy", heading: "Privacy Policy", title: "Privacy Policy | CareerLift" },
  {
    label: "Terms of Service",
    heading: "Terms of Service",
    title: "Terms of Service | CareerLift",
  },
] as const;

test("header switches conditional views on / with dynamic head title and unchanged URL", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");

  await expect(page).toHaveTitle("CareerLift — Fix your CV and cover letters");
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute("href", /\/icon\.svg/);

  const header = page.getByRole("banner");
  await expect(header.getByRole("link", { name: "Get Started" })).toHaveAttribute(
    "href",
    "/sign-up",
  );

  for (const tab of VIEW_TABS) {
    await page
      .getByRole("navigation", { name: "Main navigation" })
      .getByRole("button", { name: tab.label })
      .click();
    await expect(page).toHaveURL("/");
    await expect(page).toHaveTitle(tab.title);
    await expect(page.getByRole("heading", { name: tab.heading })).toBeVisible();
  }

  for (const tab of FOOTER_TABS) {
    await page
      .getByRole("navigation", { name: "Footer navigation" })
      .getByRole("button", { name: tab.label })
      .click();
    await expect(page).toHaveURL("/");
    await expect(page).toHaveTitle(tab.title);
    await expect(page.getByRole("heading", { name: tab.heading })).toBeVisible();
  }

  await header.getByRole("button", { name: "CareerLift" }).click();
  await expect(page).toHaveURL("/");
  await expect(page).toHaveTitle("CareerLift — Fix your CV and cover letters");
  await expect(page.getByRole("heading", { name: /Your experience counts\./i })).toBeVisible();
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

test("home view and all tabs avoid sideways scroll and pass accessibility checks", async ({
  page,
}) => {
  for (const width of [320, 360, 768, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflow, `Overflow on / at ${width}px`).toBe(false);
  }

  await page.setViewportSize({ width: 1440, height: 800 });
  await page.goto("/");
  const homeAxe = await new AxeBuilder({ page }).analyze();
  expect(homeAxe.violations, "Axe violations on home view").toEqual([]);

  for (const tab of VIEW_TABS) {
    await page
      .getByRole("navigation", { name: "Main navigation" })
      .getByRole("button", { name: tab.label })
      .click();
    const tabAxe = await new AxeBuilder({ page }).analyze();
    expect(tabAxe.violations, `Axe violations on ${tab.label} view`).toEqual([]);
  }
});
