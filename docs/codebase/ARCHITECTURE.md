# Architecture

## Core Sections (Required)

### 1) Architectural Style

- Primary style: **Next.js App Router full-stack** - server components + server
  actions organized in thin layers (routes → actions → db calls → Drizzle), with a
  reactive client layer using `@legendapp/state`
- Why this classification: no REST/tRPC API layer exists - every mutation goes through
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
        → hasPermission check → db call helper (src/server/db/calls/*)
        → Drizzle → postgres.js → PostgreSQL
        → result object {success, message, ...} → sonner toast / state update
```

1. `src/proxy.ts` wraps NextAuth `auth()` and redirects unauthenticated users to
   `/auth/login?callbackUrl=…`; public routes (incl. dynamic `/practice/:id`) are
   prefix-matched from `src/lib/routes.ts`
2. Example read path: `/app/home` → `getAllQuestions()` (`src/server/db/calls/crud.ts`)
   → `QuestionGrid` renders numbered cards → `/practice/[id]`
3. Example practice path: `/practice/[id]` serializes the question **without** its
   answer (`PracticeQuestion` type); submit → `checkQuestionAnswerAction(id, smiles)`
   server action → `{correct}` only. Equivalence is decided by **InChIKey**
   (`src/server/answer-matching.ts`, Indigo WASM server-side): equivalent drawings
   with different SMILES notation (Kekulé vs aromatic, ring ordering) still match;
   after 5 failed attempts → `getQuestionSolutionAction(id)` fetches the SMILES for
   the editor reveal
4. Example CRUD path: `ManageQuestion` → `deleteQuestionAction(id)`
   (`src/actions/question.ts`) → auth + `hasPermission` check → `deleteQuestion`
   (`crud.ts`) → Drizzle delete with `returning()` → observable list update +
   `toast.success`

### 3) Layer/Module Responsibilities

| Layer or module | Owns | Must not own | Evidence |
|-----------------|------|--------------|----------|
| `src/proxy.ts` | Route classification + login redirects (edge) | Session mutation, DB access | `src/proxy.ts` |
| `src/app/**` | Pages, layouts, metadata, legacy redirects (in `next.config.mjs`) | SQL, hashing | `src/app/app/manage/page.tsx` |
| `src/actions/**` | Zod validation, current-user lookup, flow orchestration (login 2FA/verification, register, CRUD actions) | Raw SQL | `src/actions/login.ts`, `src/actions/question.ts` |
| `src/server/db/calls/**` | Per-entity CRUD returning result objects `{success, message, entity}` | Session/user context | `src/server/db/calls/crud.ts` |
| `src/server/auth/**` | Providers, DrizzleAdapter, JWT/session callbacks enriching `orgRoles`/`currentOrgRole`; permission matrix + `hasPermission()` | Rendering | `src/server/auth/config.ts`, `src/server/auth/permissions.ts` |
| `src/lib/tokens.ts`, `mail.ts` | Verification/password-reset/2FA token lifecycle; Resend emails (lazy client) | - | `src/lib/tokens.ts`, `src/lib/mail.ts` |
| `src/components/**` | UI + client state (legendapp observables), calls actions | SQL, secret access | `src/components/ProtectedNavBar.tsx`, `src/components/profile-provider.tsx` |

### 4) Reused Patterns

| Pattern | Where found | Why it exists |
|---------|-------------|---------------|
| Result-object returns (`{success, message, entity?}`) | All CRUD helpers in `crud.ts`, `auth.ts`, actions | Server actions can't throw to client cleanly; UI reads `res.success` for toasts |
| Permission matrix (`ROLES` + `hasPermission(user, resource, action, data?)`) | `src/server/auth/permissions.ts`, typed by `RolesWithPermissions` in `lib/types.ts`; `isOrgAdminOf(user, organizationId)` for org-scoped management | Role-based UI gating per organization; supports boolean or predicate permissions |
| Module-scoped legendapp observables + `observer`/`Memo` | `profile-provider.tsx` (session-backed profile$), `Manage*` components, `PracticeCard` | Fine-grained reactivity without a state library's boilerplate |
| Optimistic list updates via `useObservable` arrays | `ManageSet`/`ManageType`/etc. (`userSets$[idx]?.delete()`) | Instant UI after action result |
| `dynamic(() => import(...), { ssr: false })` for Ketcher | `PracticeCard.tsx`, `QuestionCard.tsx` | Editor is browser-only and heavy |
| Lazy singleton for external SDK | `src/lib/mail.ts` (`resendInstance ??= new Resend(...)`) | Build-time page-data collection must not require credentials |
| Drizzle `returning()` + existence re-check on conflict | create/update helpers | Distinguishes unique-constraint violations for friendly messages |
| DB connection cached on `globalThis` in dev | `src/server/db/index.ts` | Avoids HMR connection leaks |

### 5) Known Architectural Risks

- **Server actions are the only authorization boundary and are covered by unit tests** -
  every mutating action checks `getCurrentUser()` + `hasPermission()`; db call modules
  are plain server modules (not `"use server"` endpoints). Matrix semantics: admins are
  unrestricted; instructor/student may update/delete questions, sets, types and levels
  **only when they created them**; **orgAdmins manage any content within organizations
  they administer** - rows carry a nullable `organizationId` (questions denormalize it
  from their set) so users without an organization can still create sets/types/levels/
  questions, and `OrgRole` in the JWT carries `organizationId` so `isOrgAdminOf()` works
  client- and server-side (org-less rows are managed by their creator or an admin)
- **Solution-reveal action is callable directly** - `getQuestionSolutionAction` returns
  the SMILES to anyone who calls it; attempts are client-tracked. Accepted trade-off
  for a practice tool with eventual reveal (team decision)
- **`login.ts` imports Next.js internals** (`next/dist/client/components/redirect-error`)
  - brittle across Next upgrades
- **`src/app/route.ts`-style root redirects removed**, but `redirect()` inside
  server actions (login/logout flows) rely on Next redirect semantics via try/finally

### 6) Evidence

- `src/proxy.ts`, `src/lib/routes.ts` (edge routing)
- `src/server/auth/config.ts` (JWT callbacks), `src/server/auth/permissions.ts` (matrix)
- `src/server/db/calls/crud.ts` (result-object CRUD), `src/actions/login.ts` (flow orchestration)
- `src/components/question/PracticeCard.tsx` (client-side answer checking)
- `src/components/profile-provider.tsx` (client state pattern)
