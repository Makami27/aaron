# Deploying AARON (free tiers)

Prepared 27 Nov 2026. Nothing is deployed yet. Free-tier terms change often; the numbers below were
checked on that date (sources at the end). Re-check the pricing pages before you rely on them.

## The plan

```
visitor ──► Vercel (static client, CDN)
              │  /api/*  rewrite (same origin, so the admin cookie works)
              ▼
            Render free web service (Express, port from $PORT)
              │
              ▼
            Neon free Postgres
Paystack ──► Render directly: https://<service>.onrender.com/api/webhooks/paystack
```

| Part | Pick | Why, and the trade-off |
|---|---|---|
| Frontend | **Vercel Hobby** | Free, global CDN, and a `/api` rewrite keeps the API on the same origin (no CORS, admin cookie keeps working). Hobby is for non-commercial use only, which fits a portfolio with Paystack in test mode; a real shop would need Pro. Proxied API calls time out after 30 s. |
| | Netlify Free (not picked) | Now credit-based: 300 credits a month at 20 credits per GB is ≈ 15 GB. The landing page is ≈ 2 MB per first visit, so a TikTok spike (≈ 7,000 visits) would pause the site until next month. |
| API | **Render Free** | Real Node service, free, 750 instance hours per workspace per month. It sleeps after 15 min without traffic and takes up to ~1 min to wake, so the first shop request after a quiet spell is slow (the landing itself stays instant on Vercel). |
| | Railway (not picked) | Free plan is $1 of usage a month after a 30-day $5 trial: not enough for an always-available service. The $5/month Hobby plan has no sleep, if you ever want to pay. |
| Database | **Neon Free** | 1 GB per project, 100 compute-hours a month, scales to zero after 5 min idle and wakes in under a second. Never deletes or pauses a project for inactivity. The shop's data is tiny. |
| | Supabase Free (not picked) | Pauses the project after 7 days of low activity, so a recruiter opening the demo a week later would find it down until you restore it. |

## Environment variables

### Render (API)

