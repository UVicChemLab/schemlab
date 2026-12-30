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

## Phase 0 — Safety net & hygiene

- [ ] Branch `modernization` off current default
- [ ] Add `mise.local.toml` / `mise.*.local.toml` to `.gitignore`; flag the NVIDIA key in
      `mise.local.toml` for rotation (it lived in a plaintext file)
- [ ] Baseline check: `bun install`, `bun run build`, `tsc --noEmit` pass (with
      `SKIP_ENV_VALIDATION=1` where needed) so we can attribute breakage to the upgrade
- [ ] Note: no tests exist; we rely on typecheck + build + manual smoke tests
      (documented at the end)

## Phase 1 — Toolchain via mise

- [ ] `mise.toml`: `[tools] bun = "1.5"`, `node = "26"` (keep `agent-launcher` entry),
      plus `[tasks]`: `dev`, `build`, `start`, `lint`, `typecheck`, `format`,
      `db:generate|migrate|push|studio`, `setup` (install + env copy)
- [ ] Sync `.bun-version` (1.5.0) and `.nvmrc` (26); delete `bun.lockb` → regenerate as
      text `bun.lock`
- [ ] `package.json` scripts: `dev` (drop `--inspect` or make optional), `lint: eslint .`,
      add `typecheck: tsc --noEmit`
- [ ] `start-database.sh` still works with Node 26 postgres image (keep)

## Phase 2 — Dependency upgrades (clustered, typecheck between clusters)

1. **Framework**: next@16, react/react-dom@19.3, @types/*, next-auth@beta.32,
   @auth/core, @auth/drizzle-adapter
   - `middleware.ts` → `proxy.ts`; `next.config.js` → `next.config.ts`
   - `next lint` is removed in Next 16 → ESLint CLI + flat config (Phase 3)
   - Verify `params`/`searchParams` async usage (already Promise-based ✔)
2. **Styling**: tailwindcss@4 + `@tailwindcss/postcss`, `tw-animate-css`,
   tailwind-merge@3, `postcss.config.mjs`, rewrite `globals.css`
   (`@import "tailwindcss"` + `@theme` + OKLCH tokens), update `components.json`
   (cssVariables: true) and re-add required shadcn primitives via new CLI
   (`@tailwindcss/typography` stays, loaded via `@plugin`)
3. **Forms/validation**: zod@4 (`.email()` → `z.email()` etc. in `formSchemas`),
   @hookform/resolvers@7, react-hook-form@latest
4. **Editors**: @tiptap/*@3 — extensions consolidated (`@tiptap/extensions`,
   `@tiptap/extension-list`, `@tiptap/extension-text-align`, `@tiptap/extension-image`);
   evaluate `tiptap-extension-resize-image` compat, else implement resize handling;
   ketcher-react/ketcher-core@3.21 — adapt `SketcherEditor` to v3 API (service provider,
   buttons config), verify against the remote indigo endpoint
5. **Data**: drizzle-orm@0.45, drizzle-kit@0.31; remove `pg` +
   `@neondatabase/serverless` (unused); keep postgres.js client
6. **Misc majors**: eslint@10, typescript@5.9.3, bcryptjs@3, sonner@2, resend@6,
   lucide-react, next-themes, uploadthing@7.7, cmdk, react-confetti
7. **Cleanup**: remove `uuid` (→ `crypto.randomUUID`), `react-icons`, `dotenv`,
   `eslint-plugin-next` (dead 0.0.0 stub), `@radix-ui/react-icons` (new shadcn uses
   lucide), duplicate toast stack (keep sonner, drop toast/use-toast/toaster)

## Phase 3 — Refactors

- [ ] ESLint flat config `eslint.config.mjs` (typescript-eslint + next + drizzle rules,
      incl. `enforce-delete-with-where`); delete `.eslintrc.cjs`
- [ ] Route restructure per table above; `redirects()` in next.config for
      `/practiceQuestion`, `/chempuzz/*`; delete `src/app/route.ts` hack; replace
      `chempuzz/page.tsx` client redirect with server redirect
- [ ] `ManageOrgPage`: fetch all data with `Promise.all` instead of sequential awaits
- [ ] Auth callbacks/env.js: adjust for Zod 4; keep behavior identical
- [ ] Path aliases stay (`~/`); server actions API unchanged

## Phase 4 — UI/UX full redesign

1. **Design system**: OKLCH tokens for light/dark, lab-flavored accent (teal/emerald
   proposal), radius scale, Geist Sans + Geist Mono (drop Merriweather), typography
   plugin for question HTML, motion tokens for dialogs/toasts
2. **App shell**: sticky glass navbar — logo + active org name, nav links, org switcher
   (dropdown with org images + roles), user menu, theme toggle in navbar (remove the
   floating one); mobile: Sheet menu; footer on public pages
3. **Landing page** (`/`): hero with logo/compound, feature cards (practice, sketcher,
   organizations), CTA → sign in / practice
4. **Dashboard** (`/app/home`): greeting, role-aware quick actions, stats (sets,
   questions, recent), continue-practice links
5. **Manage**: `/app/manage` layout with tabs/sub-pages per entity (Organizations,
   Sets, Types, Levels, Questions), data tables with search/sort/pagination, consistent
   CRUD dialogs, empty states, sonner toasts, optimistic updates
6. **Practice flow** (`/practice/[id]`): question in prose card, Ketcher in stable
   panel, attempts remaining indicator, submit via button + `Ctrl/Cmd+Enter`,
   success → confetti overlay + "Next question" CTA, exhausted attempts → reveal
   solution banner, prev/next navigation, skeletons via `loading.tsx`
7. **Auth pages**: split-panel layout (brand | form), consistent error/success states
8. **System pages**: `error.tsx`, `not-found.tsx`, per-route `loading.tsx`

## Phase 5 — Verification & docs

- [ ] `bun run typecheck`, `bun run lint`, `bun run build` all green
- [ ] Manual smoke test: login (credentials + OAuth), verify sketcher SMILES flow
      (draw → submit → correct/wrong → solution reveal), manage CRUD for all five
      entities, image upload, email verification flow, dark mode, mobile widths
- [ ] `drizzle-kit push` against local DB; schema unchanged (no migrations needed)
- [ ] Write README: overview, features, mise quickstart, env vars table, scripts,
      architecture, deploy notes

## Risks & mitigations

| Risk | Mitigation |
| --- | --- |
| Ketcher 3 breaking API (core feature) | Spike first in Phase 2.4 before the UI work; sketcher isolated in one component |
| next-auth beta churn | Config surface is small; JWT strategy already; test all providers |
| Tailwind 4 class renames | shadcn refresh + manual sweep of `space-x`, gradients, shadows |
| Zod 4 schema API changes | Only `formSchemas.ts` + `env.js` use zod; small blast radius |
| Remote indigo service availability | Endpoint is external (`indigo.chemistrypuzzles.ca`); keep URL configurable via env |
