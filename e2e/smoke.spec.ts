import { expect, test } from "@playwright/test";

test.describe("public pages", () => {
  test("landing page renders hero and CTAs", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Practice chemistry",
    );
    await expect(page.getByRole("link", { name: "Start practicing" })).toBeVisible();
  });

  test("practice grid lists seeded questions", async ({ page }) => {
    await page.goto("/practice");
    await expect(page.getByText("Practice Questions")).toBeVisible();
    await expect(
      page.getByRole("link", { name: /practice question 1/i }),
    ).toBeVisible();
  });
});

test.describe("practice flow", () => {
  test("question page renders without exposing the answer", async ({
    page,
  }) => {
    await page.goto("/practice/4");
    await expect(page.getByRole("heading", { name: "Question 1" })).toBeVisible();
    await expect(page.getByText("Draw the structure of ethanol.")).toBeVisible();

    // Security regression: the SMILES answer must never be serialized to the
    // client payload — checking happens in a server action.
    const content = await page.content();
    expect(content).not.toContain("CCO");
  });
});

test.describe("routing and auth guard", () => {
  test("unauthenticated /app/home redirects to login with callbackUrl", async ({
    page,
  }) => {
    await page.goto("/app/home");
    await expect(page).toHaveURL(/\/auth\/login\?callbackUrl=%2Fapp%2Fhome/);
    await expect(page.getByText("Welcome back")).toBeVisible();
  });

  test("legacy /home redirects to /practice", async ({ page }) => {
    const response = await page.goto("/home");
    expect(response?.status()).toBe(200);
    await expect(page).toHaveURL(/\/practice$/);
  });

  test("legacy /chempuzz/home forwards to /app/home, which guards to login", async ({
    page,
  }) => {
    await page.goto("/chempuzz/home");
    await expect(page).toHaveURL(/\/auth\/login\?callbackUrl=%2Fapp%2Fhome/);
  });

  test("unknown routes are gated to login for unauthenticated visitors", async ({
    page,
  }) => {
    // The proxy treats unknown paths as protected; the 404 page is reachable
    // once signed in.
    await page.goto("/definitely-not-a-real-page");
    await expect(page).toHaveURL(/\/auth\/login/);
  });
});

test.describe("auth pages", () => {
  test("login page renders the branded card with OAuth options", async ({
    page,
  }) => {
    await page.goto("/auth/login");
    await expect(page.getByText("Welcome back")).toBeVisible();
    await expect(page.getByPlaceholder("john.doe@example.com")).toBeVisible();
  });

  test("register page renders the form", async ({ page }) => {
    await page.goto("/auth/register");
    await expect(
      page.getByRole("button", { name: "Create an account" }),
    ).toBeVisible();
  });
});