| Name | Value | Notes |
|---|---|---|
| `NODE_ENV` | `production` | Turns on secure cookies and refuses the example secrets. |
| `APP_URL` | `https://<your-project>.vercel.app` | The site buyers see. Paystack sends them back to `APP_URL/order/<ref>`. No trailing slash. |
| `DATABASE_URL` | Neon connection string (**direct**, not `-pooler`), ending in `?sslmode=require` | Direct is safest for migrations and row locks. |
| `PAYSTACK_SECRET_KEY` | your `sk_test_…` from the Paystack dashboard | Test mode only. You paste it into Render yourself; it never goes in git. |
| `PAYSTACK_BASE_URL` | `https://api.paystack.co` | Locally this points at the fake Paystack. |
| `PAYSTACK_WEBHOOK_SECRET` | empty, or the dashboard's `whsec_…` if shown | Optional: enables the newer signature header. |
| `ADMIN_PASSWORD` | a long random password | The example value is refused in production. |
| `HOLD_MINUTES` | `15` | Optional; the default is 15. |
| `TRUST_PROXY` | `2` | Vercel's proxy + Render's load balancer. Verify it (checklist step 6.4). |
| `CORS_ORIGINS` | leave empty | Only needed if the client calls the API cross-origin (it doesn't in this plan). |

Render sets `PORT` itself; the server already reads it. Don't set `TEST_DATABASE_URL` or
`DOCKER_PAYSTACK_BASE_URL` there.

### Vercel (client, build time)

| Name | Value |
|---|---|
| `VITE_API_URL` | leave unset: the client calls its own `/api`, which `client/vercel.json` forwards to Render |
| `VITE_ENABLE_RECORD` | leave unset: `?record` and `?quality=full` then do nothing in production |

## CORS

None needed: with the Vercel rewrite the browser only ever talks to the Vercel domain. The server
sends no CORS headers unless `CORS_ORIGINS` lists an origin (`server/src/middleware/cors.js`), and
even then it never allows cookies, because the admin cookie is `SameSite=Strict` on purpose. If you
ever set `VITE_API_URL` to call Render directly, the shop works but admin login won't.

## Database: migrate and seed

Both scripts are safe to run again: migrations are tracked in `schema_migrations`, and the seed
only inserts products that are missing. Render runs them on every start (the same as the
Dockerfile), so the hosted DB is set up on the first deploy with no extra step:

```
npm run migrate && npm run seed && npm start
```

To run them by hand against Neon from this machine (PowerShell):

```powershell
$env:DATABASE_URL = "<Neon direct connection string>"; $env:APP_URL = "https://<your-project>.vercel.app"; $env:PAYSTACK_SECRET_KEY = "x"; $env:ADMIN_PASSWORD = "x"; npm run migrate; npm run seed
```

## Paystack (test mode)

- **Test Webhook URL:** `https://<your-service>.onrender.com/api/webhooks/paystack`. It points at
  Render directly, not at Vercel: the webhook needs the raw body, and Vercel's proxy gives up after
  30 s, while a sleeping Render instance can take up to a minute to wake.
- **Test Callback URL:** leave it empty. The server sends `callback_url` with every transaction
  (`APP_URL/order/<reference>`).
- A webhook that lands while Render is asleep may time out (Paystack waits 30 s). Paystack retries
  failed test-mode webhooks (hourly; its docs disagree on 10 vs 72 hours), and you can resend one
  from Developers → Webhooks. The server already treats repeats and late payments safely.

## Health checks and keep-alive

- `GET /api/health` answers `{"status":"ok"}` without touching the database, so pings never wake
  Neon. `GET /api/health/db` also runs `SELECT 1`, for a manual check.
- Use `/api/health` as Render's health check path.

**Should you ping Render every 10 minutes (UptimeRobot / cron-job.org)?**

- **Hours:** it fits, barely. One always-on service uses 24 × 31 = 744 of the 750 free hours a
  month. A second free service in the same workspace, or a 31-day month plus deploys, would run out,
  and Render then suspends all free services until the 1st.
- **Terms:** Render's docs don't explicitly allow or forbid it, but Render staff have called keeping
  a free service awake with fake traffic abuse, and say to use a paid instance for always-on.
  UptimeRobot's free plan is for non-commercial use (fine for a portfolio).
- **Recommendation:** don't run a 24/7 ping. Either accept the wake-up delay (the landing page is
  on Vercel and loads instantly; the price in S6 hides itself if the API is slow), or ping only in
  the hours you post a video or have an interview, or pay for Render Starter for always-on.
- A pinged Render alone doesn't wake Neon, because `/api/health` doesn't query the database.
- Built in: the landing page calls `/api/health` as soon as it opens (production builds only), and
  a failed price load retries at 15 s and 35 s. So a visitor who opens a sleeping site still sees
  the price by S6 (~25 s in). Checked on the production build with the first two price loads
  forced to fail: health ping at 0.5 s, retries at 15.5 s and 35.5 s, price shown after the third.

## Checklist: what to click, in order

### 0. Before you start
1. Push the repo to GitHub (all three hosts deploy from it). `refs/`, `captures/`, `recordings/` and
   `.env` are git-ignored and have never been committed.
2. Have ready: your Paystack test secret key (`sk_test_…`) and a new admin password.

### 1. Neon (database)
1. neon.com → Sign up (GitHub login is fine) → **Create project**.
2. Name `aaron`, Postgres version: the default, region: the closest to Render's region (e.g. both in
   Frankfurt/EU or both in US East). **Create**.
