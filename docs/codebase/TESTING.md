# Testing Patterns

## Core Sections (Required)

### 1) Test Stack and Commands

- Primary test framework: **Vitest 5** (unit/integration, node environment) and
  **Playwright** (E2E smoke, Chromium)
- Assertion/mocking tools: `vitest` `expect`, `vi.fn()`/`vi.mock()` module mocks
- Commands:

```bash
mise run test         # vitest run (unit tests, src/**/*.test.ts)
mise run test-e2e     # playwright test (starts dev server via webServer config)
mise run typecheck    # tsc --noEmit
mise run lint         # eslint .
```

### 2) Test Layout

- Unit tests are co-located with source as `*.test.ts` (`src/**/*.test.ts`, glob in
  `vitest.config.ts`)
- E2E specs live in `e2e/*.spec.ts` (`testDir` in `playwright.config.ts`)
- Playwright fixtures live in `e2e/fixtures.ts` and `e2e/helpers.ts`; they create
  uniquely suffixed DB rows with direct `postgres` + `bcryptjs` access and clean
  them up in teardown
- Setup: `vitest.setup.ts` seeds dummy env vars so `src/env.js` validation passes
  without real credentials; DB-heavy modules are mocked per-test (no service contact)

### 3) Test Scope Matrix

| Scope | Covered? | Typical target | Notes |
|-------|----------|----------------|-------|
| Unit | yes | Permission matrix (`server/auth/permissions.test.ts`), Zod schemas (`lib/formSchemas.test.ts`), registration action (`actions/register.test.ts`) | Pure logic, fast (51 tests total, ~1s) |
| Integration (action layer) | yes | Server actions with mocked db calls (`actions/question.test.ts`, `actions/register.test.ts`) | Verifies auth + role forcing + permission enforcement + answer-check flow |
| E2E | yes | Public pages, practice page (incl. answer-exposure regression check), auth guards/redirects, account lifecycle for all four roles, profile name/password/join-org/email-reverification, permission matrix visibility, set/type/level/org/question CRUD with delete confirmations, creating a set without an organization, question editor via Ketcher | `e2e/smoke.spec.ts` (9), `e2e/accounts.spec.ts` (6), `e2e/permissions.spec.ts` (15); requires local Docker Postgres with roles and seeded data |
| E2E (deep) | partial | Drawing directly on the Ketcher canvas, real OAuth provider, real Resend email delivery | Tests drive `window.ketcher.setMolecule()/getSmiles()` instead of pointer-drawing on canvas; registration verification reads the token from the DB; email sends are tolerated failures |

### 4) Mocking and Isolation Strategy

- Main mocking approach: `vi.mock` module factories for the db call layer
  (`~/server/db/calls/crud`) and session lookup (`~/actions/profile`) — actions under
  test are exercised with their real permission logic
- Isolation: `beforeEach(vi.clearAllMocks)`; each test sets its own mock return values
- E2E isolation: each Playwright test gets a unique run suffix (`uniqueSuffix()`);
  `baseFx` creates isolated orgs a/b/c and four role users; `permFx` adds four resource
  rows per kind (`aOther`, `aInstructor`, `bStudent`, `bOrgAdmin`). Teardown deletes
  any created question/set/type/level/user_organization_role/organization/user/token
  rows so the local prod-copy data is never modified or left polluted
- Common failure mode: tests must encode the *actual* permission matrix (see
  `src/server/auth/permissions.ts`; admin can manage all rows, orgAdmin manages rows
  in their orgs plus their own, instructor/student manage only rows they created)

### 5) Coverage and Quality Signals

- Coverage tool + threshold: none configured (Vitest coverage available via
  `vitest run --coverage`; not wired into CI)
- Current reported coverage: N/A
- Known gaps/flaky areas: no CI pipeline exists to run the suites. E2E requires the
  local Docker Postgres to have the `admin`/`orgAdmin`/`instructor`/`student` roles
  provisioned (tests assume them; they create their own users/orgs) and uses
  `fullyParallel` workers, so keep fixture suffixes unique. `e2e/smoke.spec.ts` also
  depends on the seeded practice question.
- Regression guards worth knowing: `e2e/smoke.spec.ts` asserts the practice page
  payload does NOT contain the SMILES answer (protects server-side answer checking);
  `e2e/accounts.spec.ts` asserts self-registration always creates a `student`;
  `e2e/permissions.spec.ts` covers delete confirmation dialogs (no single-click
  destructive actions), role-specific manage-page visibility, admin/orgAdmin overrides,
  and the question editor create/update flow (including Ketcher provider stability
  while typing in the form)

### 6) Evidence

- `vitest.config.ts`, `vitest.setup.ts`, `playwright.config.ts`
- `e2e/smoke.spec.ts`, `e2e/accounts.spec.ts`, `e2e/permissions.spec.ts`,
  `e2e/fixtures.ts`, `e2e/helpers.ts`
- `src/server/auth/permissions.test.ts`, `src/lib/formSchemas.test.ts`,
  `src/actions/question.test.ts`, `src/actions/register.test.ts`
- `package.json` (`test`, `test:e2e` scripts), `mise.toml` (`test`, `test-e2e` tasks)
