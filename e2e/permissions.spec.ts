import { test, expect } from "./fixtures";
import {
  RESOURCE_KINDS,
  RESOURCE_TAGS,
  ROLE_NAMES,
  capitalizeFirst,
  closeDb,
  findLevelByName,
  findQuestionByText,
  findSetByName,
  findTypeByName,
  getLevel,
  getMembership,
  getOrganizationByName,
  getQuestion,
  getSet,
  getType,
  loginUi,
  manageCard,
  openManage,
  pickOption,
  type ResourceTag,
  type RoleName,
} from "./helpers";

test.afterAll(async () => {
  await closeDb();
});

type Actions = { edit: boolean; delete: boolean };

const FULL: Actions = { edit: true, delete: true };
const READ_ONLY: Actions = { edit: false, delete: false };

const orgExpectations: Record<
  RoleName,
  Record<"a" | "b" | "c", Actions | null>
> = {
  admin: { a: FULL, b: FULL, c: FULL },
  orgAdmin: { a: FULL, b: READ_ONLY, c: READ_ONLY },
  instructor: { a: READ_ONLY, b: null, c: null },
  student: { a: READ_ONLY, b: null, c: null },
};

const rowExpectations: Record<
  RoleName,
  Record<ResourceTag, Actions | null>
> = {
  admin: {
    aOther: FULL,
    aInstructor: FULL,
    bStudent: FULL,
    bOrgAdmin: FULL,
  },
  orgAdmin: {
    aOther: FULL,
    aInstructor: FULL,
    bStudent: null,
    bOrgAdmin: FULL,
  },
  instructor: {
    aOther: null,
    aInstructor: FULL,
    bStudent: null,
    bOrgAdmin: null,
  },
  student: {
    aOther: FULL,
    aInstructor: null,
    bStudent: FULL,
    bOrgAdmin: null,
  },
};

async function expectCardActions(
  page: Parameters<typeof manageCard>[0],
  label: string,
  actions: Actions,
) {
  const card = manageCard(page, label);
  await expect(card).toHaveCount(1);
  await expect(card.getByTestId("edit-btn")).toHaveCount(actions.edit ? 1 : 0);
  await expect(card.getByTestId("delete-btn")).toHaveCount(
    actions.delete ? 1 : 0,
  );
}

async function waitForKetcherReady(page: Parameters<typeof manageCard>[0]) {
  await expect
    .poll(
      async () =>
        page.evaluate(() => {
          const ketcher = (
            window as unknown as {
              ketcher?: {
                getSmiles?: () => Promise<string>;
                setMolecule?: (value: string) => Promise<void>;
              };
            }
          ).ketcher;
          return (
            !!ketcher &&
            typeof ketcher.getSmiles === "function" &&
            typeof ketcher.setMolecule === "function"
          );
        }),
      { timeout: 40_000, intervals: [500, 1000, 2000] },
    )
    .toBe(true);
}

async function waitForSmiles(page: Parameters<typeof manageCard>[0]) {
  await expect
    .poll(
      async () =>
        page.evaluate(async () => {
          try {
            const ketcher = (
              window as unknown as {
                ketcher?: { getSmiles: () => Promise<string> };
              }
            ).ketcher;
            if (!ketcher) return "";
            return (await ketcher.getSmiles()) || "";
          } catch {
            return "";
          }
        }),
      { timeout: 40_000, intervals: [500, 1000, 2000] },
    )
    .not.toBe("");
}

