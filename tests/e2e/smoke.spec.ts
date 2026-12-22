import { expect, test } from "@playwright/test";

test("home page renders hero at 320px and 1440px without sideways scroll", async ({ page }) => {
  for (const width of [320, 1440]) {
    await page.setViewportSize({ width, height: 640 });
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: "Fix your CV and write cover letters for real jobs." }),
    ).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflow).toBe(false);
  }
});
