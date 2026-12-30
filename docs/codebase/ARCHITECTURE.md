# Architecture

## Core Sections (Required)

### 1) Architectural Style

- Primary style: **Next.js App Router full-stack** — server components + server
  actions organized in thin layers (routes → actions → db calls → Drizzle), with a
  reactive client layer using `@legendapp/state`
- Why this classification: no REST/tRPC API layer exists — every mutation goes through
  `"use server"` exports (`src/actions/*.ts`, `src/server/db/calls/*.ts`) invoked
  directly from client components; routing/data-fetching lives in RSC pages
  (`src/app/**/page.tsx` are mostly `async` server components)
- Primary constraints:
  1. JWT sessions carry org membership (`orgRoles`, `currentOrgRole`) so the
     permission check runs client- and server-side without a DB hit per render
     (`src/server/auth/config.ts`, `src/lib/types.ts`)
  2. Practice answers are SMILES strings produced by the embedded Ketcher editor
     (client-side), which dictates the client-side checking flow
  3. Single Postgres database accessed only through Drizzle (`src/server/db/`)

### 2) System Flow

```text
Browser → src/proxy.ts (auth guard: public/auth/api route classification)
        → RSC page (src/app/**/page.tsx) fetches via db calls or getCurrentUser()
        → client components render with legendapp observables
        → mutations: client component → server action (src/actions/*)
        → db call helper (src/server/db/calls/*) → Drizzle → postgres.js → PostgreSQL
        → result object {success, message, ...} → sonner toast / state update
```

1. `src/proxy.ts` wraps NextAuth `auth()` and redirects unauthenticated users to
   `/auth/login?callbackUrl=…`; public routes (incl. dynamic `/practice/:id`) are
   prefix-matched from `src/lib/routes.ts`
2. Example read path: `/app/home` → `getAllQuestions()` (`src/server/db/calls/crud.ts`)
   → `QuestionGrid` renders numbered cards → `/practice/[id]`
3. Example write path: `PracticeCard` submit → `ketcher.getSmiles()` → client compares
   against `question.answer` → toast/confetti (no server round-trip for checking)
4. Example CRUD path: `ManageQuestion` → `deleteQuestionAction(id)`
   (`src/actions/question.ts`) → `deleteQuestion` (`crud.ts`) → Drizzle delete with
   `returning()` → observable list update + `toast.success`

### 3) Layer/Module Responsibilities

| Layer or module | Owns | Must not own | Evidence |
|-----------------|------|--------------|----------|
| `src/proxy.ts` | Route classification + login redirects (edge) | Session mutation, DB access | `src/proxy.ts` |
| `src/app/**` | Pages, layouts, metadata, legacy redirects (in `next.config.mjs`) | SQL, hashing | `src/app/app/manage/page.tsx` |
| `src/actions/**` | Zod validation, current-user lookup, flow orchestration (login 2FA/verification, register, CRUD actions) | Raw SQL | `src/actions/login.ts`, `src/actions/question.ts` |
| `src/server/db/calls/**` | Per-entity CRUD returning result objects `{success, message, entity}` | Session/user context | `src/server/db/calls/crud.ts` |
| `src/server/auth/**` | Providers, DrizzleAdapter, JWT/session callbacks enriching `orgRoles`/`currentOrgRole`; permission matrix + `hasPermission()` | Rendering | `src/server/auth/config.ts`, `src/server/auth/permissions.ts` |
| `src/lib/tokens.ts`, `mail.ts` | Verification/password-reset/2FA token lifecycle; Resend emails (lazy client) | — | `src/lib/tokens.ts`, `src/lib/mail.ts` |
| `src/components/**` | UI + client state (legendapp observables), calls actions | SQL, secret access | `src/components/ProtectedNavBar.tsx`, `src/components/profile-provider.tsx` |

### 4) Reused Patterns

| Pattern | Where found | Why it exists |
|---------|-------------|---------------|
| Result-object returns (`{success, message, entity?}`) | All CRUD helpers in `crud.ts`, `auth.ts`, actions | Server actions can't throw to client cleanly; UI reads `res.success` for toasts |
| Permission matrix (`ROLES` + `hasPermission(user, resource, action, data?)`) | `src/server/auth/permissions.ts`, typed by `RolesWithPermissions` in `lib/types.ts` | Role-based UI gating per organization; supports boolean or predicate permissions |
| Module-scoped legendapp observables + `observer`/`Memo` | `profile-provider.tsx` (session-backed profile$), `Manage*` components, `PracticeCard` | Fine-grained reactivity without a state library's boilerplate |
| Optimistic list updates via `useObservable` arrays | `ManageSet`/`ManageType`/etc. (`userSets$[idx]?.delete()`) | Instant UI after action result |
| `dynamic(() => import(...), { ssr: false })` for Ketcher | `PracticeCard.tsx`, `QuestionCard.tsx` | Editor is browser-only and heavy |
| Lazy singleton for external SDK | `src/lib/mail.ts` (`resendInstance ??= new Resend(...)`) | Build-time page-data collection must not require credentials |
| Drizzle `returning()` + existence re-check on conflict | create/update helpers | Distinguishes unique-constraint violations for friendly messages |
| DB connection cached on `globalThis` in dev | `src/server/db/index.ts` | Avoids HMR connection leaks |

### 5) Known Architectural Risks

- **Answers are checked client-side and shipped to the client** — `/practice/[id]` is a
  public route and the RSC payload contains `question.answer`; a motivated user can
  read solutions from the network response (detail in CONCERNS.md)
- **Server actions enforce authentication inconsistently, permissions not at all** —
  `deleteQuestionAction` has no user check; create/update only check "is logged in"
  (detail in CONCERNS.md)
- **`login.ts` imports Next.js internals** (`next/dist/client/components/redirect-error`)
  — brittle across Next upgrades
- **`src/app/route.ts`-style root redirects removed**, but `redirect()` inside
  server actions (login/logout flows) rely on Next redirect semantics via try/finally

### 6) Evidence

- `src/proxy.ts`, `src/lib/routes.ts` (edge routing)
- `src/server/auth/config.ts` (JWT callbacks), `src/server/auth/permissions.ts` (matrix)
- `src/server/db/calls/crud.ts` (result-object CRUD), `src/actions/login.ts` (flow orchestration)
- `src/components/question/PracticeCard.tsx` (client-side answer checking)
- `src/components/profile-provider.tsx` (client state pattern)