test.describe("manage page permission matrix", () => {
  for (const role of ROLE_NAMES) {
    test(`${role} sees only the organizations and resources they can manage`, async ({
      page,
      permFx,
    }) => {
      test.setTimeout(90_000);
      await loginUi(page, permFx.users[role].email, permFx.users[role].password);

      await openManage(page, "organizations");
      await expect(page.getByTestId("create-btn")).toBeVisible();
      const orgNames: Record<"a" | "b" | "c", string> = {
        a: permFx.orgs.aName,
        b: permFx.orgs.bName,
        c: permFx.orgs.cName,
      };
      for (const key of ["a", "b", "c"] as const) {
        const expected = orgExpectations[role][key];
        if (expected) {
          await expectCardActions(page, orgNames[key], expected);
        } else {
          await expect(manageCard(page, orgNames[key])).toHaveCount(0);
        }
      }

      for (const kind of RESOURCE_KINDS) {
        await openManage(page, kind);
        await expect(page.getByTestId("create-btn")).toBeVisible();
        for (const tag of RESOURCE_TAGS) {
          const label = permFx.resources[kind][tag].label;
          const expected = rowExpectations[role][tag];
          if (expected) {
            await expectCardActions(page, label, expected);
          } else {
            await expect(manageCard(page, label)).toHaveCount(0);
          }
        }
      }
    });
  }
});

test.describe("organization account actions", () => {
  test("a student can create, rename, cancel deletion of, and delete their own organization", async ({
    page,
    baseFx,
  }) => {
    test.setTimeout(60_000);
    const user = baseFx.users.student;
    const suffix = baseFx.suffix;
    const uniqueName = `e2e-club-${suffix}`;
    const initialName = `E2E Club ${suffix}`;
    const renamed = `E2E Club Renamed ${suffix}`;

    await loginUi(page, user.email, user.password);
    await openManage(page, "organizations");

    await page.getByTestId("create-btn").click();
    let dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog.getByLabel("Unique Name").fill(uniqueName);
    await dialog.getByLabel("Full Name").fill(initialName);
    await dialog.getByLabel("Description").fill("Created from the E2E suite");
    await dialog.getByRole("button", { name: "Save" }).click();

    await expect(
      page.getByText(`Organization ${uniqueName} Created Successfully`),
    ).toBeVisible();
    const org = await getOrganizationByName(uniqueName);
    expect(org).not.toBeNull();
    expect(org!.name).toBe(initialName);
    expect(await getMembership(user.email, uniqueName)).toEqual(["orgAdmin"]);

    const card = manageCard(page, uniqueName);
    await expect(card).toHaveCount(1);
    await expect(card.getByTestId("edit-btn")).toBeVisible();
    await expect(card.getByTestId("delete-btn")).toBeVisible();

    // Update: unique name is immutable, full name can change.
    await card.getByTestId("edit-btn").click();
    dialog = page.getByRole("dialog");
    await expect(dialog.getByLabel("Unique Name")).toBeDisabled();
    await dialog.getByLabel("Full Name").fill(renamed);
    await dialog.getByRole("button", { name: "Save" }).click();
    await expect(
      page.getByText(`Organization ${uniqueName} Updated Successfully`),
    ).toBeVisible();
    expect((await getOrganizationByName(uniqueName))!.name).toBe(renamed);
    await expect(card).toContainText(renamed);

    // Cancel in the confirmation dialog keeps the organization intact.
    await card.getByTestId("delete-btn").click();
    let alert = page.getByRole("alertdialog");
    await expect(alert).toContainText(`Delete organization ${uniqueName}?`);
    await alert.getByRole("button", { name: "Cancel" }).click();
    await expect(alert).toHaveCount(0);
    expect(await getOrganizationByName(uniqueName)).not.toBeNull();
    await expect(card).toHaveCount(1);

    // Confirming deletes it.
    await card.getByTestId("delete-btn").click();
    alert = page.getByRole("alertdialog");
    await expect(alert).toBeVisible();
    await alert.getByTestId("confirm-delete").click();
    await expect(
      page.getByText(`Organization ${uniqueName} deleted successfully`),
    ).toBeVisible();
    await expect(card).toHaveCount(0);
    expect(await getOrganizationByName(uniqueName)).toBeNull();
  });
});

function rowName(
  row:
    | { set_name?: string; type_name?: string; level_name?: string }
    | null
    | undefined,
) {
  return row?.set_name ?? row?.type_name ?? row?.level_name;
}

