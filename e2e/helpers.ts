import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import postgres from "postgres";
import { expect, type Locator, type Page } from "@playwright/test";

export const TEST_PASSWORD = "TestPass1!";

export type RoleName = "admin" | "orgAdmin" | "instructor" | "student";

/** The four roles have to match the `role` enum in the database. */
export const ROLE_NAMES: RoleName[] = [
  "admin",
  "orgAdmin",
  "instructor",
  "student",
];

const DATABASE_URL =
  process.env.DATABASE_URL ??
  "postgresql://postgres:password@localhost:5432/schemlab";

let client: ReturnType<typeof postgres> | null = null;

export function db() {
  client ??= postgres(DATABASE_URL, {
    max: 2,
    prepare: false,
    onnotice: () => undefined,
    connect_timeout: 10,
  });
  return client;
}

export async function closeDb() {
  if (client) {
    await client.end({ timeout: 5 });
    client = null;
  }
}

export function uniqueSuffix() {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

let roleIdCache: Promise<Record<RoleName, number>> | null = null;

async function getRoleIds(): Promise<Record<RoleName, number>> {
  roleIdCache ??= (async () => {
    const rows = await db()<{ role_id: number; name: RoleName }[]>`
      SELECT role_id, name FROM role
    `;
    const map = {} as Record<RoleName, number>;
    for (const row of rows) map[row.name] = row.role_id;
    for (const role of ROLE_NAMES) {
      if (!map[role]) throw new Error(`Role ${role} missing from database`);
    }
    return map;
  })();
  return roleIdCache;
}

export interface TestUser {
  id: string;
  name: string;
  email: string;
  password: string;
  role: RoleName;
}

export async function insertUser({
  role,
  suffix,
  email,
  name,
  verified = true,
}: {
  role: RoleName;
  suffix: string;
  email?: string;
  name?: string;
  verified?: boolean;
}): Promise<TestUser> {
  const id = randomUUID();
  const userEmail =
    email ?? `e2e.${role.toLowerCase()}.${suffix}@example.com`;
  const userName = name ?? `E2E ${role} ${suffix}`;
  const hash = bcrypt.hashSync(TEST_PASSWORD, 4);

  await db()`
    INSERT INTO "user" (id, name, email, password, "emailVerified")
    VALUES (${id}, ${userName}, ${userEmail}, ${hash}, ${
      verified ? new Date() : null
    })
  `;

  return { id, name: userName, email: userEmail, password: TEST_PASSWORD, role };
}

export async function assignRole(
  userId: string,
  organizationId: number,
  role: RoleName,
) {
  const roleIds = await getRoleIds();
  await db()`
    INSERT INTO user_organization_role (user_id, role_id, organization_id)
    VALUES (${userId}, ${roleIds[role]}, ${organizationId})
    ON CONFLICT DO NOTHING
  `;
}

export async function insertOrganization({
  uniqueName,
  name,
  createdBy,
  desc,
}: {
  uniqueName: string;
  name: string;
  createdBy: string;
  desc?: string;
}): Promise<number> {
  const rows = await db()<{ organization_id: number }[]>`
    INSERT INTO organization (unique_name, name, description, "userId")
    VALUES (${uniqueName}, ${name}, ${desc ?? null}, ${createdBy})
    RETURNING organization_id
  `;
  return rows[0]!.organization_id;
}

export interface BaseFixture {
  suffix: string;
  users: Record<RoleName, TestUser>;
  orgs: {
    a: number;
    b: number;
    c: number;
    aName: string;
    bName: string;
    cName: string;
  };
}

/**
 * Creates two fresh organizations, three users (one per role plus admin) and
 * the role assignments the permission matrix exercises:
 *   - orgAdmin administers orgA, is only a student in orgB/orgC
 *   - instructor and student belong to orgA
 *   - orgA was created by orgAdmin; orgB/orgC were created by admin
 */
export async function createBaseFixture(): Promise<BaseFixture> {
  const suffix = uniqueSuffix();

  const users = {} as Record<RoleName, TestUser>;
  for (const role of ROLE_NAMES) {
    users[role] = await insertUser({ role, suffix });
  }

  const orgAName = `e2e-org-a-${suffix}`;
  const orgBName = `e2e-org-b-${suffix}`;
  const orgCName = `e2e-org-c-${suffix}`;

  const a = await insertOrganization({
    uniqueName: orgAName,
    name: `E2E Org A ${suffix}`,
    desc: "orgAdmin-owned org",
    createdBy: users.orgAdmin.id,
  });
  const b = await insertOrganization({
    uniqueName: orgBName,
    name: `E2E Org B ${suffix}`,
    desc: "admin-owned org B",
    createdBy: users.admin.id,
  });
  const c = await insertOrganization({
    uniqueName: orgCName,
    name: `E2E Org C ${suffix}`,
    desc: "admin-owned org C",
    createdBy: users.admin.id,
  });

  await assignRole(users.admin.id, a, "admin");
  await assignRole(users.orgAdmin.id, a, "orgAdmin");
  await assignRole(users.orgAdmin.id, b, "student");
  await assignRole(users.orgAdmin.id, c, "student");
  await assignRole(users.instructor.id, a, "instructor");
  await assignRole(users.student.id, a, "student");

  return {
    suffix,
    users,
    orgs: { a, b, c, aName: orgAName, bName: orgBName, cName: orgCName },
  };
}

export async function cleanupBaseFixture(fx: BaseFixture) {
  const userIds = Object.values(fx.users).map((user) => user.id);
  const orgs = await db()<{ organization_id: number }[]>`
    SELECT organization_id FROM organization
    WHERE "userId" = ANY(${userIds})
       OR organization_id = ANY(${[fx.orgs.a, fx.orgs.b, fx.orgs.c]})
  `;
  const orgIds = orgs.map((org) => org.organization_id);
  for (const user of Object.values(fx.users)) {
    await db()`DELETE FROM "verificationToken" WHERE identifier = ${user.email}`;
  }
  // Resource FKs cascade from organizations/users, but delete explicitly so a
  // failed test never leaves orphaned rows behind.
  if (orgIds.length > 0 || userIds.length > 0) {
    await db()`
      DELETE FROM question
      WHERE organization_id = ANY(${orgIds}) OR "userId" = ANY(${userIds})
    `;
    await db()`
      DELETE FROM "set"
      WHERE organization_id = ANY(${orgIds}) OR "userId" = ANY(${userIds})
    `;
    await db()`
      DELETE FROM type
      WHERE organization_id = ANY(${orgIds}) OR "userId" = ANY(${userIds})
    `;
    await db()`
      DELETE FROM level
      WHERE organization_id = ANY(${orgIds}) OR "userId" = ANY(${userIds})
    `;
    if (orgIds.length > 0) {
      await db()`DELETE FROM user_organization_role WHERE organization_id = ANY(${orgIds})`;
      await db()`DELETE FROM organization WHERE organization_id = ANY(${orgIds})`;
    }
  }
  await db()`DELETE FROM user_organization_role WHERE user_id = ANY(${userIds})`;
  await db()`DELETE FROM "user" WHERE id = ANY(${userIds})`;
}

export const RESOURCE_KINDS = [
  "sets",
  "types",
  "levels",
  "questions",
] as const;
export type ResourceKind = (typeof RESOURCE_KINDS)[number];

export type ResourceTag =
  | "aOther"
  | "aInstructor"
  | "bStudent"
  | "bOrgAdmin";

export const RESOURCE_TAGS: ResourceTag[] = [
  "aOther",
  "aInstructor",
  "bStudent",
  "bOrgAdmin",
];

export interface ResourceRow {
  id: number;
  name: string;
  /** Text that uniquely identifies the row's card on the manage page. */
  label: string;
}

export interface PermissionFixture extends BaseFixture {
  resources: Record<ResourceKind, Record<ResourceTag, ResourceRow>>;
}

async function insertSet(
  name: string,
  organizationId: number,
  createdBy: string,
): Promise<number> {
  const rows = await db()<{ set_id: number }[]>`
    INSERT INTO "set" (set_name, set_desc, visibility, organization_id, "userId")
    VALUES (${name}, ${"e2e set " + name}, 'public', ${organizationId}, ${createdBy})
    RETURNING set_id
  `;
  return rows[0]!.set_id;
}

async function insertType(
  name: string,
  organizationId: number,
  createdBy: string,
): Promise<number> {
  const rows = await db()<{ type_id: number }[]>`
    INSERT INTO type (type_name, type_desc, visibility, organization_id, "userId")
    VALUES (${name}, ${"e2e type " + name}, 'public', ${organizationId}, ${createdBy})
    RETURNING type_id
  `;
  return rows[0]!.type_id;
}

async function insertLevel(
  name: string,
  organizationId: number,
  createdBy: string,
): Promise<number> {
  const rows = await db()<{ level_id: number }[]>`
    INSERT INTO level (level_name, level_desc, visibility, organization_id, "userId")
    VALUES (${name}, ${"e2e level " + name}, 'public', ${organizationId}, ${createdBy})
    RETURNING level_id
  `;
  return rows[0]!.level_id;
}

async function insertQuestion({
  marker,
  number,
  organizationId,
  createdBy,
  setId,
  typeId,
  levelId,
  answer = "CCO",
}: {
  marker: string;
  number: number;
  organizationId: number;
  createdBy: string;
  setId: number;
  typeId: number;
  levelId: number;
  answer?: string;
}): Promise<number> {
  const rows = await db()<{ queston_id: number }[]>`
    INSERT INTO question (
      question_number, question, question_desc, level_id, type_id,
      organization_id, answer, set_id, "userId"
    )
    VALUES (
      ${number}, ${`<p>${marker}</p>`}, ${marker}, ${levelId}, ${typeId},
      ${organizationId}, ${answer}, ${setId}, ${createdBy}
    )
    RETURNING queston_id
  `;
  return rows[0]!.queston_id;
}

/**
 * Builds one row per resource kind for each ownership/organization scenario:
 *   aOther       orgA, created by student
 *   aInstructor  orgA, created by instructor
 *   bStudent     orgB, created by student (own row in another org)
 *   bOrgAdmin    orgB, created by orgAdmin (own row; orgAdmin only student there)
 */
export async function createPermissionFixture(): Promise<PermissionFixture> {
  const base = await createBaseFixture();
  const { suffix, users, orgs } = base;

  const resources = {} as Record<
    ResourceKind,
    Record<ResourceTag, ResourceRow>
  >;

  const ownership: Record<
    ResourceTag,
    { org: number; createdBy: string }
  > = {
    aOther: { org: orgs.a, createdBy: users.student.id },
    aInstructor: { org: orgs.a, createdBy: users.instructor.id },
    bStudent: { org: orgs.b, createdBy: users.student.id },
    bOrgAdmin: { org: orgs.b, createdBy: users.orgAdmin.id },
  };

  for (const kind of ["sets", "types", "levels"] as const) {
    resources[kind] = {} as Record<ResourceTag, ResourceRow>;
    for (const tag of RESOURCE_TAGS) {
      const name = `e2e-${kind}-${tag.toLowerCase()}-${suffix}`;
      const { org, createdBy } = ownership[tag];
      const id =
        kind === "sets"
          ? await insertSet(name, org, createdBy)
          : kind === "types"
            ? await insertType(name, org, createdBy)
            : await insertLevel(name, org, createdBy);
      resources[kind][tag] = { id, name, label: name };
    }
  }

  const baseSet = resources.sets.aOther;
  const baseType = resources.types.aOther;
  const baseLevel = resources.levels.aOther;

  resources.questions = {} as Record<ResourceTag, ResourceRow>;
  let number = 1;
  for (const tag of RESOURCE_TAGS) {
    const marker = `e2e-question-${tag.toLowerCase()}-${suffix}`;
    const { org, createdBy } = ownership[tag];
    const id = await insertQuestion({
      marker,
      number: number++,
      organizationId: org,
      createdBy,
      setId: baseSet.id,
      typeId: baseType.id,
      levelId: baseLevel.id,
    });
    resources.questions[tag] = { id, name: marker, label: marker };
  }

  return { ...base, resources };
}

export async function cleanupPermissionFixture(fx: PermissionFixture) {
  await cleanupBaseFixture(fx);
}

/* ----------------------------- DB assertions ---------------------------- */

export async function getOrganization(id: number) {
  const rows = await db()<
    {
      organization_id: number;
      unique_name: string;
      name: string;
      description: string | null;
    }[]
  >`
    SELECT organization_id, unique_name, name, description
    FROM organization WHERE organization_id = ${id}
  `;
  return rows[0] ?? null;
}

export async function getOrganizationByName(uniqueName: string) {
  const rows = await db()<
    { organization_id: number; unique_name: string; name: string }[]
  >`
    SELECT organization_id, unique_name, name
    FROM organization WHERE unique_name = ${uniqueName}
  `;
  return rows[0] ?? null;
}

export async function getSet(id: number) {
  const rows = await db()<
    {
      set_id: number;
      set_name: string;
      set_desc: string | null;
      organization_id: number | null;
    }[]
  >`
    SELECT set_id, set_name, set_desc, organization_id
    FROM "set" WHERE set_id = ${id}
  `;
  return rows[0] ?? null;
}

export async function getType(id: number) {
  const rows = await db()<
    { type_id: number; type_name: string; type_desc: string | null }[]
  >`
    SELECT type_id, type_name, type_desc FROM type WHERE type_id = ${id}
  `;
  return rows[0] ?? null;
}

export async function getLevel(id: number) {
  const rows = await db()<
    { level_id: number; level_name: string; level_desc: string | null }[]
  >`
    SELECT level_id, level_name, level_desc FROM level WHERE level_id = ${id}
  `;
  return rows[0] ?? null;
}

export async function findSetByName(name: string) {
  const rows = await db()<{ set_id: number }[]>`
    SELECT set_id FROM "set" WHERE set_name = ${name}
  `;
  return rows[0]?.set_id ?? null;
}

export async function findTypeByName(name: string) {
  const rows = await db()<{ type_id: number }[]>`
    SELECT type_id FROM type WHERE type_name = ${name}
  `;
  return rows[0]?.type_id ?? null;
}

export async function findLevelByName(name: string) {
  const rows = await db()<{ level_id: number }[]>`
    SELECT level_id FROM level WHERE level_name = ${name}
  `;
  return rows[0]?.level_id ?? null;
}

export async function findQuestionByText(text: string) {
  const rows = await db()<
    {
      queston_id: number;
      question_number: number;
      question: string;
      set_id: number;
    }[]
  >`
    SELECT queston_id, question_number, question, set_id
    FROM question WHERE question LIKE ${"%" + text + "%"}
  `;
  return rows[0] ?? null;
}

export async function getQuestion(id: number) {
  const rows = await db()<
    {
      queston_id: number;
      question_number: number;
      question: string;
      question_desc: string | null;
      answer: string | null;
    }[]
  >`
    SELECT queston_id, question_number, question, question_desc, answer
    FROM question WHERE queston_id = ${id}
  `;
  return rows[0] ?? null;
}

export async function getUserByEmail(email: string) {
  const rows = await db()<
    {
      id: string;
      name: string | null;
      email: string;
      "emailVerified": Date | null;
      password: string | null;
    }[]
  >`
    SELECT id, name, email, "emailVerified", password
    FROM "user" WHERE email = ${email}
  `;
  return rows[0] ?? null;
}

export async function getVerificationToken(email: string) {
  const rows = await db()<{ token: string }[]>`
    SELECT token FROM "verificationToken"
    WHERE identifier = ${email}
    ORDER BY expires DESC
    LIMIT 1
  `;
  return rows[0]?.token ?? null;
}

export async function getMembership(email: string, orgUniqueName: string) {
  const rows = await db()<{ role: string }[]>`
    SELECT r.name AS role
    FROM user_organization_role uor
    JOIN "user" u ON u.id = uor.user_id
    JOIN role r ON r.role_id = uor.role_id
    JOIN organization o ON o.organization_id = uor.organization_id
    WHERE u.email = ${email} AND o.unique_name = ${orgUniqueName}
  `;
  return rows.map((row) => row.role);
}

export async function getOrgRolesOfUser(userId: string) {
  const rows = await db()<{ role: string; org: string }[]>`
    SELECT r.name AS role, o.unique_name AS org
    FROM user_organization_role uor
    JOIN role r ON r.role_id = uor.role_id
    JOIN organization o ON o.organization_id = uor.organization_id
    WHERE uor.user_id = ${userId}
  `;
  return rows;
}

/**
 * Removes everything created through the UI for an email (and any orgs the
 * user created, which cascade to their content).
 */
export async function cleanupByEmail(email: string) {
  await db()`DELETE FROM "verificationToken" WHERE identifier = ${email}`;
  const user = await getUserByEmail(email);
  if (user) {
    const orgs = await db()<{ organization_id: number }[]>`
      SELECT organization_id FROM organization WHERE "userId" = ${user.id}
    `;
    for (const org of orgs) {
      await db()`DELETE FROM organization WHERE organization_id = ${org.organization_id}`;
    }
    await db()`DELETE FROM "user" WHERE id = ${user.id}`;
  }
}

/* --------------------------------- UI ----------------------------------- */

export async function loginUi(
  page: Page,
  email: string,
  password: string = TEST_PASSWORD,
) {
  await page.goto("/auth/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Login", exact: true }).click();
  await expect(page).toHaveURL(/\/app\/home/, { timeout: 20_000 });
}

export async function openManage(
  page: Page,
  resource: "organizations" | ResourceKind,
) {
  await page.goto(`/app/manage/${resource}`);
}

export function manageCard(page: Page, label: string): Locator {
  return page.getByTestId("manage-card").filter({ hasText: label });
}

export async function expectCardActions(
  page: Page,
  label: string,
  actions: { edit: boolean; delete: boolean },
) {
  const card = manageCard(page, label);
  await expect(card).toHaveCount(1);
  await expect(card.getByTestId("edit-btn")).toHaveCount(actions.edit ? 1 : 0);
  await expect(card.getByTestId("delete-btn")).toHaveCount(
    actions.delete ? 1 : 0,
  );
}

export async function pickOption(page: Page, trigger: Locator, name: string) {
  await trigger.click();
  await page.getByRole("option", { name, exact: true }).click();
}

export function capitalizeFirst(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}
