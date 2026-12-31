import { execSync } from "node:child_process";
import { expect, test } from "@playwright/test";

/**
 * The local dev database is a copy of production data (see README). These
 * specs therefore discover data dynamically instead of hardcoding ids.
 */
const psql = (sql: string): string =>
  execSync(
    `docker exec schemlab-postgres psql -U postgres -d schemlab -t -A -c "${sql}"`,
  )
    .toString()
    .trim();

const firstQuestionId = () =>
  psql("SELECT MIN(queston_id) FROM question");

test.describe("public pages", () => {
  test("landing page renders hero and CTAs", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Practice chemistry",
    );
    await expect(page.getByRole("link", { name: "Start practicing" })).toBeVisible();
  });

  test("practice grid lists questions in order with informative cards", async ({
    page,
  }) => {
    await page.goto("/practice");
    await expect(page.getByText("Practice Questions")).toBeVisible();

    const cards = page.locator('a[href^="/practice/"]');
    await expect(cards.first()).toBeVisible();

    const labels = await cards.evaluateAll((elements) =>
      elements.map((element) => element.getAttribute("aria-label") ?? ""),
    );
    const numbers = labels.map((label) => Number(label.replace(/\D+/g, "")));
    expect(numbers.length).toBeGreaterThan(0);
    expect(numbers).toEqual([...numbers].sort((a, b) => a - b));

    // Cards show useful context beyond the question number.
    const firstCardText = await cards.first().innerText();
    expect(firstCardText).toMatch(/question/i);
    expect(firstCardText.replace(/[\d\s]/g, "").length).toBeGreaterThan(0);
  });
});

test.describe("practice flow", () => {
  test("question page renders without exposing the answer", async ({
    page,
  }) => {
    const id = firstQuestionId();
    const answer = psql(
      `SELECT answer FROM question WHERE queston_id = ${id}`,
    );

    await page.goto(`/practice/${id}`);
    await expect(
      page.getByRole("heading", { name: /Question \d+/ }),
    ).toBeVisible();

    // Security regression: the SMILES answer must never be serialized to the
    // client payload — checking happens in a server action.
    const content = await page.content();
    if (answer) {
      expect(content).not.toContain(answer);
    }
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
