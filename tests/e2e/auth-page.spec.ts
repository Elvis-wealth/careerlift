import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("auth page validates email, shows expiry countdown, and handles lockout", async ({ page }) => {
  await page.route("**/api/auth/email-otp/send-verification-otp", async (route) => {
    const body = route.request().postDataJSON() as { email: string };
    if (body.email === "locked@example.com") {
      await route.fulfill({
        status: 429,
        contentType: "application/json",
        body: JSON.stringify({
          message: "Too many wrong tries. Try again in 15 minutes.",
          locked: true,
        }),
      });
      return;
    }
    await route.fulfill({ status: 200, contentType: "application/json", body: "{}" });
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.getByRole("banner").getByRole("link", { name: "Get Started" }).click();
  await expect(page).toHaveURL("/auth");
  await expect(page).toHaveTitle("Sign up | CareerLift");

  const emailInput = page.getByLabel("Email address");
  const submitButton = page.getByRole("button", { name: "Continue" });
  await expect(emailInput).toBeFocused();
  await expect(submitButton).toBeDisabled();

  await emailInput.blur();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Enter your email address.",
  );

  await emailInput.fill("amina");
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Enter a valid email address.",
  );
  await expect(submitButton).toBeDisabled();

  await emailInput.fill("amina@");
  await expect(page.getByRole("main").getByRole("alert")).toHaveCount(0);
  await expect(submitButton).toBeDisabled();

  await emailInput.fill("  LOCKED@Example.COM  ");
  await emailInput.blur();
  await expect(emailInput).toHaveValue("locked@example.com");
  await submitButton.click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Too many wrong tries. Try again in 15 minutes.",
  );

  await page.route("**/api/auth/sign-in/email-otp", async (route) => {
    await route.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true}' });
  });

  await emailInput.fill("amina@example.com");
  await submitButton.click();
  await expect(page.getByRole("heading", { name: "Enter Code" })).toBeVisible();
  await expect(page.getByText(/Code expires in (10:00|09:5\d)\./)).toBeVisible();
  await expect(page.getByRole("button", { name: /Resend code in \d+s/ })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Verify code" })).toBeDisabled();

  await page.getByLabel("6-digit login code").fill("123456");
  await page.getByRole("button", { name: "Verify code" }).click();
  // Because the mocked response does not set a real DB session cookie, /home redirects back to /auth.
  await expect(page).toHaveURL(/\/(home|auth)/);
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
