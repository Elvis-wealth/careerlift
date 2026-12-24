import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("sign-in and sign-up validate emails and send nothing", async ({ page }) => {
  const unexpectedRequests: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/auth") || request.method() === "POST") {
      unexpectedRequests.push(`${request.method()} ${request.url()}`);
    }
  });

  await page.goto("/sign-in");
  await expect(page).toHaveTitle("Log in | CareerLift");
  await page.getByRole("button", { name: "Send login code" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Enter your email address.",
  );

  await page.getByLabel("Email address").fill("bad-email");
  await page.getByRole("button", { name: "Send login code" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Enter a valid email address.",
  );

  await page.getByLabel("Email address").fill("amina@example.com");
  await page.getByRole("button", { name: "Send login code" }).click();
  await expect(page.getByRole("status")).toContainText("Login is not connected yet.");

  await page.getByRole("link", { name: "Create an account" }).click();
  await expect(page).toHaveURL("/sign-up");
  await expect(page).toHaveTitle("Sign up | CareerLift");

  await page.getByLabel("Email address").fill("emeka@example.com");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("status")).toContainText("Login is not connected yet.");

  await page.getByRole("link", { name: "Log in" }).click();
  await expect(page).toHaveURL("/sign-in");

  await page.getByRole("link", { name: "CareerLift" }).click();
  await expect(page).toHaveURL("/");

  expect(unexpectedRequests).toEqual([]);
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
