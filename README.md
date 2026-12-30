# Slip Tracker

Private income and expense tracker that reads bank slips.

You need [Bun](https://bun.sh) 1.4 or newer. Node and npm are not needed.

## Run it

Set up once:

```bash
bun install
cd apps/api
cp .env.example .env
bun run db:migrate
bun run db:seed
```

Then start both from the main folder, each in its own terminal:

```bash
bun run dev:api
bun run dev
```

- App: http://localhost:5173. It sends `/api` to the API on port 3000.
- API: http://localhost:3000/api/health
- Components: http://localhost:5173/dev (only while developing)
- To try the app without the API, set `VITE_SAMPLE_DATA=true` in `apps/web/.env`. Nothing is saved.
- There is no login yet. Every request is the development user, and the API refuses to start in production.

### Choose a database

Set `DATABASE_URL` in `apps/api/.env`, then run `bun run db:migrate`. Nothing else changes.

| Database | `DATABASE_URL` |
| --- | --- |
| Local SQLite file (default) | `file:./data/dev.db` |
| Turso or libSQL | `libsql://…`, and `DATABASE_AUTH_TOKEN` for Turso |
| Postgres, Supabase, Neon | `postgres://user:password@host:5432/name` |

Changing the URL later starts with an empty database. It does not move your data.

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
