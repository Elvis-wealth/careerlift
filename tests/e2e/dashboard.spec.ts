import { expect, test } from "@playwright/test";

test("unauthenticated visitor is redirected from /home to /auth", async ({ page }) => {
  await page.goto("/home");
  await expect(page).toHaveURL("/auth");
  await expect(page.getByRole("heading", { name: "Get Started" })).toBeVisible();
});

test("dashboard rejects an invalid session cookie and redirects to /auth", async ({
  context,
  page,
}) => {
  await context.addCookies([
    {
      name: "careerlift_session",
      value: "not-a-real-session-token",
      domain: "127.0.0.1",
      path: "/",
    },
  ]);

  await page.goto("/home");
  await expect(page).toHaveURL("/auth");
  await expect(page.getByRole("heading", { name: "Get Started" })).toBeVisible();
});