const resourceUi = {
  sets: {
    label: "set",
    find: findSetByName,
    get: getSet,
    createdMessage: (name: string) =>
      `Question Set ${name} Created Successfully`,
    updatedMessage: (name: string) =>
      `Question Set ${name} Updated Successfully`,
  },
  types: {
    label: "type",
    find: findTypeByName,
    get: getType,
    createdMessage: (name: string) =>
      `Question Type ${name} Created Successfully`,
    updatedMessage: (name: string) =>
      `Question Type ${name} Updated Successfully`,
  },
  levels: {
    label: "level",
    find: findLevelByName,
    get: getLevel,
    createdMessage: (name: string) => `Level ${name} Created Successfully`,
    updatedMessage: (name: string) => `Level ${name} Updated Successfully`,
  },
} as const;

test.describe("set, type, and level CRUD", () => {
  for (const kind of ["sets", "types", "levels"] as const) {
    test(`a student can create, edit, and delete their own ${resourceUi[kind].label}`, async ({
      page,
      baseFx,
    }) => {
      test.setTimeout(60_000);
      const user = baseFx.users.student;
      const suffix = baseFx.suffix;
      const name = `e2e-own-${kind}-${suffix}`;
      const renamed = `${name}-r`;
      const ui = resourceUi[kind];

      await loginUi(page, user.email, user.password);
      await openManage(page, kind);
      await page.getByTestId("create-btn").click();

      let dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      await dialog.getByLabel("Name").fill(name);
      await dialog.getByLabel("Description").fill(`created ${kind}`);
      // Visibility is first, Organization second.
      await pickOption(
        page,
        dialog.getByRole("combobox").nth(1),
        baseFx.orgs.aName,
      );
      await dialog.getByRole("button", { name: "Save" }).click();

      await expect(page.getByText(ui.createdMessage(name))).toBeVisible();
      const id = await ui.find(name);
      expect(id).not.toBeNull();
      await expectCardActions(page, name, FULL);

      // Edit the name.
      await manageCard(page, name).getByTestId("edit-btn").click();
      dialog = page.getByRole("dialog");
      await expect(dialog.getByLabel("Name")).toHaveValue(name);
      await dialog.getByLabel("Name").fill(renamed);
      await dialog.getByRole("button", { name: "Save" }).click();
      await expect(page.getByText(ui.updatedMessage(renamed))).toBeVisible();

      const updated = await ui.get(id!);
      expect(rowName(updated)).toBe(renamed);
      await expectCardActions(page, renamed, FULL);

      // Cancel keeps it, confirm deletes it.
      const card = manageCard(page, renamed);
      await card.getByTestId("delete-btn").click();
      let alert = page.getByRole("alertdialog");
      await expect(alert).toBeVisible();
      await alert.getByRole("button", { name: "Cancel" }).click();
      await expect(alert).toHaveCount(0);
      expect(await ui.get(id!)).not.toBeNull();

      await card.getByTestId("delete-btn").click();
      alert = page.getByRole("alertdialog");
      await alert.getByTestId("confirm-delete").click();
      await expect(card).toHaveCount(0);
      expect(await ui.get(id!)).toBeNull();
    });
  }

  test("a student can create a set without an organization", async ({
    page,
    baseFx,
  }) => {
    const user = baseFx.users.student;
    const name = `e2e-noorg-set-${baseFx.suffix}`;

    await loginUi(page, user.email, user.password);
    await openManage(page, "sets");
    await page.getByTestId("create-btn").click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog.getByLabel("Name").fill(name);
    await dialog.getByLabel("Description").fill("set without organization");
    // Visibility is first, Organization second.
    await pickOption(
      page,
      dialog.getByRole("combobox").nth(1),
      "No organization",
    );
    await dialog.getByRole("button", { name: "Save" }).click();

    await expect(
      page.getByText(`Question Set ${name} Created Successfully`),
    ).toBeVisible();
    const id = await findSetByName(name);
    expect(id).not.toBeNull();
    expect((await getSet(id!))?.organization_id).toBeNull();
    await expect(manageCard(page, name)).toContainText("No organization");
  });
});

