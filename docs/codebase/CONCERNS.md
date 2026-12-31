# Codebase Concerns

## Core Sections (Required)

### 1) Top Risks (Prioritized)

| Severity | Concern | Evidence | Impact | Suggested action |
|----------|---------|----------|--------|------------------|
| ~~high~~ **resolved** | ~~Answers exposed to clients~~ - answer checking now happens in a server action; the practice page strips `answer` from the client payload and an E2E test guards the regression | `src/actions/question.ts` (`checkQuestionAnswerAction`, `getQuestionSolutionAction`), `src/app/(public)/practice/[id]/page.tsx`, `e2e/smoke.spec.ts` | - | The solution-reveal action is still callable directly (client-tracked attempts, practice-only UX) - acceptable per team decision |
| ~~high~~ **resolved** | ~~Server actions lack authorization~~ - every mutating action now runs `hasPermission()` (or returns Unauthorized), and db call modules are no longer `"use server"` endpoints | `src/actions/{question,set,level,questionTypes,organization}.ts`, removed `"use server"` headers in `src/server/db/calls/*` | - | Matrix semantics per team decisions: question update/delete are creator-only for instructor/student; **orgAdmins can manage (update/delete) any content within organizations they administer** (org rows carry `organizationId`; questions denormalize it from their set - nullable column; existing/deployed DBs need `drizzle/0001_optional_organization.sql` applied, which adds the column, backfills it from the set, and makes organization_id nullable on set/type/level so users without an organization can still create content) |
| med | `createUserOrganizationRole` silently no-ops if the role/org lookup misses - roles are provisioned by the database and sign-up flow (per team: no seed script; environments must have roles present) | `src/server/db/calls/auth.ts`, `drizzle/0000_flat_lady_vermin.sql` | New users get no org role in a fresh environment, breaking permission checks | [ASK USER resolved]: team confirmed roles come from the DB/sign-up; consider surfacing a warning log when the lookup misses |
| med | `login.ts` imports Next.js internal module `next/dist/client/components/redirect-error` | `src/actions/login.ts` line 21 | Breaks silently on Next.js minor upgrades (it typechecks today on 16.5.3, but it is not public API) | Replace with Auth.js's own error typing or a try/catch on `NEXT_REDIRECT` digest |
| low | No CI workflow runs the unit/E2E suites | `.github/` absent; see `docs/codebase/TESTING.md` | Regressions are caught only locally; E2E needs the local Docker Postgres with provisioned roles and seeded data | Add CI with Postgres service + role seeding, run `mise run test`, `typecheck`, `lint` and Playwright |
| med | Raw DB error messages are returned to clients in result `message` fields and shown in toasts | e.g. `src/server/db/calls/crud.ts` (`Error: ${errorMessage}`), `auth.ts` same pattern | Leaks schema/internal details to end users | Log full error server-side; return generic user-facing messages |
| low | The `answers` table is dead schema - answers live inline on `questions.answer` (SMILES). The commented-out `answerid` FK on `questions` shows answers were once separate rows; the design was abandoned | `src/server/db/schema.ts` (lines 212–214 commented FK, table at 317), no db-call helper touches it | Confusion only; no data written to it | Drop the table in a future migration if no feature needs it |

### 2) Technical Debt

| Debt item | Why it exists | Where | Risk if ignored | Suggested fix |
|-----------|---------------|-------|-----------------|---------------|
| Mixed file-naming conventions (kebab vs Pascal vs `Mode-Toggle` style) | Accumulated history + shadcn CLI generations | `src/components/**` | Friction when locating files; inconsistent new-file choices | Adopt kebab-case (shadcn current style) in one sweep |
| shadcn CLI-generated components use different import sources (`cn` package, `radix-ui` monolith) than the rest of the codebase (`~/lib/utils`, `@radix-ui/react-*`) | `shadcn add` pulled the new registry's default deps | `src/components/ui/sheet.tsx`, `skeleton.tsx`, `alert.tsx` | Two competing conventions for primitives; extra deps (`cn`, `radix-ui`) exist only for 3 files | Re-point the 3 files to `~/lib/utils` + scoped packages and drop `cn`/`radix-ui` deps, or migrate all primitives to the new registry intentionally |
| Unused schema + dead code: `answer` table, `getUserCount` (no callers), unused UI primitives (`menubar`, `navigation-menu` after navbar rewrite), `components/auth/user-info.tsx` | Feature evolution left originals behind | `src/server/db/schema.ts`, `src/server/db/calls/auth.ts`, `src/components/ui/menubar.tsx`, `src/components/ui/navigation-menu.tsx`, `src/components/auth/user-info.tsx` | Confuses contributors; lint warnings (8 currently) | Delete dead exports/tables (table drop needs a migration). Note: `toggle-group`/`ToggleButtonGroup`/`togglegroups` are NOT dead - used by the text-editor Toolbar |
| `before-upgrade-deps.txt` stale artifact from a pre-modernization upgrade | Kept as reference during dependency work | repo root | Noise | Delete (or commit under `docs/` if wanted as history) |
| README claims "open source" but no LICENSE file exists | License never added | `README.md` ("License" section), no `LICENSE*` in root | "Open source" is not legally meaningful without a license; contributors have no terms | Add a LICENSE (e.g. MIT) matching the intent in the README |
| `drizzle-kit` 0.31 prompts interactively: `generate` (snapshot diff) and `push` (phantom drift - e.g. it wants to re-add `level_level_name_organization_id_unique`, which verifiably exists in the DB; its own message notes the statement would fail) | Kit version upgraded during modernization | `drizzle/meta/`, `drizzle.config.ts` | Schema ops can't run in non-interactive CI; a careless "yes" on the push prompt could truncate a table | Run db tasks in an interactive terminal and answer prompts carefully; verify real drift with `psql` before accepting; consider pinning a kit version without the bug |
| No pagination on question/org queries | Small data volumes so far | `getAllQuestions`, `getAllOrganizations` | Slow pages at scale | Add `limit/offset` or cursor pagination when sets grow |

