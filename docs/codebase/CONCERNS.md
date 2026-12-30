# Codebase Concerns

## Core Sections (Required)

### 1) Top Risks (Prioritized)

| Severity | Concern | Evidence | Impact | Suggested action |
|----------|---------|----------|--------|------------------|
| high | Question answers are exposed to clients: `/practice/:id` is public, the page passes the full `Question` row (including `answer` SMILES) to the client-side `PracticeCard`, which compares answers in the browser and renders the solution in Ketcher after 5 failed attempts | `src/app/(public)/practice/[id]/page.tsx`, `src/components/question/PracticeCard.tsx` (`onSubmit` compares `values.answer === question.answer`), `src/proxy.ts` + `src/lib/routes.ts` (public route) | Anyone can read solutions from the RSC/network payload — practice grading is trivially bypassable | Move answer checking to a server action that returns only correct/incorrect; never serialize `answer` to the client |
| high | Server actions don't enforce the permission matrix; `deleteQuestionAction` doesn't even require authentication | `src/actions/question.ts` (`createQuestionAction`/`updateQuestionAction` check only `getCurrentUser()`; `deleteQuestionAction` has no checks) vs UI-side gating in `src/components/question/ManageQuestion.tsx` (`hasPermission(...)`) | Authenticated users can create/update/delete others' content by calling actions directly; unauthenticated callers can delete questions | Call `hasPermission()` inside every mutating action (it is designed for server use and works with `ExtendedUser` from session) |
| high | The `role` table is never seeded — migrations create it empty, and `createUserOrganizationRole` silently no-ops when the role lookup fails | `drizzle/0000_flat_lady_vermin.sql` (creates `role`, no INSERTs), `src/server/db/calls/auth.ts` (`createUserOrganizationRole` returns `undefined` if org/role lookup misses) | New sign-ups get no org role unless roles were seeded manually in each environment; permission checks then behave unpredictably | Add a seed script/task (`mise run db-seed`) inserting the four roles + the default `ChemPuzz` organization |
| med | `login.ts` imports Next.js internal module `next/dist/client/components/redirect-error` | `src/actions/login.ts` line 21 | Breaks silently on Next.js minor upgrades (it typechecks today on 16.5.3, but it is not public API) | Replace with Auth.js's own error typing or a try/catch on `NEXT_REDIRECT` digest |
| med | Raw DB error messages are returned to clients in result `message` fields and shown in toasts | e.g. `src/server/db/calls/crud.ts` (`Error: ${errorMessage}`), `auth.ts` same pattern | Leaks schema/internal details to end users | Log full error server-side; return generic user-facing messages |
| med | `getAllOrganizations` is exposed as a `"use server"` export invoked from the profile page client component | `src/server/db/calls/auth.ts` (`"use server"` header), `src/app/app/profile/page.tsx` (`useEffectOnce` fetch) | Any authenticated user can enumerate every organization (fine today; would matter if orgs are meant to be private) | Filter to public orgs or proxy through an action with visibility rules |

### 2) Technical Debt

| Debt item | Why it exists | Where | Risk if ignored | Suggested fix |
|-----------|---------------|-------|-----------------|---------------|
| Mixed file-naming conventions (kebab vs Pascal vs `Mode-Toggle` style) | Accumulated history + shadcn CLI generations | `src/components/**` | Friction when locating files; inconsistent new-file choices | Adopt kebab-case (shadcn current style) in one sweep |
| shadcn CLI-generated components use different import sources (`cn` package, `radix-ui` monolith) than the rest of the codebase (`~/lib/utils`, `@radix-ui/react-*`) | `shadcn add` pulled the new registry's default deps | `src/components/ui/sheet.tsx`, `skeleton.tsx`, `alert.tsx` | Two competing conventions for primitives; extra deps (`cn`, `radix-ui`) exist only for 3 files | Re-point the 3 files to `~/lib/utils` + scoped packages and drop `cn`/`radix-ui` deps, or migrate all primitives to the new registry intentionally |
| Unused schema + dead code: `answer` table, `getUserCount` (no callers), unused UI primitives (`menubar`, `navigation-menu` after navbar rewrite), `components/auth/user-info.tsx` | Feature evolution left originals behind | `src/server/db/schema.ts`, `src/server/db/calls/auth.ts`, `src/components/ui/menubar.tsx`, `src/components/ui/navigation-menu.tsx`, `src/components/auth/user-info.tsx` | Confuses contributors; lint warnings (21 currently) | Delete dead exports/tables (table drop needs a migration). Note: `toggle-group`/`ToggleButtonGroup`/`togglegroups` are NOT dead — used by the text-editor Toolbar |
| `before-upgrade-deps.txt` stale artifact from a pre-modernization upgrade | Kept as reference during dependency work | repo root | Noise | Delete (or commit under `docs/` if wanted as history) |
| README claims "open source" but no LICENSE file exists | License never added | `README.md` ("License" section), no `LICENSE*` in root | "Open source" is not legally meaningful without a license; contributors have no terms | Add a LICENSE (e.g. MIT) matching the intent in the README |
| `drizzle-kit generate` requires interactive TTY with kit 0.31 (snapshot diff prompt against the existing 0000 snapshot) | Kit version upgraded during modernization; schema unchanged | `drizzle/meta/`, noted in `PLAN.md` | Schema changes can't generate migrations in non-interactive CI | Regenerate a clean baseline snapshot when schema next changes, or pin a kit version without the prompt |
| No pagination on question/org queries | Small data volumes so far | `getAllQuestions`, `getAllOrganizations` | Slow pages at scale | Add `limit/offset` or cursor pagination when sets grow |

