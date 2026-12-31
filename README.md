# ChemPuzz

An open-source interactive chemistry practice platform. Students sharpen their
chemistry skills by answering questions - many of them by drawing molecular
structures in the browser - while universities and labs author and organize the
question banks behind them.

Check out the [demo video](https://youtu.be/qkFPzPmK9L0) for a three-minute
product tour of the platform.

## Features

- **Practice flow** - browse question sets, draw answers with an embedded
  chemical structure editor (Ketcher), get instant SMILES-based feedback,
  attempt tracking, and solution reveal after five tries
- **Organizations** - universities/labs manage their own question sets, levels
  and question types with role-based permissions (admin / org admin /
  instructor / student); sets, types, and levels can also be created without an
  organization
- **Rich question authoring** - questions written in a Tiptap rich-text editor
  with image upload support (UploadThing)
- **Authentication** - email/password with verification, GitHub & Google OAuth,
  password reset and two-factor scaffolding (Auth.js v5)

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | [Next.js 16](https://nextjs.org) (App Router, Turbopack) + React 19 |
| Styling | [Tailwind CSS 4](https://tailwindcss.com) with CSS-first `@theme` tokens + shadcn/ui |
| Auth | [Auth.js v5](https://authjs.dev) (JWT strategy, Drizzle adapter) |
| Database | PostgreSQL via [Drizzle ORM](https://orm.drizzle.team) |
| Validation | [Zod 4](https://zod.dev) + react-hook-form |
| Editors | Ketcher 3 (structure drawing), Tiptap 3 (rich text) |
| File storage | [UploadThing](https://uploadthing.com) |
| Email | [Resend](https://resend.com) |
| Tooling | [Bun 1.5](https://bun.sh) + Node 26, managed with [mise](https://mise.jdx.dev); ESLint 10 (flat config), TypeScript 5.9 |

## Getting started

### Prerequisites

- [mise](https://mise.jdx.dev/installing-mise.html) - runtime manager
- [Docker](https://docs.docker.com/get-docker/) - for the local database
- (Optional) [bun](https://bun.sh) installed directly if you prefer - mise can
  install/pin it for you

### Setup

```bash
# Install the pinned runtimes (bun 1.5, node 26) and dependencies;
# also creates mise.local.toml from the template on first run
mise run setup

# Start the local Postgres database (Docker container)
mise run db-up

# Apply the schema (existing/deployed DBs: apply SQL in drizzle/, e.g.
# drizzle/0001_optional_organization.sql)
mise run db-push

# Optional: mirror production data into local dev (wipes local data!)
mise run db-sync
```

`mise run db-sync` dumps production (via `PROD_DATABASE_URL`, the **direct**
Neon endpoint, added to `mise.local.toml`) and restores it locally. The local
dev DB then contains real user emails, password hashes and OAuth tokens -
keep it on your machine and never commit or share dumps.

Then fill in `mise.local.toml` (created from `mise.local.toml.example` by
`mise run setup`) with your real credentials - see the environment variables
table below. **This is the single local secrets file** (gitignored). Run
commands through mise tasks so the variables are always present.

### Development

```bash
mise run dev          # Next.js dev server at http://localhost:3000
mise run lint         # ESLint (flat config)
mise run typecheck    # tsc --noEmit
mise run build        # Production build
```

Run `mise tasks` to see all available tasks (database, build, etc.).

> `bun`/`node` versions are pinned in `mise.toml`; if you use mise, entering
> the project directory activates them automatically.

### Environment variables

Copy `mise.local.toml.example` to `mise.local.toml` and fill in:

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `AUTH_SECRET` | Auth.js session secret (`openssl rand -base64 32`) |
| `AUTH_RESEND_KEY` | Resend API key (verification & password-reset emails) |
| `AUTH_GITHUB_ID` / `AUTH_GITHUB_SECRET` | GitHub OAuth app credentials |
| `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` | Google OAuth credentials |
| `UPLOADTHING_TOKEN` | UploadThing token for image uploads |

The structure sketcher uses a remote Indigo service provider; its URL is
configured in `src/components/sketcher/editor.tsx`.

## Project structure

```
src/
├── app/
│   ├── (public)/         # Public routes: landing, /practice, /auth, /api
│   └── app/              # Protected app: /app/home, /app/manage/*, /app/profile
├── actions/              # Server actions (auth, CRUD)
├── components/           # UI: shell, question, manage dialogs, shadcn/ui primitives
├── lib/                  # Routes, schemas, tokens, utilities
└── server/
    ├── auth/             # Auth.js config, permissions matrix
    ├── db/               # Drizzle client, schema, query helpers
    └── uploadthing/      # File upload router
```

## Contributing

Issues and pull requests are welcome. Please run `mise run lint` and
`mise run typecheck` before submitting.

## License

Open source - see the repository for licensing details.
