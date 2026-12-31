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
- The iOS Shortcut that sends slips is not built yet. The widgets are.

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

### Add a bank

If a bank or wallet is missing from the list, add it to `EXTRA_BANKS` in `apps/api/.env` and restart the API:

```bash
EXTRA_BANKS=TRUEMONEY:ทรูมันนี่,ICBCT:ไอซีบีซี ไทย
```

Each one is `CODE:name`. The code uses 2 to 20 English letters or numbers, and should stay the same once accounts use it. Write the name as slips show it, because the AI looks for it too.

### Home Screen widgets

Two medium widgets for iPhone, made with the free app [Scriptable](https://scriptable.app): this month, and what you can still spend today.

In the app, open Settings > วิดเจ็ตหน้าจอโฮม and follow the steps there. The script is in `scriptable/tangyer-widget.js`.

- Each person makes their own code. It can only read the widget totals, and removing it in the app stops that widget.
- Your iPhone must be able to reach the app. To try it before the app is online, use the same Wi-Fi and write the address of your computer, such as `http://192.168.1.5:3000`, when the script asks. Do that only on your own Wi-Fi, because `http` does not hide the code.
- The script asks for new numbers about every 30 minutes, but iOS decides when. Without internet it shows the last ones.

### Read slips with AI

1. Get a free key at [console.groq.com/keys](https://console.groq.com/keys).
2. Put it in `AI_API_KEY` in `apps/api/.env`, and restart the API.
3. Add your bank accounts in the app, with the digits your slips show. That is how it knows if a slip is money in or out.

Every slip waits on the review page until you confirm it. Anything the AI could not read stays empty. Without a key, or when the free limit is used up, you fill in the slip yourself.

Slip images are sent to the AI service, so check how it handles your data. In Groq, turn on Zero Data Retention under Data Controls.

To use another service, set `AI_BASE_URL` to its OpenAI style address and `AI_MODEL` to a model that can read images. The defaults are in `apps/api/src/constants/ai.ts`.

## Check everything

```bash
bun run test
bun run typecheck
bun run build
```

## License

[MIT](LICENSE)
