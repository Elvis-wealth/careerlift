import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("sign-in and sign-up show placeholder notice with no auth form", async ({ page }) => {
  await page.goto("/sign-in");
  await expect(page).toHaveTitle("Log in | CareerLift");
  await expect(page.locator("form")).toHaveCount(0);
  await expect(page.getByRole("status")).toContainText("Login is not connected yet.");

  await page.getByRole("link", { name: "Create an account" }).click();
  await expect(page).toHaveURL("/sign-up");
  await expect(page).toHaveTitle("Sign up | CareerLift");
  await expect(page.locator("form")).toHaveCount(0);
  await expect(page.getByRole("status")).toContainText("Login is not connected yet.");

  await page.getByRole("link", { name: "Log in" }).click();
  await expect(page).toHaveURL("/sign-in");

  await page.getByRole("link", { name: "CareerLift" }).click();
  await expect(page).toHaveURL("/");
});

test("auth pages avoid sideways scroll and pass accessibility checks", async ({ page }) => {
  for (const path of ["/sign-in", "/sign-up"]) {
    for (const width of [320, 360, 768, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(path);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflow, `Overflow on ${path} at ${width}px`).toBe(false);
    }

    const axeResults = await new AxeBuilder({ page }).analyze();
    expect(axeResults.violations, `Axe violations on ${path}`).toEqual([]);
  }
});
