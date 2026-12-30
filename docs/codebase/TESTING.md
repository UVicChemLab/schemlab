# Testing Patterns

## Core Sections (Required)

### 1) Test Stack and Commands

- Primary test framework: **none configured** — there is no test runner, no test
  script in `package.json`, and no test files anywhere in the repository
- Assertion/mocking tools: none
- Commands:

```bash
# No test command exists. Current quality gates are:
mise run typecheck   # tsc --noEmit
mise run lint        # eslint .
mise run build       # next build (compile + page-data generation)
```

### 2) Test Layout

- Test file placement pattern: N/A — scan found no `test/`, `tests/`, `__tests__/`,
  `*.test.*`, or `*.spec.*` files (see `docs/codebase/.codebase-scan.txt`)
- Naming convention: N/A
- Setup files: none

### 3) Test Scope Matrix

| Scope | Covered? | Typical target | Notes |
|-------|----------|----------------|-------|
| Unit | no | — | [TODO] candidate: `lib/utils.ts`, `lib/formSchemas.ts`, permission matrix in `server/auth/permissions.ts` |
| Integration | no | — | [TODO] candidate: db call helpers in `server/db/calls/*` against the local Docker Postgres |
| E2E | no | — | [TODO] candidate: auth flows, practice flow (draw → submit), manage CRUD; manual smoke testing is the current substitute |

### 4) Mocking and Isolation Strategy

- Main mocking approach: N/A
- Isolation guarantees: N/A
- Common failure mode in tests: N/A

### 5) Coverage and Quality Signals

- Coverage tool + threshold: none configured
- Current reported coverage: N/A (0% — no tests exist)
- Known gaps/flaky areas: everything; the highest-value untested surfaces are the
  auth flows (`src/actions/login.ts` two-factor/verification branching), the
  permission matrix (`src/server/auth/permissions.ts`), and the practice answer
  flow (`src/components/question/PracticeCard.tsx` — highest-churn component of the
  last 90 days per the scan)
- Current verification practice (de facto): typecheck + lint + production build +
  manual dev-server smoke testing (documented in `PLAN.md` Phase 5)

### 6) Evidence

- `package.json` (no `test` script; only build/db/lint/start/typecheck/dev)
- `docs/codebase/.codebase-scan.txt` ("PERFORMANCE & TESTING: No performance testing
  configs detected"; no test files in directory tree)
- `PLAN.md` Phase 0 ("no tests exist; we rely on typecheck + build + manual smoke tests")
