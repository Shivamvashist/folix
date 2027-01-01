# Environment variables

All variables are declared and validated in [`apps/web/src/env.ts`](../../apps/web/src/env.ts). The app refuses to start, with a clear message, when a required one is missing or malformed.

Local values go in `apps/web/.env.local` (git-ignored). The template is [`apps/web/.env.example`](../../apps/web/.env.example). The list for the live site, ready to paste into Vercel, is [`.env.example`](../../.env.example) in the root. Production and preview values are set in the Vercel project.

## Current variables

| Variable                | Required | Used for                                | Notes                                                                                                                                                                                                   |
| ----------------------- | -------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_APP_URL`   | Yes      | Absolute URLs, auth callbacks, metadata | No trailing slash. Sent to the browser.                                                                                                                                                                 |
| `NEXT_PUBLIC_PREMIUM`   | No       | The switch for premium                  | `on` or `off`. Off when left out. See "The switch for premium" below. Built in, so redeploy after a change.                                                                                             |
| `DATABASE_URL`          | Yes      | Postgres connection                     | On Neon, use the pooled connection string.                                                                                                                                                              |
| `DATABASE_URL_UNPOOLED` | No       | Migrations                              | The direct connection. `pnpm db:migrate` prefers it when set.                                                                                                                                           |
| `BETTER_AUTH_SECRET`    | Yes      | Signing sessions                        | At least 32 characters. `openssl rand -base64 32`. Different per environment.                                                                                                                           |
| `GOOGLE_CLIENT_ID`      | No       | Google sign-in                          | Both Google values are needed for the button to appear.                                                                                                                                                 |
| `GOOGLE_CLIENT_SECRET`  | No       | Google sign-in                          | Redirect URI: `<app url>/api/auth/callback/google`. The app does not start with only one of the two.                                                                                                    |
| `GITHUB_CLIENT_ID`      | No       | GitHub sign-in                          | Both GitHub values are needed for the button to appear.                                                                                                                                                 |
| `GITHUB_CLIENT_SECRET`  | No       | GitHub sign-in                          | Callback URL: `<app url>/api/auth/callback/github`. The app does not start with only one of the two.                                                                                                    |
| `RESEND_API_KEY`        | No (dev) | Sending magic link emails               | Without it, links print to the server console in development. Required in production.                                                                                                                   |
| `EMAIL_FROM`            | No       | The sender of emails                    | Required when `RESEND_API_KEY` is set. Use an address on the verified domain.                                                                                                                           |
| `CONTACT_EMAIL`         | No       | Public contact address                  | Shown on the privacy and terms pages. They are a draft without it. Read at build time, so redeploy after a change.                                                                                      |
| `GEMINI_API_KEY`        | No       | Reading uploaded CVs                    | A Google AI Studio key, in a project with billing on. Used for CVs only. Without it, built-in rules read them. Also changes the privacy policy and the note at the upload, so redeploy after adding it. |
| `CRON_SECRET`           | No       | The daily clean-up                      | At least 16 characters. Vercel sends it by itself with each scheduled call. Without it the clean-up is closed and nothing breaks.                                                                       |
| `PAGES_DOMAIN`          | No       | Subdomains for pages                    | Only the name, like `folix.in`, for `shivam.folix.in`. Needs a wildcard at Vercel first: [addresses.md](addresses.md). `localhost` tries it out on your computer.                                       |
| `VERCEL_DOMAINS_TOKEN`  | No       | People's own domains                    | A Vercel token that may change the project's domains. Production only. Without it nobody can connect one.                                                                                               |
| `VERCEL_PROJECT_ID`     | No       | The same                                | Vercel fills it in by itself. Needed together with the token.                                                                                                                                           |
| `VERCEL_TEAM_ID`        | No       | The same                                | Only when the project belongs to a team.                                                                                                                                                                |
| `ADMIN_API_KEYS`        | No       | The admin API                           | Public keys, `id:read:key` or `id:full:key`, with commas between them. Made by `pnpm admin:keys`. Without it the API answers 404. See [admin-api.md](admin-api.md).                                     |
| `SKIP_ENV_VALIDATION`   | No       | Skipping validation                     | `true` only for tooling that must load the config without real values. Never in production.                                                                                                             |

## The switch for premium

`NEXT_PUBLIC_PREMIUM` is the one switch for everything that is paid (decisions 288 to 290).

|                                                       | Off (or left out)                                                  | On                                         |
| ----------------------------------------------------- | ------------------------------------------------------------------ | ------------------------------------------ |
| Premium page, menu, tags, windows                     | Not there. `/app/premium` is not found                             | Shown                                      |
| The premium templates                                 | "Coming soon" in the gallery. Nobody can start or go live with one | Can be tried on, and published with a pass |
| Own address, hiding the Folix line, 90 days of visits | No word about them                                                 | Shown with a tag, open with a pass         |
| Portfolios                                            | 2, without mention of more                                         | 2, or 10 with a pass                       |
| Notes about interest                                  | None are made, and the privacy policy does not mention them        | Made                                       |

Whichever way it stands, nobody loses what they have: a page that is live in a premium template stays and can be updated while the switch is off, and a pass that is running keeps working. You can give yourself one to try things out on the live site (`pnpm premium:give`).

To switch it in Vercel: Settings > Environment Variables, change the value, then redeploy. On your computer: `apps/web/.env.local`, then restart `pnpm dev`. To make one of the five templates free, take it out of `PREMIUM_TEMPLATE_IDS` in `packages/schema/src/premium.ts`.

## Neon

The repo is linked to the Neon project with the Neon CLI (`neon.ts`, `.neon`). The CLI writes database variables to a root `.env.local`, but Next.js reads `apps/web/.env.local`, so after `neon deploy` or `neon env pull` run:

```powershell
pnpm env:sync
```

It copies `DATABASE_URL` and `DATABASE_URL_UNPOOLED` across and leaves every other line alone. Restart `pnpm dev` afterwards: a running dev server keeps its old database connection.

## Vercel

- **Root Directory** is `apps/web`. `apps/web/vercel.json` sets the framework, the build command (`scripts/vercel-build.mjs`) and the daily clean-up. Node 22 comes from `engines` in `package.json`.
- The build first checks the settings the site cannot start without, and stops with a list of what is missing before it touches the database. Without `NEXT_PUBLIC_APP_URL` it uses the address Vercel gives the project.
- A production build then applies migrations, using `DATABASE_URL_UNPOOLED` when set, then builds. If a migration fails the build fails and the old version stays up.
- A preview build never applies migrations. Give previews their own database, already migrated.
- The sign-in page and the legal pages are built once. After adding or changing `RESEND_API_KEY`, a Google or GitHub key, `GEMINI_API_KEY` or `CONTACT_EMAIL`, redeploy.
- Pick a function region close to the database. Every signed-in page makes several queries.

## Admins

`pnpm admin:grant <email>` and `pnpm admin:revoke <email>` give and take the admin role, which opens `/app/moderation`. The person must have signed in once. They use `DATABASE_URL` from the terminal if it is set, otherwise from `apps/web/.env.local`.

## Coming with later milestones

| Milestone | Variables                                                                |
| --------- | ------------------------------------------------------------------------ |
| 3         | `ANTHROPIC_API_KEY`                                                      |
| 6         | `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET` |
| 9         | `SENTRY_DSN`, `NEXT_PUBLIC_POSTHOG_KEY`                                  |

## Adding a variable

1. Declare it in `apps/web/src/env.ts` with a Zod type (server or client).
2. Add it, without a value, to `apps/web/.env.example` and, if the live site needs it, to the root `.env.example`.
3. Add it to the `env` list of the `build` task in `turbo.json`, or Turborepo hides it from the build. The build itself is never cached (decision 174).
4. Add a placeholder to `.github/workflows/ci.yml` if the build needs it.
5. Set it in Vercel for production and preview.
6. Add a row to this file.

## Rules

- Only `env.ts` reads `process.env`. Lint enforces this.
- `NEXT_PUBLIC_` variables are visible to everyone. Never put a secret behind that prefix.
- Never commit a real value. A value that leaked is rotated, not hidden.
- Use different keys for local, preview and production.
