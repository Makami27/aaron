# AARON watches-3d model centerpiece

A full-stack shop for a fictional watch brand. Twelve watches, each with a dial cut from a different stone,
and many of them the last one.

The hard part: **never sell a watch twice, and never process a payment twice.** Stock is held with row locks
and expiring holds, and orders become paid only through signed, idempotent Paystack webhooks. The naive
version, the tests that broke it and the fix are in [interview/04-hard-problem.md](interview/04-hard-problem.md).

React (Vite, react-three-fiber), Node, Express, PostgreSQL. [Design and diagrams](interview/02-design.md).

## Run it with Docker

```bash
cp .env.example .env
docker compose up --build
```

Open http://localhost:3000. Payments go to a fake Paystack on http://localhost:5050, so no keys are needed.
Admin: http://localhost:3000/admin, password `aaron-admin-local`.

## Run it without Docker

You need Node 24 or newer and a PostgreSQL with the databases `aaron` and `aaron_test`. Set their addresses in `.env`.

```bash
cp .env.example .env && npm install
npm run migrate && npm run seed && npm run build
npm run dev:paystack    # in a second terminal
npm start
```

For client work, run `npm run dev:client` as well and open http://localhost:5173.

## Tests

```bash
npm test
```

They use the real database at `TEST_DATABASE_URL`, and empty it.

## Use real Paystack test mode

1. In `.env`, set `PAYSTACK_SECRET_KEY` to your `sk_test_` key and `PAYSTACK_BASE_URL` (and
   `DOCKER_PAYSTACK_BASE_URL`) to `https://api.paystack.co`.
2. Give your machine a public address with a tunnel, and set `APP_URL` to it.
3. In the Paystack dashboard, set the test webhook address to `<APP_URL>/api/webhooks/paystack`. If the
   dashboard gives you a `whsec_` secret, put it in `PAYSTACK_WEBHOOK_SECRET`.

## Other commands

| Command | What it does |
|---------|--------------|
| `npm run load-test -w server` | 200 buyers for 10 units, then every webhook five times |
| `npm run assets` in `tools/` | Renders every image and builds the hero GLB (needs Chrome) |
| `npm run measure` in `tools/` | Measures the landing page on throttled connections |

## Learn it

Start with [interview/00-overview.md](interview/00-overview.md) and
[interview/09-study-guide.md](interview/09-study-guide.md).
