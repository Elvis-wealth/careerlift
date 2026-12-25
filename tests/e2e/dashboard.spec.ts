import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("dashboard shows coming soon items, empty workspace, and local-only chat input", async ({
  page,
}) => {
  const unexpectedRequests: string[] = [];
  page.on("request", (request) => {
    if (request.method() === "POST" || request.url().includes("/api/")) {
      unexpectedRequests.push(`${request.method()} ${request.url()}`);
    }
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/home");
  await expect(page).toHaveTitle("Home | CareerLift");
  await expect(page.getByRole("heading", { name: "Home" })).toBeVisible();
  await expect(page.getByText("Coming soon")).toHaveCount(8);

  const input = page.getByLabel("Message CareerLift");
  await input.fill("Help me review my NYSC experience");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByRole("status")).toContainText("Chat is not connected yet.");
  expect(unexpectedRequests).toEqual([]);

  await page.getByRole("link", { name: "Back to marketing site" }).click();
  await expect(page).toHaveURL("/");
});

test("dashboard mobile sidebar opens and closes with keyboard on 320px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/home");

  const toggle = page.getByRole("button", { name: "Open menu" });
  await toggle.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("navigation", { name: "Dashboard navigation" })).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(page.getByRole("navigation", { name: "Dashboard navigation" })).toBeHidden();
});

test("dashboard avoids sideways scroll and passes accessibility checks", async ({ page }) => {
  for (const width of [320, 360, 768, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/home");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflow, `Overflow on /home at ${width}px`).toBe(false);
  }

  const axeResults = await new AxeBuilder({ page }).analyze();
  expect(axeResults.violations, "Axe violations on /home").toEqual([]);
});
