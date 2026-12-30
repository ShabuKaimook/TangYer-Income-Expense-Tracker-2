# TangYer

Private income and expense tracker that reads bank slips.

You need [Bun](https://bun.sh) 1.4 or newer. Node and npm are not needed.

## Run it

Set up once:

```bash
bun install
cd apps/api
cp .env.example .env
bun run db:migrate
```

Write your email in `ALLOWED_EMAILS` in `apps/api/.env`. Only those people can sign in.

Then start both from the main folder, each in its own terminal:

```bash
bun run dev:api
bun run dev
```

- App: http://localhost:5173. It sends `/api` to the API on port 3000.
- API: http://localhost:3000/api/health
- First time: choose "สร้างบัญชี". Without Resend, the link to set your password is printed in the terminal of the API.
- Components: http://localhost:5173/dev (only while developing)
- To try the app without the API, set `VITE_SAMPLE_DATA=true` in `apps/web/.env`. Nothing is saved.
- The iPhone connection pages still show sample data.

### Choose a database

Set `DATABASE_URL` in `apps/api/.env`, then run `bun run db:migrate`. Nothing else changes.

| Database | `DATABASE_URL` |
| --- | --- |
| Local SQLite file (default) | `file:./data/dev.db` |
| Turso or libSQL | `libsql://…`, and `DATABASE_AUTH_TOKEN` for Turso |
| Postgres, Supabase, Neon | `postgres://user:password@host:5432/name` |

Changing the URL later starts with an empty database. It does not move your data.

### Login

Nobody can sign up. In `apps/api/.env`, write who can use the app:

```bash
ALLOWED_EMAILS=you@example.com,mom@example.com
```

Then choose one:

**With Google.** Make a "Web application" client in the [Google console](https://console.cloud.google.com/auth/clients) with this redirect URI:

```text
http://localhost:5173/api/auth/callback/google
```

Online, use your own `APP_URL` in place of `http://localhost:5173`. Then set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.

**With an email and password.** Leave both Google settings empty. A person asks for a link with their email and sets a password with it. "Forgot password" works the same way.

- **Emails** are sent with [Resend](https://resend.com). Set `RESEND_API_KEY`. To write to anyone but yourself, you also need your own domain in `EMAIL_FROM`.
- **Without Resend**, print a link and send it yourself: `bun run auth:link mom@example.com`

Online, also set `NODE_ENV=production`, `APP_URL` and `AUTH_SECRET`.

Removing an email from the list ends that person's access after a restart. Their data stays.

### Choose an AI model

Set `AI_MODEL` and `AI_API_KEY` in `apps/api/.env`. An empty `AI_MODEL` uses the default in `apps/api/src/constants/ai.ts`. Nothing reads slips yet, so these settings do nothing until that is built.

## Check everything

```bash
bun run test
bun run typecheck
bun run build
```

## License

[MIT](LICENSE)
