# Deploying PRIME for free: Vercel + Neon (no card needed)

Everything runs on Vercel: the website, and the API as a serverless function (`api/index.js`).

| Piece | Host |
|---|---|
| Website + API | **Vercel** (free Hobby plan) |
| Database | **Neon** Postgres (free) |
| Login | **Google OAuth** (free) |
| AI features | **OpenRouter** (free models, optional) |

## Environment variables (set in Vercel -> Project -> Settings -> Environment Variables)

| Key | Value |
|---|---|
| `DATABASE_URL` | Neon connection string (`postgresql://...?sslmode=require`) |
| `ISSUER_URL` | `https://accounts.google.com` |
| `OAUTH_CLIENT_ID` | from Google Cloud |
| `OAUTH_CLIENT_SECRET` | from Google Cloud |
| `OAUTH_SCOPE` | `openid email profile` |
| `OAUTH_PROMPT` | `select_account` |
| `OAUTH_ACCESS_TYPE` | `offline` |
| `PUBLIC_ORIGIN` | your site URL, e.g. `https://prime.vercel.app` (no trailing slash) |
| `AI_INTEGRATIONS_OPENAI_BASE_URL` | `https://openrouter.ai/api/v1` |
| `AI_INTEGRATIONS_OPENAI_API_KEY` | OpenRouter key |
| `AI_TEXT_MODEL` | `openrouter/free` |

`DATABASE_URL` must be set for the build, because the build creates the database tables.

## Order of steps

1. GitHub repo with this code (done).
2. Neon project + connection string.
3. OpenRouter key (optional).
4. Vercel: import the repo, add the variables above, deploy.
5. Google OAuth: create the client with your Vercel URL, then add `OAUTH_CLIENT_ID`,
   `OAUTH_CLIENT_SECRET` and `PUBLIC_ORIGIN` in Vercel and **redeploy**.
   - Authorized JavaScript origin: your Vercel URL
   - Authorized redirect URI: `<your Vercel URL>/api/callback`
   - While the Google app is in Testing mode, add your own account under Test users.
6. Test: open the site, sign in, create a habit, open AI Coach.

## If you change the server code

`api/index.js` is a prebuilt bundle of `artifacts/api-server`. After editing server code, run
`pnpm --filter @workspace/api-server run build:vercel`, then commit the updated `api/index.js`.

## Limits and notes

- Vercel's free plan limits function run time. It is set to 60 seconds; slow free AI replies can still fail and then show fallback tips.
- Free OpenRouter models are rate-limited and sometimes return malformed output; the app falls back to stock tips.
- Not tested from my side: the real Google login, the Neon database and the AI calls (my sandbox cannot reach them), and the Vercel deploy itself. I bundled the function and ran it locally as a handler; health, anonymous-user and 401 checks pass.
- Replit-only files (`.replit`, `replit.md`, `.agents`) are harmless.