3. On the project dashboard → **Connect** → choose the **direct** connection (turn "Connection
   pooling" off) → copy the connection string. It ends in `?sslmode=require`.

### 2. Render (API)
1. render.com → Sign up with GitHub → **New +** → **Web Service** → connect the AARON repository.
2. Settings:
   - Name: e.g. `aaron-api` (this sets the `https://aaron-api….onrender.com` URL; note the exact URL
     Render shows).
   - Region: the same as Neon.
   - Branch: `main`. Root directory: leave empty (the repo root; it uses npm workspaces).
   - Runtime: Node.
   - Build command: `npm ci --omit=dev --workspace server`
   - Start command: `npm run migrate && npm run seed && npm start`
   - Instance type: **Free**.
3. **Environment** → add every variable in the Render table above. `APP_URL` needs the Vercel URL,
   which you don't have yet: put a placeholder now and fix it in step 4.
4. **Advanced** → Health check path: `/api/health`.
5. **Create Web Service**. Watch the log for `Applied 001_products.sql` … and
   `AARON is running on …`.
6. Open `https://<service>.onrender.com/api/health` → `{"status":"ok"}`; then
   `/api/health/db` → `{"status":"ok","database":"ok"}`; then `/api/products` → 12 watches.

### 3. Vercel (client)
1. In the repo, edit `client/vercel.json`: replace `REPLACE-WITH-YOUR-RENDER-SERVICE` with your
   Render service's host (from step 2.2), commit and push.
2. vercel.com → Sign up with GitHub → **Add New…** → **Project** → import the AARON repository.
3. Settings:
   - Framework preset: **Vite**.
   - Root directory: `client`.
   - Build command: `npm run build` (default). Output directory: `dist` (default).
   - Install command: leave the default. If the build fails because packages are missing (the
     lockfile lives in the repo root, not in `client/`), set it to `cd .. && npm ci` and redeploy.
   - Environment variables: none.
4. **Deploy**. Note the production URL (e.g. `https://aaron-xyz.vercel.app`).

### 4. Back to Render
1. Render → the service → **Environment** → set `APP_URL` to the Vercel URL from step 3.4 (no
   trailing slash) → **Save** (it redeploys).

### 5. Paystack (test mode)
1. dashboard.paystack.com → make sure the **Test mode** switch is on.
2. **Settings** → **API Keys & Webhooks** → **Test Webhook URL**:
   `https://<service>.onrender.com/api/webhooks/paystack` → **Save**. Leave the callback URL empty.

### 6. Check it works
1. Open the Vercel URL: the loader, then the landing page. `/?record` should look like the normal
   visitor page (capture mode is off in production).
2. Scroll to the end: the price shows (it hides only if the API is unreachable).
3. Buy a watch with a Paystack test card. You land back on `/order/<ref>`, and within a few seconds
   the order shows as paid (the webhook reached Render).
4. Rate limits see real IPs (`TRUST_PROXY`): in PowerShell, run twice from your laptop:
   ```powershell
   curl.exe -si -X POST https://<your-project>.vercel.app/api/checkout -H "Content-Type: application/json" -d "{}"
   ```
   The `X-RateLimit-Remaining` header should go 9 → 8. The same command from another network (a
   phone hotspot) should start again at 9. If both networks share one count, try `TRUST_PROXY=1` or
   `3` on Render. (Checked locally: with `TRUST_PROXY=2`, two client IPs behind one proxy count
   separately, 9 → 8 and 9; unset, express-rate-limit logs `ERR_ERL_UNEXPECTED_X_FORWARDED_FOR`
   and everyone shares one count.)
5. `/admin`: log in with your new password (this proves the same-origin cookie works).

## Sources (checked 27 Nov 2026)

- Render free tier: <https://render.com/docs/free>; staff on keep-awake pings:
  <https://community.render.com/t/do-web-services-on-a-free-tier-go-to-sleep-after-some-time-inactive/3303>
- Neon free plan: <https://neon.com/faqs/free-plan-limits-and-quotas>, <https://neon.com/pricing>
- Supabase pausing: <https://supabase.com/docs/guides/platform/free-project-pausing>
- Railway plans: <https://docs.railway.com/pricing/free-plan>, <https://docs.railway.com/pricing/plans>
- Vercel Hobby and proxy timeout: <https://vercel.com/docs/plans/hobby>, <https://vercel.com/docs/limits>
- Netlify credits: <https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/credit-based-pricing-plans/>
- Paystack webhooks: <https://paystack.com/docs/payments/webhooks/>
