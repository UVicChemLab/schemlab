# Codebase Structure

## Core Sections (Required)

### 1) Top-Level Map

| Path | Purpose | Evidence |
|------|---------|----------|
| `src/app/` | Next.js App Router pages/layouts (the only routing layer) | `src/app/layout.tsx`, `src/app/(public)/`, `src/app/app/` |
| `src/actions/` | Server actions (`"use server"`) - auth flows + CRUD entry points called from client components | `src/actions/login.ts`, `src/actions/question.ts` |
| `src/components/` | React components: app shell, feature components (auth, question, level, set, type, organization, manage, sketcher, text-editor) and shadcn/ui primitives (`ui/`) | directory listing |
| `src/server/` | Server-only code: `auth/` (config, permissions), `db/` (Drizzle client, schema, query helpers), `uploadthing/` (file router) | directory listing |
| `src/lib/` | Shared utilities: `formSchemas.ts` (Zod), `routes.ts` (route lists), `tokens.ts` (token generation), `mail.ts`, `types.ts` (Role/Visibility enums, permission types), `utils.ts` | directory listing |
| `src/hooks/` | Client hooks (`use-current-user.ts`) | directory listing |
| `src/styles/` | `globals.css` - Tailwind 4 CSS-first config, OKLCH design tokens | `src/styles/globals.css` |
| `drizzle/` + `drizzle.config.ts` | Migrations (`0000_flat_lady_vermin.sql` initial schema; `0001_optional_organization.sql` adds/backfills `question.organization_id` and makes organization_id nullable on set/type/level) + kit config | `drizzle/meta/_journal.json` |
| `e2e/` + `playwright.config.ts` | Playwright E2E specs (`smoke`, `accounts`, `permissions`; auto-starts dev server) | `e2e/smoke.spec.ts`, `e2e/helpers.ts` |
| `vitest.config.ts` + `vitest.setup.ts` | Unit test runner config (alias `~` → `src`, dummy env seeding) | `vitest.config.ts` |
| `docs/` | This documentation set (+ scan artifact `.codebase-scan.txt`) | directory listing |
| `public/` | Static assets (`compound.png` logo/favicon) | directory listing |
| `mise.toml` / `mise.local.toml` | Tool pins + tasks / local secrets | `mise.toml` |
| `PLAN.md`, `README.md`, `AGENTS.md` | Modernization plan (completed), user docs, auto-maintained Next.js agent rules | files |
| `before-upgrade-deps.txt` | Stale dependency snapshot from a pre-modernization upgrade (artifact, deletable) | file content: npm ls output |

### 2) Entry Points

- Main runtime entry: `next dev` / `next build` → root layout `src/app/layout.tsx`
  (ThemeProvider + SessionProvider + Toaster); pages under `src/app/**/page.tsx`
- Edge entry: `src/proxy.ts` (Next 16 middleware) - auth guard for every matched request
- API routes (the only HTTP endpoints): `src/app/(public)/api/auth/[...nextauth]/route.ts`
  and `src/app/(public)/api/uploadthing/route.ts`
- How entry is selected: `package.json` scripts (`dev`, `build`, `start`) run through mise tasks

### 3) Module Boundaries

| Boundary | What belongs here | What must not be here |
|----------|-------------------|------------------------|
| `src/app/**` | Routing, layouts, RSC data fetching, redirects | Business logic beyond page-level orchestration |
| `src/actions/**` | Server actions: input validation (Zod), auth checks, orchestration | Direct SQL (delegates to `server/db/calls`) |
| `src/server/db/**` | Drizzle client, schema, per-entity query helpers (`calls/*.ts`) | React/UI code; session logic |
| `src/server/auth/**` | Auth.js config (providers, JWT/session callbacks), permission matrix | Page/UI concerns |
| `src/lib/**` | Shared schemas, tokens, mail, types, route lists | DB access (note: `tokens.ts` and `mail.ts` are server-only by usage, not enforced) |
| `src/components/**` | UI; feature components call server actions | Direct DB access |
| `src/components/ui/**` | shadcn/ui-style primitives | Feature logic |

### 4) Naming and Organization Rules

- File naming is **mixed** (historical): kebab-case in `components/auth/`
  (`login-form.tsx`), PascalCase in feature folders (`PracticeCard.tsx`,
  `ManageLevel.tsx`), kebab-case for most `ui/` primitives (`toggle-group.tsx`) with
  outliers (`ToggleButtonGroup.tsx`, `Mode-Toggle.tsx`)
- Route folders: lowercase/kebab (`practiceQuestion` legacy → `practice/[id]` current);
  route groups: `(public)` for public pages, `app/` segment for the protected area
- Directory organization: feature-based under `components/` (question, level, set,
  type, organization, manage, sketcher, text-editor, auth)
- Import aliasing: `~/*` → `./src/*` (tsconfig `paths`); relative imports only inside
  `components/ui` and sibling components (e.g. `../ui/button`)
- Page component export style: `export default function/const X`

### 5) Evidence

- `docs/codebase/.codebase-scan.txt` (directory tree, entry points)
- `tsconfig.json` (alias), `package.json` (scripts)
- `src/proxy.ts`, `src/app/layout.tsx`, route tree under `src/app/`
