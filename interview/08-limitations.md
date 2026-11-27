# 08. Limitations

## Not verified yet

- **Docker.** Docker was not installed on the machine this was built on. `Dockerfile` and
  `docker-compose.yml` were written carefully but never run. Everything else was run directly with Node 26
  and PostgreSQL 18. Run `docker compose up --build` before showing this to anyone.
- **Real Paystack.** Only the fake Paystack was used. The request and response shapes come from Paystack's
  public OpenAPI file. Paystack's documentation pages could not be opened by the tool, so the two signature
  schemes come from search results and third-party guides. Try one payment with a real `sk_test_` key and
  a tunnel for the webhook.
- **The newer `Paystack-Signature` header** is tested only with signatures we made ourselves.
- **GitHub Actions** has not run, because the project has not been pushed.

## Known gaps

- **No reconciliation.** If a webhook never arrives, a paid order stays unpaid in our database.
- **Refunds are manual.** `refund_due` tells the admin. The refund happens in the Paystack dashboard.
- **A crash between saving the order and reaching Paystack** leaves a hold with no payment page. The same bag
  gets "already being prepared" until the hold ends.
- **A buyer who edits the bag, then pays on the old Paystack page as well, pays twice** for two orders. Both are
  honest orders if stock allows.
- **Hold hoarding** is slowed (2 per watch, a limit per IP), not prevented. Behind proxies, `TRUST_PROXY` must
  match the number of hops (2 for Vercel → Render, not yet verified on the real hosts), or every buyer shares one
  IP address and one limit.
- **Not deployed yet.** `DEPLOY.md` has the plan; the free API host sleeps after 15 idle minutes and takes up to a
  minute to wake, and Vercel gives up on a proxied call after 30 s.
- **One admin password.** No accounts, no record of who did what.
- **No email.** A buyer who loses the order link can't find the order.
- **The client says "15 minutes"** in its text. If `HOLD_MINUTES` changes, change the text too.
- **The landing boot screen exists three times** (`client/index.html`, `LandingBoot` in `client/src/App.jsx`,
  `client/src/landing/Loader.jsx`) and must be kept in step.
- **Frame rate was measured only in headless Chrome on the build laptop** (Intel HD 520): live visitors hit
  59-60 fps for S1 after the quality profiles (26 Nov 2026). Not yet checked in Chrome DevTools on a visible window,
  on a phone, or with S2-S6 built.
- **The safe-zone check only sees what is registered.** Text must be in `__aaron`'s `dom` map (or be a 3D word),
  and a focal part must be a named, registered part; something new that isn't registered isn't checked.
- **The S2 Finishing dial fades to steel late in the hold.** From about p 0.29 the near-side-on pose hides the
  dial behind the bezel, and no environment rotation brings the blue back (measured at every 30°). Fixing it
  would mean a less side-on pose, which is a storyboard decision.
- **Zone checks run only on the captured progress values** (every 0.1 plus the extras), not on every frame of a
  recording.
- **No ffmpeg on the build machine**, so `scripts/record.mjs` stops at the PNG frames and prints the command.
- **`tools/measure-hero.mjs` measures the old poster hero** (its performance marks no longer exist).
- **No image upload.** The admin types a path or an address.
- **Product pictures are renders**, not photographs, and all products share one model.
- **No browser tests in the repository.** The full flow was driven once in real Chrome by a throwaway script.
- **Search engines** see only the hero text, because the rest is rendered in the browser.

## Roadmap (not built)

### AI photo-to-3D for every product
Turn the admin's photos into a 3D model for each watch.

1. Background removal on the uploaded photos.
2. Photo to mesh through the Meshy API, as a background job with retries.
3. Mesh optimization: the same meshopt and WebP steps as `tools/assets/build.mjs`.
4. Automatic quality check: triangle count, file size, missing textures, renders compared with the photos.
5. Human review in the admin before anything goes live.

### Courier API integration
Create a shipment when an order becomes `packed`, save the tracking number, and move the order to `shipped` and
`delivered` from the courier's webhooks. Those webhooks need the same idempotency as payments, so
`payment_events` would become a general `webhook_events`.