test.describe("orgAdmin and admin overrides", () => {
  test("orgAdmin can edit and delete content another member created in their organization", async ({
    page,
    permFx,
  }) => {
    test.setTimeout(60_000);
    const orgAdmin = permFx.users.orgAdmin;
    const othersSet = permFx.resources.sets.aOther;
    const instructorsSet = permFx.resources.sets.aInstructor;
    const renamed = `${othersSet.name}-adm`;

    await loginUi(page, orgAdmin.email, orgAdmin.password);
    await openManage(page, "sets");

    const card = manageCard(page, othersSet.name);
    await expect(card).toHaveCount(1);
    await card.getByTestId("edit-btn").click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Name").fill(renamed);
    await dialog.getByRole("button", { name: "Save" }).click();
    await expect(
      page.getByText(`Question Set ${renamed} Updated Successfully`),
    ).toBeVisible();
    expect((await getSet(othersSet.id))!.set_name).toBe(renamed);

    const instructorCard = manageCard(page, instructorsSet.name);
    await instructorCard.getByTestId("delete-btn").click();
    const alert = page.getByRole("alertdialog");
    await alert.getByTestId("confirm-delete").click();
    await expect(instructorCard).toHaveCount(0);
    expect(await getSet(instructorsSet.id)).toBeNull();
  });

  test("admin can override ownership for sets and organizations", async ({
    page,
    permFx,
  }) => {
    test.setTimeout(60_000);
    const admin = permFx.users.admin;
    const studentSet = permFx.resources.sets.bStudent;
    const renamed = `${studentSet.name}-adm`;

    await loginUi(page, admin.email, admin.password);
    await openManage(page, "sets");
    await manageCard(page, studentSet.name).getByTestId("edit-btn").click();
    let dialog = page.getByRole("dialog");
    await dialog.getByLabel("Name").fill(renamed);
    await dialog.getByRole("button", { name: "Save" }).click();
    await expect(
      page.getByText(`Question Set ${renamed} Updated Successfully`),
    ).toBeVisible();
    expect((await getSet(studentSet.id))!.set_name).toBe(renamed);

    await manageCard(page, renamed).getByTestId("delete-btn").click();
    await page.getByRole("alertdialog").getByTestId("confirm-delete").click();
    await expect(manageCard(page, renamed)).toHaveCount(0);
    expect(await getSet(studentSet.id)).toBeNull();

    // Admin can rename and delete an organization created by someone else.
    await openManage(page, "organizations");
    const orgBName = permFx.orgs.bName;
    await manageCard(page, orgBName).getByTestId("edit-btn").click();
    dialog = page.getByRole("dialog");
    await dialog.getByLabel("Full Name").fill("Renamed by admin");
    await dialog.getByRole("button", { name: "Save" }).click();
    await expect(
      page.getByText(`Organization ${orgBName} Updated Successfully`),
    ).toBeVisible();
    expect((await getOrganizationByName(orgBName))!.name).toBe(
      "Renamed by admin",
    );

    const orgACard = manageCard(page, permFx.orgs.aName);
    await orgACard.getByTestId("delete-btn").click();
    await page.getByRole("alertdialog").getByTestId("confirm-delete").click();
    await expect(orgACard).toHaveCount(0);
    expect(await getOrganizationByName(permFx.orgs.aName)).toBeNull();
  });
});

