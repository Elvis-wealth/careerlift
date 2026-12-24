import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("auth page validates emails and sends nothing", async ({ page }) => {
  const unexpectedRequests: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/auth") || request.method() === "POST") {
      unexpectedRequests.push(`${request.method()} ${request.url()}`);
    }
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.getByRole("banner").getByRole("link", { name: "Get Started" }).click();
  await expect(page).toHaveURL("/auth");
  await expect(page).toHaveTitle("Sign up | CareerLift");

  const emailInput = page.getByLabel("Email address");
  await emailInput.focus();
  await emailInput.blur();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Enter your email address.",
  );

  await emailInput.fill("amina");
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Enter a valid email address.",
  );

  await emailInput.fill("amina@");
  await expect(page.getByRole("main").getByRole("alert")).toHaveCount(0);

  await emailInput.fill("bad-email");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Enter a valid email address.",
  );

  await emailInput.fill("  AMINA@Example.COM  ");
  await emailInput.blur();
  await expect(emailInput).toHaveValue("amina@example.com");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("status")).toContainText("Login is not connected yet.");

  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL("/auth");
  await expect(page).toHaveTitle("Log in | CareerLift");

  await page.getByLabel("Email address").fill("emeka@example.com");
  await page.getByRole("button", { name: "Send login code" }).click();
  await expect(page.getByRole("status")).toContainText("Login is not connected yet.");

  await page.getByRole("button", { name: "Create an account" }).click();
  await expect(page).toHaveTitle("Sign up | CareerLift");

  await page.getByRole("link", { name: "CareerLift" }).click();
  await expect(page).toHaveURL("/");
  await expect(page).toHaveTitle("CareerLift — Fix your CV and cover letters");

  expect(unexpectedRequests).toEqual([]);
});

test("auth page avoids sideways scroll and passes accessibility checks", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 800 });
  await page.goto("/auth");
  await expect(page.getByRole("heading", { name: "Get Started" })).toBeVisible();

  for (const width of [320, 360, 768, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflow, `Overflow on auth page at ${width}px`).toBe(false);
  }

  await page.setViewportSize({ width: 1440, height: 800 });
  const signUpAxe = await new AxeBuilder({ page }).analyze();
  expect(signUpAxe.violations, "Axe violations on sign-up view").toEqual([]);

  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByRole("heading", { name: "Log in" })).toBeVisible();
  const signInAxe = await new AxeBuilder({ page }).analyze();
  expect(signInAxe.violations, "Axe violations on sign-in view").toEqual([]);
});