### 3) Security Concerns

| Risk | OWASP category (if applicable) | Evidence | Current mitigation | Gap |
|------|--------------------------------|----------|--------------------|-----|
| Answers shipped to client (see Top Risks) | A01 Broken Access Control (info exposure) | `PracticeCard.tsx`, public route config | None | Server-side checking |
| Missing server-side authorization on actions | A01 Broken Access Control | `src/actions/question.ts` | UI-level `hasPermission` gating only | Enforce in actions |
| Unseeded roles → authz decisions on empty data | A01 | `drizzle/0000_*.sql`, `auth.ts` | None found | Seed script |
| Raw error text to UI | A05 Security Misconfiguration (info disclosure) | `crud.ts`/`auth.ts` message strings | None | Sanitize messages |
| bcrypt cost 10, password policy via Zod (8–20 chars, classes) | A07 Auth Failures (minor) | `src/actions/register.ts`, `src/lib/formSchemas.ts` | Works; hashing present | Consider cost 12+ and rate limiting on login |
| No rate limiting on login/reset/verification actions | A07 | `src/actions/login.ts`, `reset.ts` | None | Add throttling (e.g. middleware or action-level counters) |
| 2FA flow is partially implemented (enabled flag + token emails, no TOTP/webauthn) | N/A | `src/actions/login.ts`, `schema.ts` (`isTwoFactorEnabled`) | Documented as scaffolding | Complete or disable the toggle in profile UI |

### 4) Performance and Scaling Concerns

| Concern | Evidence | Current symptom | Scaling risk | Suggested improvement |
|---------|----------|-----------------|--------------|----------------------|
| Full-table fetches for questions/orgs/sets on every page load | `crud.ts` (`getAllQuestions` etc.), `/app/home` fetches all questions | Fine at current scale | Large orgs → heavy RSC payloads | Paginate/filter by current org visibility |
| Practice/question pages load the Ketcher editor, a large client-only bundle | `PracticeCard.tsx` + `QuestionCard.tsx` both `dynamic(() => import("~/components/sketcher/editor"), { ssr: false })` | Slower first paint on practice route | Mobile users on slow networks | Keep ssr:false + prefetch on hover; consider self-hosting indigo closer to deploy region |
| `getUserCount` materializes all users to count | `src/server/db/calls/auth.ts` | Unused? (no callers found in scan) | Trivial | Replace with `count()` if ever used, or delete |
| Sequential awaits removed in manage pages (done), but org-name lookups repeat per component render | `ProtectedNavBar` `.find` over orgs each render | Negligible | Negligible | None needed |

### 5) Fragile/High-Churn Areas

| Area | Why fragile | Churn signal | Safe change strategy |
|------|-------------|--------------|----------------------|
| `src/components/question/PracticeCard.tsx` | Core UX, mixes Ketcher interop, legendapp observables, confetti/window listeners | 4 changes in 90 days (top source-file churn in scan) | Keep answer-checking refactor isolated; add tests before touching |
| CRUD dialogs (`SetDialog`, `TypeDialog`, `LevelDialog`, `OrganizationDialog`, `QuestionCard`) | Repetitive form+action+toast pattern; zod default()/resolver typing subtleties | 3 changes each in 90 days | Extract a shared form-dialog factory if touched again |
| `package.json` / `bun.lock` | Dependency modernization just landed | 6 changes each in 90 days | Prefer `mise exec -- bun add` with explicit versions; typecheck+build after each cluster |
| `src/server/auth/config.ts` + `src/proxy.ts` | Auth-critical, beta dependency (next-auth beta.32) | 2 changes each | Change only with a manual auth smoke test (credentials + one OAuth provider) |

### 6) `[ASK USER]` Questions

1. [ASK USER] Should practice answers move to server-side checking (recommended; closes
   the answer-exposure gap), or is client-side checking acceptable because this is an
   open practice tool where solutions are eventually revealed anyway?
2. [ASK USER] Should server actions enforce the role/permission matrix server-side
   (recommended), and if so, is the current matrix in `src/server/auth/permissions.ts`
   the intended source of truth?
3. [ASK USER] Are the hardcoded `chemistrypuzzles.ca` domains (email links in
   `src/lib/mail.ts`, Indigo service in `src/components/sketcher/editor.tsx`) meant to
   be environment-configurable, or is this deployment fixed to that domain?
4. [ASK USER] Is the `role` table seeded manually in the production database (the repo
   contains no seed), and should we add a committed seed task?
5. [ASK USER] Should the unused `answer` table and dead UI primitives be removed now,
   or kept for planned features?
6. [ASK USER] Is any test coverage desired (e.g. Vitest for actions/permissions,
   Playwright for the practice flow), given none exists today?

### 7) Evidence

- `docs/codebase/.codebase-scan.txt` (high-churn files; no TODOs; no CI/security configs)
- `src/components/question/PracticeCard.tsx`, `src/app/(public)/practice/[id]/page.tsx`,
  `src/proxy.ts`, `src/lib/routes.ts` (answer exposure)
- `src/actions/question.ts` (missing server-side checks)
- `drizzle/0000_flat_lady_vermin.sql`, `src/server/db/calls/auth.ts` (role seeding gap)
- `src/server/db/calls/crud.ts` (raw error messages; full-table queries)
- `git log` recent history (modernization churn) referenced via scan output