test.describe("question permissions and editing", () => {
  test("student cannot open the edit page for another user's question", async ({
    page,
    permFx,
  }) => {
    const student = permFx.users.student;
    const otherQuestion = permFx.resources.questions.aInstructor;
    await loginUi(page, student.email, student.password);
    await page.goto(`/app/question?action=update&question=${otherQuestion.id}`);
    await expect(
      page.getByText(
        "Question not found or you do not have permission to edit it.",
      ),
    ).toBeVisible();
  });

  test("student can delete their own question only after confirming", async ({
    page,
    permFx,
  }) => {
    test.setTimeout(60_000);
    const student = permFx.users.student;
    const question = permFx.resources.questions.aOther;

    await loginUi(page, student.email, student.password);
    await openManage(page, "questions");

    const card = manageCard(page, question.label);
    await expect(card).toHaveCount(1);
    await card.getByTestId("delete-btn").click();

    let alert = page.getByRole("alertdialog");
    await expect(alert).toContainText("Delete question");
    await alert.getByRole("button", { name: "Cancel" }).click();
    await expect(alert).toHaveCount(0);
    expect(await getQuestion(question.id)).not.toBeNull();

    await card.getByTestId("delete-btn").click();
    alert = page.getByRole("alertdialog");
    await alert.getByTestId("confirm-delete").click();
    await expect(card).toHaveCount(0);
    expect(await getQuestion(question.id)).toBeNull();
  });

  test("student can update their own question through the editor", async ({
    page,
    permFx,
  }) => {
    test.setTimeout(90_000);
    const student = permFx.users.student;
    const question = permFx.resources.questions.aOther;
    const newNumber = "4242";

    await loginUi(page, student.email, student.password);
    await page.goto(`/app/question?action=update&question=${question.id}`);
    await expect(
      page.getByRole("heading", { name: "Question" }),
    ).toBeVisible();
    await expect(page.getByLabel("Question Number")).toHaveValue("1");

    await waitForKetcherReady(page);
    await waitForSmiles(page);

    await page.getByLabel("Question Number").fill(newNumber);
    await page.getByRole("button", { name: "Submit" }).click();
    await expect(
      page.getByText(`Question ${newNumber} Updated Successfully`),
    ).toBeVisible({ timeout: 20_000 });

    const updated = await getQuestion(question.id);
    expect(updated).not.toBeNull();
    expect(updated!.question_number).toBe(Number(newNumber));
    expect(updated!.question).toContain(question.label);
    expect(updated!.answer).toBeTruthy();
  });

  test("student can create a question in their own set through the editor", async ({
    page,
    permFx,
  }) => {
    test.setTimeout(120_000);
    const student = permFx.users.student;
    const suffix = permFx.suffix;
    const marker = `e2e-created-question-${suffix}`;
    const setRow = permFx.resources.sets.aOther;
    const typeRow = permFx.resources.types.aOther;
    const levelRow = permFx.resources.levels.aOther;

    await loginUi(page, student.email, student.password);
    await openManage(page, "questions");
    await page.getByTestId("create-btn").click();
    await expect(page).toHaveURL(/\/app\/question\?action=create/);

    await pickOption(
      page,
      page.getByLabel("Question Set"),
      capitalizeFirst(setRow.name),
    );
    await pickOption(
      page,
      page.getByLabel("Question Type"),
      capitalizeFirst(typeRow.name),
    );
    await pickOption(
      page,
      page.getByLabel("Question Level"),
      capitalizeFirst(levelRow.name),
    );

    const editor = page.locator(".ProseMirror");
    await editor.click();
    await editor.fill(marker);

    await waitForKetcherReady(page);
    await page.evaluate(async () => {
      const ketcher = (
        window as unknown as {
          ketcher: { setMolecule: (value: string) => Promise<void> };
        }
      ).ketcher;
      await ketcher.setMolecule("CCO");
    });
    await waitForSmiles(page);

    await page.getByRole("button", { name: "Submit" }).click();
    await expect(
      page.getByText(/Question \d+ Created Successfully/),
    ).toBeVisible({ timeout: 20_000 });

    const created = await findQuestionByText(marker);
    expect(created).not.toBeNull();
    expect(created!.set_id).toBe(setRow.id);
  });
});
