# Coding Conventions

## Core Sections (Required)

### 1) Naming Rules

| Item | Rule | Example | Evidence |
|------|------|---------|----------|
| Files | Mixed (historical): kebab-case in `components/auth/` and `components/ui/`; PascalCase in feature folders | `login-form.tsx` vs `PracticeCard.tsx` | `src/components/`, `src/components/ui/` |
| Functions/methods | camelCase, `async` helpers exported as arrow consts in db/actions layers | `getAllQuestions`, `createUserOrganizationRole` | `src/server/db/calls/crud.ts` |
| React components | PascalCase declarations; default export for pages, named export for some UI (`export const UserButton`) | `PracticeCard`, `Toaster` | `src/components/auth/user-button.tsx` |
| Types/interfaces | PascalCase; Drizzle inference types re-exported (`export type Question = typeof questions.$inferInsert`) | `ExtendedUser`, `OrgRole`, `QuestionTime` | `src/lib/types.ts`, `src/server/db/schema.ts` |
| Constants/env vars | SCREAMING_SNAKE_CASE for module constants and env (`MAX_ATTEMPTS`, `DEFAULT_LOGIN_REDIRECT`, `AUTH_SECRET`) | `src/lib/routes.ts` | `src/lib/routes.ts`, `src/components/question/PracticeCard.tsx` |
| Observables (legendapp) | `$` suffix convention | `user$`, `userSets$`, `ketcher$` | `src/components/ProtectedNavBar.tsx` |

### 2) Formatting and Linting

- Formatter: Prettier + `prettier-plugin-tailwindcss` (class sorting); no custom style
  overrides in `prettier.config.js`
- Linter: ESLint 10 flat config (`eslint.config.mjs`): `eslint-config-next/core-web-vitals`
  + `/typescript` presets, `typescript-eslint` `recommendedTypeChecked` +
  `stylisticTypeChecked` (scoped to `**/*.{ts,tsx}` with `projectService`), and
  `eslint-plugin-drizzle`
- Most relevant enforced rules: `drizzle/enforce-delete-with-where` +
  `drizzle/enforce-update-with-where` (drizzleObjectName `db`), `no-misused-promises`
  (attributes exempt), `no-floating-promises`, `consistent-type-imports` (inline,
  warn), `no-unused-vars` (warn, `^_` args ignored), `prefer-nullish-coalescing`,
  `prefer-optional-chain`
- Run commands: `mise run lint` (eslint .), `mise run typecheck` (tsc --noEmit);
  `next build` does not run ESLint (Next 16 removed build-time linting)
- TypeScript strictness: `strict`, `noUncheckedIndexedAccess`, `checkJs`,
  `isolatedModules`, `moduleResolution: Bundler`, target ES2022

### 3) Import and Module Conventions

- Alias-first: `~/...` for anything outside the current feature folder; relative
  imports (`../ui/button`, `./SetDialog`) within a feature folder
- React boundary directives on every file that needs them: `"use client"` at top of
  interactive components, `"use server"` at top of action/db-call modules
- Inline `import type { ... }` preferred (enforced as warn); `import type * as z from "zod"`
  pattern in actions
- Import grouping is loose (no enforced order); sonner `toast` imported directly where used
- Public exports: no barrel files; consumers import from concrete paths
- Known divergence: `components/ui/sheet.tsx`, `skeleton.tsx`, `alert.tsx` (shadcn CLI
  generated) import `cn` from the `cn` package and primitives from the `radix-ui`
  monolith, while the rest of the codebase uses `~/lib/utils` + `@radix-ui/react-*`

### 4) Error and Logging Conventions

- Error strategy: DB/action layers **return** result objects
  (`{success: boolean, message: string, ...entity}`) rather than throwing; caught
  errors are stringified into `message` (including raw `e.message` - see CONCERNS.md);
  auth actions return `{error}` / `{success}` strings
- UI layer: sonner toasts (`toast.success`/`toast.error`); forms use shadcn
  `FormMessage`/`FormError`/`FormSucess` components; global `src/app/error.tsx` +
  `not-found.tsx` handle render failures
- Logging: bare `console.log`/`console.error` only, no structured logger; no
  sensitive-data redaction rules in place
- Promises from interactions are either awaited, `.catch`ed, or `void`-marked
  (enforced by `no-floating-promises`)

### 5) Testing Conventions

- Test file naming/location rule: co-located `*.test.ts` under `src/` (Vitest); E2E
  specs as `e2e/*.spec.ts` (Playwright), sharing fixtures/helpers in
  `e2e/fixtures.ts` and `e2e/helpers.ts`
- Mocking strategy norm: `vi.mock` for the db-call layer and session lookup; E2E
  fixtures create uniquely suffixed rows and clean up in teardown (see TESTING.md)
- Coverage expectation: none configured

### 6) Evidence

- `eslint.config.mjs`, `prettier.config.js`, `tsconfig.json`
- `src/server/db/calls/crud.ts` (result objects, arrow-const exports)
- `src/server/auth/permissions.ts` + `src/lib/types.ts` (permission matrix types)
- `src/components/question/PracticeCard.tsx` (SCREAMING_SNAKE constant, `$` observables)
- `src/components/ui/sheet.tsx` vs `src/components/ui/button.tsx` (import divergence)
- `docs/codebase/.codebase-scan.txt` (no TODO/FIXME markers found)
