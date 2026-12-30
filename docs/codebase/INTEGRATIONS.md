# External Integrations

## Core Sections (Required)

### 1) Integration Inventory

| System | Type (API/DB/Queue/etc) | Purpose | Auth model | Criticality | Evidence |
|--------|---------------------------|---------|------------|-------------|----------|
| PostgreSQL | DB | All persistence (users, orgs, roles, sets/types/levels/questions, Auth.js tables, tokens) | `DATABASE_URL` connection string (postgres.js) | high | `src/server/db/index.ts`, `src/server/db/schema.ts` |
| Resend | Email API | Verification, password-reset, and 2FA-code emails | `AUTH_RESEND_KEY` bearer key; from address `schemlab@resend.dev` | high | `src/lib/mail.ts` |
| Auth.js OAuth: GitHub | OAuth provider | Social sign-in | `AUTH_GITHUB_ID`/`AUTH_GITHUB_SECRET` | med | `src/server/auth/config.ts` |
| Auth.js OAuth: Google | OAuth provider | Social sign-in | `AUTH_GOOGLE_ID`/`AUTH_GOOGLE_SECRET` | med | `src/server/auth/config.ts` |
| Auth.js Resend provider | Magic-link provider | Email sign-in option | `AUTH_RESEND_KEY` | med | `src/server/auth/config.ts` (providers array) |
| UploadThing | File storage API + CDN (`utfs.io`) | Question media uploads (images ≤4MB, videos ≤16MB) | `UPLOADTHING_TOKEN` | med | `src/server/uploadthing/core.ts`, `next.config.mjs` |
| Indigo structure service (remote) | HTTP API (Ketcher service provider) | Molecule rendering/SMILES backend for the sketcher | none (public endpoint) | high (core practice feature) | `src/components/sketcher/editor.tsx` (`env.NEXT_PUBLIC_INDIGO_URL` + `/v2`, default `https://indigo.chemistrypuzzles.ca`) |

### 2) Data Stores

| Store | Role | Access layer | Key risk | Evidence |
|-------|------|--------------|----------|----------|
| PostgreSQL (docker container locally; Neon in deployed envs) | System of record | Drizzle ORM over postgres.js, single cached connection (pool sized for serverless, `prepare: false` for the Neon transaction-mode pooler) | Connection string in `mise.local.toml` / Vercel env — use Neon's pooled connection string; no migrations beyond initial schema (`drizzle/0000_flat_lady_vermin`) | `src/server/db/index.ts`, `drizzle/meta/_journal.json` |

Schema notes (verifiable from `src/server/db/schema.ts`): Auth.js tables (`user`,
`account`, `verificationToken`, `authenticator`) plus domain tables (`organization`,
`role`, `user_organization_role`, `set`, `type`, `level`, `question`, `answer`,
`PasswordResetToken`, `TwoFactorToken`). Enums: `name` (roles — note the enum is
literally named `name`), `visibility`. The `answer` table exists but is unused by any
call helper; questions store their answer inline as SMILES `varchar(1024)`.

### 3) Secrets and Credentials Handling

- Credential sources: `mise.local.toml` (gitignored — the single local secrets file,
  auto-loaded by mise and injected into every `mise run` task; template:
  `mise.local.toml.example`), validated at import time by `src/env.js`
  (`@t3-oss/env-nextjs` + Zod 4). Deployed environments (Vercel) set the same
  variables in the dashboard; `package.json` `engines.node` pins Node 26 there.
- Hardcoding checks: none remaining — the email link domain is `env.APP_URL` and the
  Indigo endpoint is `env.NEXT_PUBLIC_INDIGO_URL` (both optional with production
  defaults, configured in `src/env.js`)
- Rotation/lifecycle: no documented rotation process; a NVIDIA API key previously sat
  in a plaintext file (flagged for rotation during modernization)

### 4) Reliability and Failure Behavior

- Retry/backoff behavior: none implemented for any external call (Resend sends are
  fire-and-forget `await`s; failures propagate as thrown errors caught by callers'
  `.catch(() => toast.error(...))` or swallowed with `console.log`)
- Timeout policy: none configured in code for Resend/Indigo/postgres.js (library defaults)
- Circuit-breaker or fallback: none; `mail.ts` returns void and lets callers decide
- Practice sketcher: Ketcher `errorHandler` + failed `setMolecule` fall back to
  `router.refresh()` (`src/components/sketcher/editor.tsx`)

### 5) Observability for Integrations

- Logging around external calls: minimal — `console.log(e)` in UploadThing error
  callback and social sign-in catch; no structured logging
- Metrics/tracing: none (no APM, no OpenTelemetry, no dashboard config in repo)
- Missing visibility gaps: email delivery status, Indigo service latency/uptime,
  DB query performance, upload failure rates

### 6) Evidence

- `src/server/db/index.ts` (DB client), `src/server/db/schema.ts` (schema + enums)
- `src/lib/mail.ts` (Resend usage, hardcoded domain)
- `src/server/auth/config.ts` (OAuth providers), `mise.local.toml.example` + `src/env.js` (secrets contract)
- `src/server/uploadthing/core.ts` + `src/components/UploadDropzone.tsx` (uploads)
- `src/components/sketcher/editor.tsx` (Indigo endpoint)
- `docs/codebase/.codebase-scan.txt` (CI/CD: none; monitoring configs: none)
