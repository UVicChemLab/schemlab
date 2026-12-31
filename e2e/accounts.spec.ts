import bcrypt from "bcryptjs";
import { test, expect } from "./fixtures";
import {
  ROLE_NAMES,
  cleanupByEmail,
  closeDb,
  getMembership,
  getUserByEmail,
  getVerificationToken,
  loginUi,
  uniqueSuffix,
} from "./helpers";

test.afterAll(async () => {
  await closeDb();
});

test.describe("account lifecycle", () => {
  test("self-registration creates a student, verification enables login", async ({
    page,
    baseFx,
  }) => {
    test.setTimeout(60_000);
    const suffix = uniqueSuffix();
    const email = `e2e.register.${suffix}@example.com`;
    const name = `E2E Register ${suffix}`;
    const password = "RegisterPass1!";

    try {
      await page.goto("/auth/register");
      await page.getByLabel("Name").fill(name);
      await page.getByLabel("Email").fill(email);
      await page.getByLabel("Password").fill(password);

      // Pick one of the fixture organizations (not the shared prod org) so the
      // membership row is isolated with the rest of the test data.
      await page.getByRole("combobox").click();
      await page.getByRole("option", { name: baseFx.orgs.aName }).click();

      await page.getByRole("button", { name: "Create an account" }).click();
      await expect(page.getByText("Confirmation email sent!")).toBeVisible({
        timeout: 30_000,
      });

      const created = await getUserByEmail(email);
      expect(created).not.toBeNull();
      expect(created!.name).toBe(name);
      expect(created!.emailVerified).toBeNull();
      // Self-service registration is always a student, never elevated.
      expect(await getMembership(email, baseFx.orgs.aName)).toEqual([
        "student",
      ]);

      // Unverified accounts cannot log in yet.
      await page.goto("/auth/login");
      await page.getByLabel("Email").fill(email);
      await page.getByLabel("Password", { exact: true }).fill(password);
      await page.getByRole("button", { name: "Login", exact: true }).click();
      await expect(page.getByText("Confirmation email Sent!")).toBeVisible({
        timeout: 30_000,
      });
      await expect(page).toHaveURL(/\/auth\/login/);

      // Clicking the emailed verification link verifies the account.
      const token = await getVerificationToken(email);
      expect(token).not.toBeNull();
      await page.goto(`/auth/new-verification?token=${token}`);
      await expect(page.getByText("Email verified!")).toBeVisible();

      const verified = await getUserByEmail(email);
      expect(verified!.emailVerified).not.toBeNull();
      expect(await getVerificationToken(email)).toBeNull();

      await loginUi(page, email, password);
      await expect(
        page.getByRole("heading", { name: /Welcome back/ }),
      ).toBeVisible();
    } finally {
      await cleanupByEmail(email);
    }
  });

  for (const role of ROLE_NAMES) {
    test(`${role} can update name and password on the profile page`, async ({
      page,
      baseFx,
    }) => {
      test.setTimeout(60_000);
      const user = baseFx.users[role];
      const newName = `${user.name} Renamed`;
      const newPassword = "NewTestPass1!";

      await loginUi(page, user.email, user.password);
      await page.goto("/app/profile");
      await expect(page.getByText("Profile")).toBeVisible();

      await page.getByLabel("Name").fill(newName);
      await page.getByRole("button", { name: "Save" }).click();
      await expect(page.getByText("Profile Updated!")).toBeVisible();

      const afterName = await getUserByEmail(user.email);
      expect(afterName!.name).toBe(newName);

      // Wrong current password shows the inline error and leaves it unchanged.
      await page.getByLabel("Password", { exact: true }).fill("WrongPass1!");
      await page.getByLabel("New Password").fill(newPassword);
      await page.getByRole("button", { name: "Save" }).click();
      await expect(page.getByText("Incorrect password!")).toBeVisible();

      // Correct current password rotates the hash.
      await page.getByLabel("Password", { exact: true }).fill(user.password);
      await page.getByLabel("New Password").fill(newPassword);
      await page.getByRole("button", { name: "Save" }).click();
      await expect(page.getByText("Profile Updated!")).toBeVisible();

      const updated = await getUserByEmail(user.email);
      expect(bcrypt.compareSync(newPassword, updated!.password!)).toBe(true);

      // The new password works for a fresh login.
      await page.context().clearCookies();
      await loginUi(page, user.email, newPassword);
      await expect(
        page.getByRole("heading", { name: /Welcome back/ }),
      ).toBeVisible();
    });
  }

  test("profile lets a user join an organization and change email with re-verification", async ({
    page,
    baseFx,
  }) => {
    test.setTimeout(60_000);
    const user = baseFx.users.student;
    const newEmail = `e2e.updated.${baseFx.suffix}@example.com`;

    try {
      await loginUi(page, user.email, user.password);
      await page.goto("/app/profile");

      // Join orgB through the combobox picker.
      await page.getByRole("combobox").click();
      await page.getByPlaceholder("Search organization...").fill(baseFx.orgs.bName);
      await page.getByRole("option", { name: baseFx.orgs.bName }).click();
      await page.getByRole("button", { name: "Save" }).click();
      await expect(page.getByText("Profile Updated!")).toBeVisible();

      expect(await getMembership(user.email, baseFx.orgs.bName)).toEqual([
        "student",
      ]);
      await expect(
        page.getByRole("cell", { name: baseFx.orgs.bName }),
      ).toBeVisible();

      // Changing the email marks the account unverified and sends a link.
      await page.getByLabel("Email").fill(newEmail);
      await page.getByRole("button", { name: "Save" }).click();
      await expect(page.getByText("Verification email sent!")).toBeVisible({
        timeout: 30_000,
      });

      expect(await getUserByEmail(user.email)).toBeNull();
      const pending = await getUserByEmail(newEmail);
      expect(pending).not.toBeNull();
      expect(pending!.emailVerified).toBeNull();

      const token = await getVerificationToken(newEmail);
      expect(token).not.toBeNull();
      await page.goto(`/auth/new-verification?token=${token}`);
      await expect(page.getByText("Email verified!")).toBeVisible();
      expect((await getUserByEmail(newEmail))!.emailVerified).not.toBeNull();

      await page.context().clearCookies();
      await loginUi(page, newEmail, user.password);
      await expect(
        page.getByRole("heading", { name: /Welcome back/ }),
      ).toBeVisible();
    } finally {
      await cleanupByEmail(newEmail);
    }
  });
});
