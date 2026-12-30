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
- Setup: `vitest.setup.ts` seeds dummy env vars so `src/env.js` validation passes
  without real credentials; DB-heavy modules are mocked per-test (no service contact)

### 3) Test Scope Matrix

| Scope | Covered? | Typical target | Notes |
|-------|----------|----------------|-------|
| Unit | yes | Permission matrix (`server/auth/permissions.test.ts`), Zod schemas (`lib/formSchemas.test.ts`) | Pure logic, fast (35 tests, <1s) |
| Integration (action layer) | yes | Server actions with mocked db calls (`actions/question.test.ts`) | Verifies auth + permission enforcement + answer-check flow |
| E2E | smoke only | Public pages, practice page (incl. answer-exposure regression check), auth guard redirects, legacy redirects, 404, auth pages render | `e2e/smoke.spec.ts`; requires local Docker Postgres with seeded data |
| E2E (deep) | no | Drawing in Ketcher and submitting (canvas automation), OAuth/email flows | [TODO] — needs a strategy for the canvas editor and real OAuth credentials |

### 4) Mocking and Isolation Strategy

- Main mocking approach: `vi.mock` module factories for the db call layer
  (`~/server/db/calls/crud`) and session lookup (`~/actions/profile`) — actions under
  test are exercised with their real permission logic
- Isolation: `beforeEach(vi.clearAllMocks)`; each test sets its own mock return values
- Common failure mode: tests must encode the *actual* permission matrix (e.g. the
  current matrix grants `questions.update/delete` to instructor/student as plain
  `true` — see notes in `permissions.test.ts` and CONCERNS.md)

### 5) Coverage and Quality Signals

- Coverage tool + threshold: none configured (Vitest coverage available via
  `vitest run --coverage`; not wired into CI)
- Current reported coverage: N/A
- Known gaps/flaky areas: no CI pipeline exists to run the suites; E2E depends on the
  local Docker Postgres having the seeded test question (id 4, answer `CCO`);
  Ketcher canvas interaction untested
- Regression guards worth knowing: `e2e/smoke.spec.ts` asserts the practice page
  payload does NOT contain the SMILES answer (protects the server-side answer
  checking fix)

### 6) Evidence

- `vitest.config.ts`, `vitest.setup.ts`, `playwright.config.ts`, `e2e/smoke.spec.ts`
- `src/server/auth/permissions.test.ts`, `src/lib/formSchemas.test.ts`,
  `src/actions/question.test.ts`
- `package.json` (`test`, `test:e2e` scripts), `mise.toml` (`test`, `test-e2e` tasks)