### 3) Security Concerns

| Risk | OWASP category (if applicable) | Evidence | Current mitigation | Gap |
|------|--------------------------------|----------|--------------------|-----|
| ~~Answers shipped to client~~ resolved | A01 Broken Access Control (info exposure) | `src/actions/question.ts`, `src/app/(public)/practice/[id]/page.tsx` | Server-side checking; answer stripped from practice payload; E2E payload regression test | Reveal action remains directly callable by design |
| ~~Missing server-side authorization on actions~~ resolved | A01 Broken Access Control | `src/actions/{question,set,level,questionTypes,organization}.ts` | Every mutating action calls `hasPermission()`; `getCurrentUser()` re-reads org roles from DB so newly joined/created orgs apply immediately | Keep new actions on the same pattern |
| Unseeded roles → authz decisions on empty data | A01 | `drizzle/0000_*.sql`, `auth.ts` | None found | Seed script (environments currently provision roles manually) |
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
| CRUD dialogs (`SetDialog`, `TypeDialog`, `LevelDialog`, `OrganizationDialog`, `QuestionCard`) | Repetitive form+action+toast pattern; zod default()/resolver typing subtleties. Update dialogs must carry immutable ids/unique names in the submitted payload because disabled/hidden fields are omitted by react-hook-form; dialogs now close only after a successful action | 3 changes each in 90 days | Extract a shared form-dialog factory if touched again |
| `src/components/sketcher/editor.tsx` | Ketcher reinitializes its structure service whenever `structServiceProvider` identity changes, aborting in-flight `getSmiles()` calls. The provider and hidden-buttons config are memoized per editor mount | 2 changes in 90 days | Keep provider/config stable across renders; E2E question-editor specs guard create/update |
| `package.json` / `bun.lock` | Dependency modernization just landed | 6 changes each in 90 days | Prefer `mise exec -- bun add` with explicit versions; typecheck+build after each cluster |
| `src/server/auth/config.ts` + `src/proxy.ts` | Auth-critical, beta dependency (next-auth beta.32) | 2 changes each | Change only with a manual auth smoke test (credentials + one OAuth provider) |

### 6) `[ASK USER]` Questions (all resolved - recorded for history)

1. ~~Server-side answer checking?~~ **Resolved: implemented.** `checkQuestionAnswerAction`
   + `getQuestionSolutionAction` in `src/actions/question.ts`; page strips `answer`;
   E2E regression test guards the payload.
2. ~~Enforce permission matrix in server actions?~~ **Resolved: implemented** in all
   mutating actions (`question`, `set`, `level`, `questionTypes`, `organization`);
   `src/server/auth/permissions.ts` remains the source of truth. Follow-ups (team
   decisions): question `update`/`delete` are creator-only for instructor/student;
   **orgAdmins manage any content within their own organizations** (including org
   profile updates; org deletion stays creator-only because it cascades everything).
   `OrgRole` now carries `organizationId` (JWT auto-migrates stale tokens via the
   jwt callback shape-upgrade).
3. ~~Hardcoded domains configurable?~~ **Resolved: implemented.** `env.APP_URL` (email
   links, default `https://chemistrypuzzles.ca`) and `env.NEXT_PUBLIC_INDIGO_URL`
   (Ketcher service, default `https://indigo.chemistrypuzzles.ca`).
4. ~~Seed the role table?~~ **Resolved: no.** Roles are provisioned by the database and
   the sign-up flow; no seed task. Environments must have roles present (risk noted in
   Top Risks).
5. ~~Why is the `answers` table unused / where are answers stored?~~ **Answered:** it is
   leftover schema from an abandoned design (see commented-out `answerid` FK on
   `questions`); answers live inline on `questions.answer` as SMILES strings. Table
   kept; drop in a future migration if unwanted.
6. ~~Add test coverage?~~ **Resolved: implemented.** Vitest (51 unit/action tests) +
   Playwright E2E (30 specs: smoke, account lifecycle for all roles, permission
   matrix, manage CRUD, question editor) - see `docs/codebase/TESTING.md`.

### 7) Evidence

- `docs/codebase/.codebase-scan.txt` (high-churn files; no TODOs; no CI/security configs)
- `src/actions/question.ts` (server-side answer checking + permission enforcement),
  `src/app/(public)/practice/[id]/page.tsx` (answer stripped from payload)
- `src/actions/{set,level,questionTypes,organization}.ts` (permission enforcement)
- `src/server/auth/permissions.test.ts`, `src/actions/question.test.ts`,
  `e2e/smoke.spec.ts` (tests as executable evidence)
- `src/lib/mail.ts` + `src/components/sketcher/editor.tsx` (env-configurable domains)
- `drizzle/0000_flat_lady_vermin.sql`, `drizzle/0001_optional_organization.sql`,
  `src/server/db/calls/auth.ts` (role provisioning, optional organization schema)
- `git log` recent history (modernization churn) referenced via scan output
