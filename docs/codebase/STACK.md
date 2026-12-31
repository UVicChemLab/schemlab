# Technology Stack

## Core Sections (Required)

### 1) Runtime Summary

| Area | Value | Evidence |
|------|-------|----------|
| Primary language | TypeScript 5.9 (strict, `noUncheckedIndexedAccess`, `checkJs`) | `tsconfig.json`, `package.json` |
| Runtime + version | Bun 1.5 (`"type": "module"` ESM) on Node 26 LTS; both pinned in mise | `.bun-version`, `.nvmrc`, `mise.toml` |
| Package manager | Bun (text `bun.lock`) | `bun.lock`, `package.json` |
| Module/build system | Next.js 16.5.3 App Router + Turbopack (`next dev`/`next build`) | `package.json` scripts, `next.config.mjs` |

### 2) Production Frameworks and Dependencies

| Dependency | Version | Role in system | Evidence |
|------------|---------|----------------|----------|
| next | ^16.5.3 | Full-stack React framework (App Router, server actions, `proxy.ts` edge auth guard) | `package.json`, `src/proxy.ts` |
| react / react-dom | ^19.3.1 | UI runtime | `package.json` |
| next-auth | 5.0.0-beta.32 | Authentication (credentials + GitHub + Google + Resend email; JWT sessions) | `package.json`, `src/server/auth/config.ts` |
| @auth/drizzle-adapter | ^1.11.3 | Persists Auth.js users/accounts to Postgres | `src/server/auth/config.ts` |
| drizzle-orm | ^0.45.4 | Type-safe SQL ORM (relational query API + select builder) | `src/server/db/index.ts`, `src/server/db/schema.ts` |
| postgres | ^3.4.5 | Postgres driver (postgres.js) - the only DB client after cleanup | `src/server/db/index.ts` |
| zod | ^4.6.7 | Schema validation (env + form schemas) | `src/env.js`, `src/lib/formSchemas.ts` |
| react-hook-form + @hookform/resolvers | ^7.94.0 / ^7.1.0 | Form state + Zod resolvers | `src/components/auth/register-form.tsx` |
| ketcher-react / ketcher-core / ketcher-standalone | ^3.21.0 | Chemical structure drawing editor; Indigo runs in-browser (WASM) - no remote structure service. Answers compared server-side via InChIKey | `src/components/sketcher/editor.tsx`, `src/components/question/PracticeCard.tsx`, `src/server/answer-matching.ts` |
| @tiptap/* (react, starter-kit, extension-image, extension-text-align) | ^3.35.3 | Rich-text question authoring | `src/components/text-editor/TextEditor.tsx` |
| uploadthing / @uploadthing/react | ^7.7.4 / ^7.3.3 | Image upload pipeline for question media | `src/server/uploadthing/core.ts`, `src/components/UploadDropzone.tsx` |
| resend | ^6.51.2 | Transactional email (verification, password reset, 2FA codes) | `src/lib/mail.ts` |
| @legendapp/state | ^2.1.15 | Fine-grained reactive client state (profile/org switcher, editor handles) | `src/components/profile-provider.tsx`, `src/components/ProtectedNavBar.tsx` |
| tailwindcss + @tailwindcss/postcss | ^4.3.5 | Styling (CSS-first `@theme` tokens in `globals.css`) | `src/styles/globals.css`, `postcss.config.mjs` |
| Radix UI primitives + shadcn/ui style components | various | Dialogs, dropdowns, selects, etc. under `src/components/ui` | `src/components/ui/*` |
| sonner | ^2.0.8 | Toast notifications (only toast stack since legacy one was removed) | `src/components/ui/sonner.tsx` |
| bcryptjs | ^3.0.3 | Password hashing | `src/actions/register.ts`, `src/server/auth/config.ts` |
| react-confetti | ^6.4.0 | Success celebration on correct practice answer | `src/components/question/PracticeCard.tsx` |
| html-react-parser | ^6.1.15 | Renders stored question HTML | `src/components/question/PracticeCard.tsx` |

Note: `cn` (^0.5.2) and `radix-ui` (^1.10.1) exist in `dependencies` - added by the
shadcn CLI when generating `sheet`/`skeleton`/`alert`; only those three components
import from them (see CONCERNS.md).

### 3) Development Toolchain

| Tool | Purpose | Evidence |
|------|---------|----------|
| mise | Pins bun 1.5 + node 26; task runner (`mise run dev/build/lint/typecheck/test/db-*`) | `mise.toml` |
| eslint 10 + typescript-eslint 8.79 (flat config) | Linting incl. type-checked rules and drizzle safety rules | `eslint.config.mjs` |
| typescript 5.9 | Typechecking (`tsc --noEmit`) | `package.json` |
| vitest 5 | Unit + action-layer tests (35 tests) | `vitest.config.ts`, `src/**/*.test.ts` |
| playwright | E2E smoke tests (Chromium) | `playwright.config.ts`, `e2e/` |
| prettier + prettier-plugin-tailwindcss | Formatting + Tailwind class sorting | `prettier.config.js` |
| drizzle-kit | Schema push/generate/studio | `drizzle.config.ts` |
| @types/{bun,node,react,react-dom} | Type definitions | `package.json` |
| Docker (external) | Local Postgres container via `start-database.sh` | `start-database.sh` |

### 4) Key Commands

```bash
mise run setup        # install pinned runtimes + bun install (+ mise.local.toml from example)
mise run dev          # next dev (Turbopack) - http://localhost:3000
mise run build        # next build
mise run start        # next start
mise run lint         # eslint .
mise run typecheck    # tsc --noEmit
mise run test         # vitest run (unit tests)
mise run test-e2e     # playwright test (E2E smoke; starts dev server)
mise run db-up        # bash ./start-database.sh (Docker Postgres on :5432)
mise run db-push      # drizzle-kit push
mise run db-generate  # drizzle-kit generate (needs interactive TTY with kit 0.31)
```

### 5) Environment and Config

- Config sources: `mise.local.toml` (gitignored - **the single local secrets file**,
  auto-loaded by mise from its `[env]` section; template: `mise.local.toml.example`),
  `mise.toml` (tool pins + tasks). All commands run through mise tasks so the
  variables reach Next.js, Bun, drizzle-kit and Playwright. (Legacy `.env` support
  still exists in Next.js/Bun if a file is present, but no `.env` is used.)
- Required env vars (validated at import time by `src/env.js` via `@t3-oss/env-nextjs`):
  `DATABASE_URL`, `NODE_ENV`, `UPLOADTHING_TOKEN`, `AUTH_SECRET`, `AUTH_RESEND_KEY`,
  `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`
- Optional env vars with defaults: `APP_URL` (email link base URL, default
  `https://chemistrypuzzles.ca`), `NEXT_PUBLIC_INDIGO_URL` (Ketcher structure service,
  default `https://indigo.chemistrypuzzles.ca`)
- Escape hatch: `SKIP_ENV_VALIDATION=1` skips validation (used for builds without secrets)
- Deployment/runtime constraints: no Dockerfile/CI in repo; `next.config.mjs` allows
  remote images only from `utfs.io` (UploadThing CDN)

### 6) Evidence

- `package.json` (scripts + all dependency versions)
- `mise.toml`, `.bun-version`, `.nvmrc` (runtime pins and tasks)
- `tsconfig.json` (TS strictness + `~/*` path alias to `./src/*`)
- `src/env.js` (env var schema)
- `next.config.mjs` (image allowlist), `eslint.config.mjs`, `prettier.config.js`
- `docs/codebase/.codebase-scan.txt` (stack detection + metrics)
