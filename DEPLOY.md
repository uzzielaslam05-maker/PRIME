# Deploying PRIME for free (off Replit)

| Piece | Host | Free-tier notes |
|---|---|---|
| Frontend | **Vercel** | Static site. Also proxies `/api/*` to the backend so the login cookie stays same-origin. |
| Backend | **Render** (Web Service, free) | Sleeps after a period of inactivity; the first request afterwards is slow. |
| Database | **Neon** (Postgres) | Auto-suspends when idle; wakes on the next query. |
| Login | **Google OAuth** | Free. |
| AI features | **OpenRouter** | Free models are rate-limited. Optional: the app runs without it. |

Do the steps in this order. Each step gives you a value the next one needs.

## 0. Put the project on GitHub

Create a new **private** GitHub repo and push this folder to it. `.env` files are
already git-ignored. Never commit real keys.

## 1. Database: Neon

1. Sign up at neon.tech and create a project. Pick the **Singapore** region (closest to you).
2. Copy the connection string (`postgres://...?sslmode=require`). Keep it handy as `DATABASE_URL`.
3. If the schema step in step 3 fails, turn **Connection pooling off** in Neon's
   connection dialog and use that direct string instead.

## 2. AI key: OpenRouter (optional)

Sign up at openrouter.ai, create an API key (`sk-or-v1-...`). `render.yaml` uses the
`openrouter/free` router model, which picks an available free model for you.
Skip this and leave the key empty if you want to add AI later: the app still boots,
and the AI panels show their built-in fallback tips.

## 3. Backend: Render

1. render.com -> **New -> Blueprint** -> connect your GitHub repo. It reads `render.yaml`.
2. Fill the prompted secrets:
   - `DATABASE_URL`: from step 1
   - `AI_INTEGRATIONS_OPENAI_API_KEY`: from step 2 (or any placeholder)
   - `OAUTH_CLIENT_ID`, `OAUTH_CLIENT_SECRET`, `PUBLIC_ORIGIN`: put a placeholder for now; you set the real values in steps 5-6.
3. Deploy. The build installs packages, creates your database tables, and builds the server.
4. Open `https://<your-service>.onrender.com/api/healthz`. You should see a small JSON "ok".
5. Copy the service hostname (for example `prime-api.onrender.com`).

## 4. Frontend: Vercel

1. In the repo, edit **`vercel.json`**: replace `YOUR-RENDER-SERVICE.onrender.com` with your Render hostname. Commit and push.
2. vercel.com -> **Add New Project** -> import the repo. Leave the root directory as the repo root;
   the install, build and output settings come from `vercel.json`. No environment variables needed.
3. Deploy, then copy your Vercel URL (for example `https://prime-xyz.vercel.app`).

## 5. Google login

1. console.cloud.google.com -> create a project -> **APIs & Services -> OAuth consent screen**
   (External). While the app is in **Testing**, add your own Google account under *Test users*,
   or sign-in will be refused.
2. **Credentials -> Create credentials -> OAuth client ID -> Web application**.
   - Authorized JavaScript origin: `https://prime-xyz.vercel.app` (your Vercel URL)
   - Authorized redirect URI: `https://prime-xyz.vercel.app/api/callback`
3. Copy the Client ID and Client secret.

## 6. Finish the Render settings

In Render -> your service -> **Environment**, set:

- `PUBLIC_ORIGIN` = your Vercel URL, with no trailing slash
- `OAUTH_CLIENT_ID` and `OAUTH_CLIENT_SECRET` = from step 5

Save. Render redeploys on its own.

## 7. Test

Open your Vercel URL, sign in with Google, create a habit, open the AI Coach page.

## Things to know

- **Cold starts.** After idle time the first request can take about a minute while Render wakes up.
  Vercel's proxy may time out on that first call. Just reload. For a smoother demo, open
  `/api/healthz` on the Render URL a minute before showing it, or add a free uptime pinger.
- **Free AI models** are rate-limited and sometimes return malformed output; the app falls back to
  stock tips when that happens.
- **Not tested from my side:** the real Google login, the Neon database and the AI calls could not be
  reached from my sandbox. I built both halves, booted the server, and checked the health and
  anonymous-user endpoints. The first live sign-in is the real test, so if something fails, send me the Render log.
- Replit-only files (`.replit`, `replit.md`, `.agents`) are harmless and can stay.
