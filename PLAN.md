# ChemPuzz Modernization Plan

> Status: draft — Dec 2026. Check off items as we implement.

## Current state

ChemPuzz (`schemlab`) is an interactive chemistry practice platform: organizations
(universities/labs) author question sets/levels/types; students practice questions,
many of which are answered by drawing molecules in **Ketcher** and checking SMILES.

Stack today: Next.js 15.1 (App Router) + React 19.0, next-auth v5 beta.25, Drizzle 0.38 +
Postgres (postgres.js), Tailwind 3.4 + shadcn/ui (zinc, no CSS variables), Tiptap 2.11,
Ketcher 2.26, Zod 3.24, UploadThing 7, @legendapp/state, ESLint 9 legacy config,
Bun 1.2.22 + Node 22. README is empty.

## Target state

| Area | From | To |
| --- | --- | --- |
| Runtime/PM | Bun 1.2.22, Node 22 | Bun 1.5 + Node 26 LTS, pinned & tasked via **mise** |
| Framework | Next 15.1 | Next 16.5 (Turbopack default, proxy.ts, typed config) |
| UI framework | React 19.0 | React 19.3 |
| Styling | Tailwind 3.4 + tailwindcss-animate | Tailwind 4.3 (CSS-first `@theme`), tw-animate-css, shadcn registry refresh |
| Auth | next-auth 5.0.0-beta.25 | 5.0.0-beta.32 (@auth/core 0.41, adapter 1.11) |
| Validation | Zod 3.24 | Zod 4.6 (+ @hookform/resolvers 7) |
| Rich text | Tiptap 2.11 | Tiptap 3.35 (consolidated extension packages) |
| Sketcher | Ketcher 2.26 | Ketcher 3.21 (adapt to API changes) |
| Data | Drizzle 0.38 / kit 0.30 | Drizzle 0.45 / kit 0.31; single postgres client |
| Lint | ESLint 9 + .eslintrc.cjs | ESLint 10 + flat `eslint.config.mjs` |
| TS | 5.7.2 | 5.9.3 (TS 7 native stays out until typescript-eslint supports it) |
| Misc | bcryptjs 2, sonner 1, resend 4, uuid | bcryptjs 3, sonner 2, resend 6, `crypto.randomUUID` |
| UX | Bare pages, 5 stacked manage sections, floating theme toggle | Design system + landing + dashboard + tabbed manage + focused practice flow |

URLs (old ones get redirects):

```
/                       → landing (redirects to /app/home when logged in)
/practice               → question grid (public)
/practice/[id]          → practice page   (was /practiceQuestion?question=N)
/auth/*                 → auth pages (unchanged)
/app/home               → dashboard      (was /chempuzz/home)
/app/manage/*           → manage tabs    (was /chempuzz/manage#…)
/app/profile            → profile        (was /chempuzz/user/profile)
```

---

## Phase 0 — Safety net & hygiene ✅

- [x] Branch `modernization` off current default
- [x] Add `mise.local.toml` / `mise.*.local.toml` to `.gitignore`; flag the NVIDIA key in
      `mise.local.toml` for rotation (it lived in a plaintext file)
- [x] Baseline check: `bun install`, `bun run build`, `tsc --noEmit` pass
- [x] Note: no tests exist; we rely on typecheck + build + manual smoke tests

## Phase 1 — Toolchain via mise ✅

- [x] `mise.toml`: `[tools] bun = "1.5"`, `node = "26"` + `[tasks]` for dev/build/lint/typecheck/db:*
- [x] Sync `.bun-version` (1.5.0) and `.nvmrc` (26); `bun.lockb` → text `bun.lock`
- [x] `package.json` scripts: `dev` without `--inspect`, `lint`, `typecheck`

## Phase 2 — Dependency upgrades ✅

- [x] Next 16.5.3 (Turbopack) + React 19.3.1 + next-auth 5.0.0-beta.32
- [x] Tailwind 4.3 + tw-animate-css + OKLCH tokens; shadcn registry refreshed
- [x] Zod 4.6 + @hookform/resolvers 7 + react-hook-form 7.94
- [x] Tiptap 3.35 (StarterKit v3 consolidated API) + Ketcher 3.21
- [x] Drizzle 0.45 / kit 0.31 (push verified against live Postgres)
- [x] ESLint 10 flat config, TypeScript 5.9.3, bcryptjs 3, Resend 6, misc
- [x] Cleanup: pg/@neondatabase/serverless/dotenv/tsx/uuid removed; sonner-only toasts
- Note: `react-icons` kept — subpath imports (`react-icons/fc|fa`) in auth components
- Note: `drizzle-kit generate` requires an interactive TTY with kit 0.31 (snapshot
  diff prompt); `db:push` is the local workflow and works

## Phase 3 — Refactors ✅

- [x] ESLint flat config with typed linting + drizzle rules; legacy config removed
- [x] Route restructure with permanent redirects for all legacy URLs
- [x] `src/app/route.ts` + `chempuzz/page.tsx` redirect hacks removed (server pages)
- [x] Manage data fetching parallelized (Promise.all; later per-tab pages)
- [x] proxy.ts public-route matching supports dynamic sub-routes (/practice/:id)

## Phase 4 — UI/UX full redesign ✅

- [x] Design system: OKLCH light/dark tokens, lab-teal accent, Geist fonts
- [x] App shell: glass navbar, org switcher with images, theme toggle, mobile sheets
- [x] Landing page at `/` with hero/features/how-it-works/footer
- [x] Dashboard with greeting + quick actions + restyled question grid + empty state
- [x] Manage tabbed sub-pages with pill navigation
- [x] Practice flow: attempts indicator, confetti overlay, solution banner,
      Ctrl/Cmd+Enter submit
- [x] Auth cards rebranded; UserButton polished; logout nesting fixed
- [x] System pages: error.tsx, not-found.tsx, loading.tsx skeletons

## Phase 5 — Verification & docs ✅

- [x] typecheck / lint (0 errors) / production build all green (22 routes)
- [x] Runtime smoke test via dev server: `/`, `/practice`, `/practice/:id` (seeded
      question renders), `/auth/login`, auth guard redirects, legacy 308 redirects,
      Tailwind tokens confirmed in compiled CSS
- [x] `drizzle-kit push` verified against live Postgres
- [x] README written (overview, mise quickstart, env vars, structure)
- Remaining for manual testing with real credentials: OAuth + email verification
  flows, uploadthing uploads, Ketcher draw→submit interaction (client-side JS)

## Risks & mitigations

| Risk | Mitigation |
| --- | --- |
| Ketcher 3 breaking API (core feature) | Spike first in Phase 2.4 before the UI work; sketcher isolated in one component |
| next-auth beta churn | Config surface is small; JWT strategy already; test all providers |
| Tailwind 4 class renames | shadcn refresh + manual sweep of `space-x`, gradients, shadows |
| Zod 4 schema API changes | Only `formSchemas.ts` + `env.js` use zod; small blast radius |
| Remote indigo service availability | Endpoint is external (`indigo.chemistrypuzzles.ca`); keep URL configurable via env |
