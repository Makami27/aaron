# 03. Decisions

## A pending order is the stock hold
Problem: units must be set aside while a buyer pays, and come back if they don't.
Options: A) a `reserved` counter on the product; B) a separate `holds` table; C) count pending, unexpired orders.
Chose: C
Why: there is one source of truth. An expired hold stops counting by itself, so no background job is needed.
Trade-off: availability is a small subquery instead of a column read. There is a partial index for it.
Say it in an interview: "I don't store 'reserved' anywhere. A pending order with time left is the hold, so nothing can drift out of sync and nothing has to clean up."
Where in code: `server/src/db/queries/products.js` (`AVAILABLE`)

## Row locks, not optimistic retries
Problem: two buyers must not pass the same stock check.
Options: A) `SELECT … FOR UPDATE`; B) a version column and retry; C) SERIALIZABLE isolation and retry.
Chose: A
Why: buyers fight over the same few rows, which is exactly when retries waste work. Locks also need no retry code.
Trade-off: buyers of the same watch queue behind each other for a few milliseconds.
Say it in an interview: "Contention on the last item is the normal case here, so I made buyers wait instead of making them retry. I lock rows in id order so they can't deadlock."
Where in code: `server/src/db/queries/products.js` (`lockProducts`), `server/src/services/checkout.js` (`holdStock`)

## A unique rule makes webhooks idempotent
Problem: Paystack can deliver one event many times, even at once.
Options: A) check the order status in code; B) Redis lock; C) UNIQUE rule on (event type, transaction id).
Chose: C, with a status check under lock as a second layer
Why: A fails when copies arrive together (tested). B is another service to run and to fail.
Trade-off: the table grows forever. Fine at this size.
Say it in an interview: "The database refuses the second copy. The event row and the stock change are in one transaction, so either both happen or neither does."
Where in code: `server/src/db/queries/paymentEvents.js` (`insertPaymentEvent`), `server/src/services/payments.js` (`handlePaystackEvent`)

## Only a verified webhook can mark an order paid
Problem: the redirect back to the shop can be faked by typing an address.
Options: A) trust the redirect; B) call Paystack's verify endpoint on redirect; C) webhook only.
Chose: C
Why: the buyer may close the tab, and a redirect proves nothing. One path to "paid" is easier to reason about than two.
Trade-off: if a webhook never arrives, the order stays unpaid. A reconciliation job is listed in 08-limitations.
Say it in an interview: "Coming back from Paystack changes nothing. The order page only reads the status. There is no route that can set an order to paid except the signed webhook, not even for the admin."
Where in code: `server/src/routes/paystackWebhook.js`, `server/src/services/adminOrders.js` (`STEP_BEFORE`)

## Accept both Paystack signature headers
Problem: Paystack's docs describe a new `Paystack-Signature` header and mark `X-Paystack-Signature` as deprecated, but many accounts still get the old one.
Options: A) old only; B) new only; C) new when a webhook secret is set, otherwise old.
Chose: C
Why: A would stop working one day. B may not work today. Both need a secret, so neither is a weaker door.
Trade-off: about 15 more lines, and the new header could only be tested against our own signatures.
Say it in an interview: "I hash the raw bytes, compare in constant time, and for the newer header also reject timestamps older than five minutes."
Where in code: `server/src/services/paystack.js` (`isGenuineWebhook`)

## clock_timestamp(), not now()
Problem: a transaction that waits for a lock must not use the time it started.
Options: A) `now()`; B) `clock_timestamp()`; C) the Node clock.
Chose: B
Why: A is the transaction's start time. C lets two servers with different clocks disagree.
Trade-off: none that matters here.
Say it in an interview: "In Postgres now() is frozen at the start of the transaction. I have a test that oversells if you use it."
Where in code: `server/src/db/queries/orders.js` (`CURRENT_STATUS`), `server/src/db/queries/products.js` (`AVAILABLE`)

## Late or wrong money becomes refund_due
Problem: money can arrive after the hold ended, or in the wrong amount.
Options: A) reject the webhook; B) always fulfil; C) fulfil if stock is free, otherwise mark for refund.
Chose: C
Why: A pretends the money didn't move. B oversells.
Trade-off: a person has to do the refund.
Say it in an interview: "You can't refuse money that has already moved, so the system records the truth and flags it."
Where in code: `server/src/services/payments.js` (`settleOrder`, `hasStockFor`)

## Call Paystack outside the transaction
Problem: starting a payment is a network call that can take seconds.
Options: A) inside the transaction; B) after commit, and undo if it fails.
Chose: B
Why: A keeps the product row locked while Paystack thinks.
Trade-off: if the server dies between the commit and Paystack's answer, the hold lives until it expires.
Say it in an interview: "Never hold a database lock across a network call. If Paystack fails, I expire the order, which gives the stock back."
Where in code: `server/src/services/checkout.js` (`startPayment`)

## A checkout key per bag
Problem: a double click must not create two orders, and a shopper who edits the bag must not be blocked by their own hold.
Options: A) disable the button; B) a key per bag plus a hash of the request.
Chose: B (and the button is disabled too)
Why: same key and same content returns the same order. Same key and new content replaces the old hold.
Trade-off: an advisory lock and a partial unique index to explain.
Say it in an interview: "The client names its bag with a UUID. The server uses it as an idempotency key, and the database allows one pending order per key."
Where in code: `server/src/services/checkout.js` (`findOrCreateOrder`), `server/src/db/migrations/003_stock_holds.sql`

## Stock changes by a difference
Problem: an admin who types a total from an old page erases sales made since.
Options: A) set the total; B) add or remove units.
Chose: B, and never below what buyers are holding
Why: "+1" is right whatever happened in between.
Trade-off: after a stock-take you work out the difference yourself.
Say it in an interview: "Setting a number is a lost update waiting to happen. Adding a number isn't."
Where in code: `server/src/services/adminProducts.js` (`changeStock`)

## Guest checkout with a private link
Problem: buyers need to see their order without accounts.
Options: A) accounts; B) order number plus email; C) a long random reference in the link.
Chose: C
Why: accounts are outside the MVP. The reference has 122 random bits, and the page shows no contact details.
Trade-off: lose the link, lose the page.
Say it in an interview: "The link is the key, so I kept the phone, email and address off that page."
Where in code: `server/src/services/orders.js` (`getOrderForBuyer`)

## One admin password, sessions in the database
Problem: the admin needs a simple lock.
Options: A) JWT; B) session table; C) full user accounts.
Chose: B
Why: signing out really ends the session, which a plain JWT can't do. Only token hashes are stored.
Trade-off: everyone shares one password, so there is no record of who did what.
Say it in an interview: "HttpOnly, SameSite=Strict cookie, random token, hashed at rest, login rate limited."
Where in code: `server/src/services/adminAuth.js`, `server/src/routes/admin.js`

## Plain SQL with pg, no ORM
Problem: talk to PostgreSQL.
Options: A) Prisma or Sequelize; B) Knex; C) `pg` with SQL in `db/queries`.
Chose: C
Why: the locks and the availability query are the point of this project. They should be readable as SQL.
Trade-off: column lists are written by hand.
Say it in an interview: "The interesting part is the SQL, so I didn't hide it."
Where in code: `server/src/db/queries/`

## One Express app serves everything
Problem: serve the API and the client.
Options: A) nginx and a separate API; B) Express serves the built client.
Chose: B
Why: one origin means no CORS, and the admin cookie can be SameSite=Strict. One container.
Trade-off: Node serves static files, which a CDN would do better.
Say it in an interview: "Simplest thing that works. A CDN goes in front without code changes, because asset names are hashed."
Where in code: `server/src/middleware/clientFiles.js`

## The hero: still copy in the HTML, poster, lazy 3D
Problem: the naive 3D hero left a blank screen for many seconds on 3G.
Options: A) ship less 3D; B) poster and lazy 3D; C) B plus a still copy of the hero in the HTML.
Chose: C
Why: each step was measured. See 06-scaling-and-failures.
Trade-off: the hero markup exists twice, in `client/index.html` and `client/src/hero/Hero.jsx`.
Say it in an interview: "The poster is rendered by the same camera and lights as the 3D, so when the 3D arrives the watch just starts to move."
Where in code: `client/index.html`, `client/src/hero/Hero3d.jsx`, `client/src/hero/studio.js`

## Two ways to spot a slow connection
Problem: `navigator.connection` exists only in Chromium browsers.
Options: A) use it alone; B) time the poster download as well.
Chose: B
Why: the poster is a free speed test that works everywhere. In testing it caught a slow line that claimed to be 4G.
Trade-off: a cached poster says nothing, so a returning visitor on a slow line may get the 3D.
Say it in an interview: "I ask the browser, then I check the evidence."
Where in code: `client/src/hero/shouldLoad3d.js`

## Images and the GLB are generated by code
Problem: a fictional brand needs pictures of twelve watches that don't exist.
Options: A) stock photos of other brands; B) AI images; C) model it in three.js and render.
Chose: C
Why: no licences, the twelve look like one family, and the poster matches the 3D exactly. The stones are painted with layered noise.
Trade-off: they are renders, not photographs.
Say it in an interview: "One script builds the model, compresses it from 2 MB to about 220 KB with meshopt and WebP, and renders every picture in headless Chrome."
Where in code: `tools/assets/` (`build.mjs`, `watch.js`, `stones.js`)

## A fake Paystack for local work and tests
Problem: Paystack can't reach localhost, and tests must not use the internet.
Options: A) a tunnel; B) mock the module; C) a small server that behaves like Paystack.
Chose: C
Why: the real HTTP client code and the real signature check run in every test.
Trade-off: it only copies what we use, so a first run with a real test key is still needed.
Say it in an interview: "It also has a button that sends the webhook three times at once."
Where in code: `server/dev/fake-paystack.js`

## Exact version pins for the 3D landing page
Problem: the landing page rebuild leans on six fast-moving libraries (three, fiber, drei, postprocessing, gsap, lenis), and three.js breaks APIs every month.
Options: A) caret ranges; B) exact pins in package.json.
Chose: B
Why: `postprocessing` 6.39.6 only accepts three below 0.188, and three r186 already removed `PCFSoftShadowMap`. A silent minor bump could break the build or the shadows between two recordings.
Trade-off: upgrades are manual. Each one is a deliberate commit, checked with the capture script.
Say it in an interview: "The visuals are tuned frame by frame against captures, so I pin exact versions. An upgrade is a change I make on purpose and re-capture, not something npm does to me."
Where in code: `client/package.json`

## Dev-only hooks so the page can be checked by a script
Problem: a scroll-driven 3D page can't be reviewed from code alone, and "looks done" isn't evidence.
Options: A) record videos by hand; B) a test-only build; C) a dev-only `window.__aaron` (setProgress, dump, autoplay) plus a Playwright script that captures every 0.1 of scroll.
Chose: C
Why: any scroll position can be reproduced exactly, and each PNG comes with numbers (camera, part offsets, draw calls) to compare against the storyboard. `import.meta.env.DEV` keeps it out of the production bundle (checked by grepping `dist/`).
Trade-off: captures need the dev server, and headless frame timings don't count as real fps evidence.
Say it in an interview: "I gave the page eyes: one call puts it at any scroll position and dumps the camera and scene state, so a regression shows up as a number, not a feeling."
Where in code: `client/src/dev/aaron.js`, `client/src/dev/AaronProbe.jsx`, `scripts/capture.mjs`

## The studio background is composited, not lit
Problem: the landing page tone-maps the whole frame with ACES, which turns a white studio grey and shifts the brand blue. A white background in the scene would also bloom.
Options: A) a background mesh in the scene; B) a transparent canvas over a CSS gradient; C) a first post-processing effect that fills wherever the scene left the frame transparent.
Chose: C, fed with colours put through an exact inverse of three's ACES curve
Why: bloom reads the raw scene, so the background never glows; grain and vignette still cover it; edges stay antialiased because the scene is premultiplied by its own alpha. B would lose bloom halos over the background, which the dark section needs.
Trade-off: flat colours (background, 3D type, ring) are converted per frame (a 3x3 matrix and a square root per channel), and they depend on the exposure value staying in step.
Say it in an interview: "ACES is two matrices around a per-channel curve, so I invert it exactly and feed the scene the colour that comes out as #f4f6f9 on screen. Running every brand colour forward through ACES again gives back the same hex, at every exposure the storyboard uses."
Where in code: `client/src/landing/scene/BackgroundEffect.js`, `client/src/landing/scene/displayColor.js`

## Display words are 3D text, placed from screen numbers
Problem: the storyboard puts LAPIS behind the strap and LAZULI in front of it, at exact screen heights.
Options: A) DOM text above and below the canvas; B) 3D text, sized and placed by hand; C) 3D text solved from the storyboard's screen position and cap height at the S1 camera.
Chose: C
Why: only 3D text can sit truly behind one part and in front of another. Solving the position from the camera means "cap centre at 19% of the height" is exactly what renders (measured: 14.6-23.3% for a spec of 14.8-23.2%).
Trade-off: a static font instance (troika can't pick a variable weight), with overlaps removed, or it draws glitches at contour joins.
Say it in an interview: "The storyboard speaks in screen percentages. I unproject that point onto the word's depth plane, so a designer's number and the rendered pixel agree."
Where in code: `client/src/landing/scene/HeroWords.jsx`

## Two quality profiles: full for recordings, live for visitors
Problem: the landing page ran at 21-38 fps on the build laptop, but TikTok recordings need the best possible frames.
Options: A) one compromise setting; B) a fixed low setting for everyone; C) two profiles: full quality wherever frames are rendered one at a time, adaptive quality for live visitors.
Chose: C
Why: `record.mjs` renders frame by frame, so recordings can afford 1080x1920, MSAA, full bloom, full-size transmission and 2048 shadows. Visitors get drei's PerformanceMonitor driving the pixel ratio, no MSAA, half-size bloom and transmission, and 1024 shadows. Measurement showed the page is fill-rate bound (half resolution alone: 22 → 45 fps), so resolution is the lever.
Trade-off: visitors see slightly softer edges than the video; captures must ask for `?quality=full` to stay deterministic.
Say it in an interview: "I measured before tuning: resolution was the cost, not draw calls. So live visitors get an adaptive pixel ratio (60 fps on a 2015 Intel GPU) while the recorder, which has no deadline, always renders the full version."
Where in code: `client/src/landing/storyboard.js` (`QUALITY`), `client/src/landing/scene/LandingCanvas.jsx`

## S2 as data: stops chained into turns and holds
Problem: S2 has three stops, each a turn (camera, orientation, light) and then a hold with a slow drift, with copy that must never show during a turn. Hand-writing ~40 tweens invites a value that doesn't match where the last tween left off, which shows as a jump when scrubbing.
Options: A) write every tween by hand; B) describe each stop as data (`turn`, `hold`, `from`, `to`, `copy`) and generate the tweens, each starting from the pose the previous one ended on.
Chose: B
Why: every tween's start value is the previous tween's end value by construction, so scrubbing in either direction can't jump. The numbers in `storyboard.js` read like the STORYBOARD table.
Trade-off: a hold whose camera doesn't move still gets a (constant) camera tween. It costs nothing and pins the value when scrubbing backwards.
Say it in an interview: "Each stop is a row of the storyboard table. A loop turns the rows into turn and hold tweens and carries the pose forward, so there is no place for a seam."
Where in code: `client/src/landing/storyboard.js` (`S2`), `client/src/landing/timeline.js` (`addS2`, `addMove`)

## Overlay copy: rig values on the GSAP ticker, applied as a CSS variable
Problem: the S2 copy fades and rises 8 px with scroll; visitors and `?record` show different text in different places.
Options: A) React state per block; B) GSAP tweening the DOM nodes directly; C) GSAP tweens plain numbers in the rig, and one ticker callback copies them to `opacity` and a `--rise` custom property.
Chose: C
Why: scrolling never re-renders React (CLAUDE.md), the timeline stays free of DOM references, and CSS decides the layout per mode (`top: 66%` for visitors, centred on 74% in `?record`, a left column on desktop) while JS only says "how far along".
Trade-off: the rise is in 360-wide CSS px, so CSS multiplies it by `--landing-scale` for desktop.
Say it in an interview: "The timeline animates numbers, not elements. One ticker callback is the only code that touches the DOM, so the same timeline drives both modes and both layouts."
Where in code: `client/src/landing/CopyBlocks.jsx`, `client/src/landing/landing.css`

## A storyboard number changed because the capture said so (v2.2)
Problem: at the S2 Bezel stop, the storyboard's camera (d 185) let the lower strap hang to y 78% of the screen, right behind the copy, and the lugs reached 67.4% (the limit is 66%). The visitor copy block also measured 66-85.8% against a 66-84% band.
Options: A) tweak the camera quietly until it looks right; B) put a scrim behind the copy; C) measure, test one candidate, revert it, and propose it with before/after numbers.
Chose: C. Camera (0, 34, 212) → target (0, -19, 0), same 14° elevation; crosshair moved to the bezel centre (y 29.5%); the visitor number moved onto the title row. Approved and recorded as STORYBOARD v2.2.
Why: the storyboard is the source of truth, so a silent code-only fix would leave the two disagreeing. Measured after: bezel y 8.0-50.8%, head ≤ 56.6%, strap ≤ 66.4%.
Trade-off: the Bezel stop is less of a macro shot (d 218 instead of 185).
Say it in an interview: "The capture showed the copy sitting on the strap. I didn't nudge numbers until it looked fine: I measured, tried one candidate, put the before/after numbers in front of the designer, and changed the spec first, then the code."
Where in code: `STORYBOARD.md` §0.4, `client/src/landing/storyboard.js` (`S2`)

## Safe zones as rules the capture script enforces (v2.3)
Problem: "nothing important in the right 15%" was checked by eye, and the S2 crown sat at x 96% through two review rounds.
Options: A) keep eyeballing contact sheets; B) one box per frame for the whole watch; C) rules by category, checked per frame: text from DOM and 3D-text boxes, the dial always, a stop's focal part (the crown at Bezel) while it holds; strap and case edges may cross.
Chose: C, with the rules in `storyboard.js` so the page and the checker read the same numbers, and `capture.mjs` exiting 1 on a violation.
Why: B fails on every frame where the strap legitimately crosses the edge, so people learn to ignore it. Category rules say what actually matters. Boxes come from every vertex projected, because a bounding box overstates a tilted part by several %.
Trade-off: a part or text that isn't registered with `__aaron` isn't checked; only captured progress values are checked.
Say it in an interview: "I turned a design rule into a failing check. A negative test with the old Bezel framing fails with 'crown x 96.04% > 85%'."
Where in code: `client/src/landing/storyboard.js` (`SAFE_ZONES`, `ZONE_RULES`, `focalRanges`), `scripts/capture.mjs` (`zoneViolations`), `client/src/dev/aaron.js` (`screenBox`)

## Giant 3D type placed from screen numbers, and what the capture changed (S3, v2.4)
Problem: S3's vertical AARON is 3D text inside the strap ring (so the band can hide letters), but the storyboard gives it in screen terms: centred on x 50%, 63% of the height. The first capture also showed two clashes: the copy at y 30% sat on the watch head, the strap and the word, and the word slid through TikTok's caption and top zones at full opacity.
Options for placement: A) put the text in screen space (an overlay); B) guess a world size and nudge; C) unproject the screen numbers at the hold camera onto the word's plane (z 0), size it from the ink length in cap heights, and centre the ink (troika's `visibleBounds`), not the layout box.
Chose: C. The tween animates the screen share; each frame turns it into a world position. The ink length came out 4.779 cap heights, not the 4.851 I was given, so the constant is measured, not assumed.
For the clashes: measured, tested one candidate, reverted it and proposed it: copy to y 13.5% in `?record`, word 56% long centred on y 49%, travelling at 0.35 opacity and inking up only while it holds. After approval, the desktop capture showed the new copy hitting the visitors' header, which the TikTok check can't see (no header in `?record`), so visitors got their own placement (y 86% portrait, y 30% desktop), proposed and approved the same way.
Why: the storyboard stays the source of truth, and the zone checker now passes on the travel frames too, not only on the holds.
Trade-off: the word is smaller (cap height 20.8% of the width instead of 23.4%), and the copy sits in a different place per mode.
Say it in an interview: "I placed 3D text from 2D design numbers by unprojecting through the camera the designer framed. The capture script then caught that a moving word still counts as text in TikTok's UI zones, so it travels faded and only inks up when it lands."
Where in code: `client/src/landing/scene/VerticalWord.jsx`, `client/src/landing/storyboard.js` (`S3`), `client/src/landing/timeline.js` (`addS3`), `STORYBOARD.md` §0.6

## A model that explodes: named parts, a review gate and measured readability (S4, v2.5)
Problem: S4 explodes the watch into ten parts, but the old GLB had no movement, no caseback and unnamed nodes, which the scene split by child index. The storyboard's exploded numbers were also untested: would each part read on a phone?
Options: A) add the movement and export straight away; B) split the old GLB further by index; C) build the parts in `tools/assets/watch.js` as named groups, review renders before exporting anything, and measure "reads" instead of eyeballing it.
Chose: C. `buildLandingWatch()` puts every part in a group at its assembled z (an explode is then just `position.z`), with rotor, balance and each gear on its own node for S5. The shop's `buildWatch()` output is untouched, and the landing gets its own file (`aaron-lapis-landing.glb`), so posters and product images can't change. A dev-only `?model=source` builds the model in the page for review. `scripts/review-model.mjs` does an ID render (each part a flat colour) to count the pixels where every part is front-most, then compares their mean colour with the background around them (ΔE).
What it found: the shop's crystal dome had always faced into the watch, so it never drew; the storyboard's S4 light mirrored a softbox in every up-facing steel face (mainplate ΔE 2.9); two label pairs were 12 mm apart, not 24; the caseback made the watch 11 mm, not 9.6. Each went to the user with numbers; the answers are STORYBOARD v2.5.
Why: a model is expensive to redo once the timeline depends on it, so the gate sits before the export. And "every part reads" only means something when it's a number the capture can check again.
Trade-off: glass doesn't change the colour of what's behind it, so ΔE against the background barely sees it. The crystal is measured by what it does to the frame (with versus without it): 9.0 at the hold against a target of 10, which is left open in STORYBOARD §14.
Say it in an interview: "I put a review gate before the 3D export and turned 'can you read each part on a phone' into a measurement: an ID render for what's visible and a colour difference for whether it stands out. It caught a crystal that had never rendered, and a light that turned every steel part white."
Where in code: `tools/assets/watch.js` (`buildLandingWatch`), `tools/assets/build-landing.mjs`, `scripts/review-model.mjs`, `client/src/landing/scene/Watch.jsx` (`namedWatch`), `STORYBOARD.md` §0.7

## Exploded view as data; labels placed by the camera every frame (S4)
Problem: nine parts fly out on a stagger with a twist, the strap drops in world space while the head turns, and five labels must follow their parts while the camera moves.
Chose: the stagger, offsets and label rules live in `storyboard.js` (`S4`); each flight is one tween of a 0-1 value whose update writes the offset and the twist (18° × sin(π·u)), so scrubbing back and forth is exact. A label appears when its part is 90% out, computed by inverting power3.inOut instead of guessing a time. The labels are plain DOM; the scene projects each part's centre and rim every frame and writes the label's transform and the SVG leader directly (no React state). The strap's materials are cloned (the buckle shared one with the case) and swapped for transparent twins only while fading; those twins are precompiled with the rest of the scene, so the fade never compiles a shader mid-scroll.
Trade-off: labels track the 3D scene in the render loop, so they're one more thing that runs every frame; it's five projections of a few dozen points.
Where in code: `client/src/landing/timeline.js` (`addS4`), `client/src/landing/scene/Watch.jsx` (`placeLabels`), `client/src/landing/ExplodeLabels.jsx`

## Clock-driven motion that eases in, stays reproducible and survives scrolling back (S5)
Problem: in S5 the rotor (2.2 rad/s), the wheels and the balance start moving as the section starts, from the scene clock (so a frozen clock gives the same capture every time). The obvious formula, angle = speed × weight(scroll) × clock, whips the rotor round several turns while the weight eases in, because the clock is already at 20-30 s by S5.
Chose: the balance is a bounded swing, so its amplitude can simply ease in (150° × weight × sin(2π·1.5·t)). Rotor and wheel angles are integrated instead: each frame adds speed × weight × Δclock. Captures freeze the clock (Δ = 0), and the recorder steps the frozen clock frame by frame, so both stay reproducible. Scrolling back towards S4, the angles are wrapped to ±π (a full turn is invisible) and scaled down with the weight, so the S4 hold looks the same however you reached it.
Trade-off: a still capture never shows the clock's share of the rotor's turn, only the scroll's (2π × t). The recording shows both.
Where in code: `client/src/landing/scene/Watch.jsx` (`WatchRig`, the S5 motion block), `client/src/landing/storyboard.js` (`S5`)

## Exits in world space, and a 9,000-point vortex in one draw call (S5)
Problem: the storyboard sends the dial side "out the top" and the case "out the bottom" with offsets along the watch's own axis, but the head flips 130° at the same time, so those offsets would turn round and sweep the dial back through the middle of the frame. And 9,000 particles must circle and rise every frame on a laptop GPU.
Chose: the exits run in world space (straight up and down on screen), converted into the watch's frame each frame like the strap's drop; the parts keep their exploded offsets while the head turns. The particles are one `Points` object: radius, height, size and colour are fixed attributes from a seeded generator, and the vertex shader turns and lifts them from two uniforms, so the CPU does nothing per point. Outside S5 its draw range is 0, but the object stays in the scene so the loader still precompiles its shader. The rim lights always exist at intensity 0, because adding a light later changes every shader's light count and recompiles them mid-scroll.
Where in code: `client/src/landing/scene/Watch.jsx`, `client/src/landing/scene/Particles.jsx`, `client/src/landing/scene/Studio.jsx`

## Finding the cause of a white-out by switching one thing off at a time (S5, v2.6)
Problem: in the dark S5 frame the steel plates read as flat white (L 232) and outshone the gold rotor, the section's subject. Three suspects: the new rim lights, the strong bloom, the environment.
Chose: measure, don't guess. At p 0.8 the script set each suspect to zero in turn and sampled the same pixels: rim lights off changed nothing (232 → 231), bloom off took 24 off, environment off turned everything black. So the flat plates were mirroring one large softbox. Rotating the environment couldn't help, because the rotor is parallel to the plates and mirrors the same panel, and gold reflects less light than steel. A per-material reflection strength isn't available either: with a scene environment, three replaces each material's `envMapIntensity` with the scene's. The smallest fix was the steel's own colour (for a metal, its reflectance), eased to 0.55 with the S5 light: mainplate 177, bridges 188, rotor 204, now the brightest part. It's a uniform change, so no shader recompiles.
Say it in an interview: "I turned 'it looks blown out' into three A/B renders and a pixel sample, which showed it was the environment, not the bloom everyone blames, and then fixed it with one material value."
Where in code: `client/src/landing/scene/Watch.jsx` (`steel`), `client/src/landing/storyboard.js` (`S5.to.steel`), `STORYBOARD.md` §0.8

## A video that loops on its own last frame (S6, v2.7)
Problem: the TikTok cut must loop: its last frame (scroll p 1) has to be its first (p 0). Making the scroll timeline end on S1's pose was the easy half. The hard half was the clock. A recording freezes the scene clock at i / fps, so by the last frame it has moved on 29.98 s, and two things read the clock at p 0: the word intro (LAPIS/LAZULI were invisible on frame 0 and fully in on the last) and the watch's idle sway (yaw 0° on the first frame, 12.2° on the last). The sway's 9 s and 13 s periods never line up with 30 s, so no amount of scroll tuning fixes it.
Chose: start the recording's clock where the sway is the same at both ends. sin(a) = sin(a + d) holds when a = (π - d)/2 + πk; solving that for both periods at once gives 14.258333 s for 30 s at 60 fps (after the intro, yaw -7.07° and pitch +1.14° on both frames). `record.mjs` finds it numerically, so other lengths work too. Then I proved the loop with numbers and pixels, not by eye: 155 rendered values equal at p 0 and p 1, and a pixel diff (max 3/255) identical to the diff between two renders of p 0, which is the film grain. Along the way, everything the clock or S4/S5 had left behind had to be brought home explicitly: the key light's direction, the rotor and gears (their speed eases to 0, which unwinds their angles), the progress ring's arc.
Also: the price block and LAZULI share the same band of the screen, so "crossfade without overlap" became a timing rule measured frame by frame: LAPIS (far from the price) fades in while the price fades out; LAZULI waits until the price has gone, and each word stays under 0.4 opacity until the settling camera has moved it out of TikTok's zones.
Say it in an interview: "A seamless loop is a state-equality problem. I listed every input to a frame (scroll, clock, lights left over from earlier sections), made each one equal at both ends, and checked it by diffing state and pixels against a noise baseline."
Where in code: `scripts/record.mjs` (`loopStartTime`), `client/src/landing/timeline.js` (`addS6`), `client/src/landing/storyboard.js` (`S6`), `STORYBOARD.md` §0.9

## Live price that can't go stale or flicker into a recording (S6)
Problem: the finale shows the real price from the API, but the API can be down, and a capture must never catch it half-loaded.
Chose: one fetch on mount, no cache; if it fails or the watch is missing, the price element isn't rendered at all (never a stale number). The page only reports "ready" to the capture scripts once the fetch has settled either way, so every frame of a recording has the same price state.
Where in code: `client/src/landing/Finale.jsx` (`useLivePrice`), `client/src/landing/Landing.jsx` (`isReady`)

## Static client on a CDN, API behind a same-origin proxy
Problem: the free API host sleeps after 15 idle minutes, the landing page must load instantly from a TikTok link, and the admin cookie is SameSite=Strict.
Options: A) one service serving both (the Dockerfile way); B) client on a CDN calling the API's own domain with CORS; C) client on a CDN with an /api rewrite to the API host.
Chose: C (Vercel → Render → Neon)
Why: A would make every first visit wait up to a minute for the sleeping server. B breaks admin login, because a strict cookie is never sent cross-site. C keeps one origin in the browser, so there's no CORS and the cookie still works, and the heavy 3D page is served from the CDN even while the API sleeps.
Trade-off: Vercel gives up on a proxied call after 30 s, so the first API call after a long idle can fail (the price hides itself). Rate limits need `TRUST_PROXY`, or every visitor shares the proxy's IP.
Say it in an interview: "I split the static page from the API so a cold API never delays the first paint, and proxied /api so the browser sees one origin: no CORS, and my strict admin cookie keeps working."
Where in code: `client/vercel.json`, `server/src/app.js` (`trust proxy`), `server/src/middleware/cors.js`, `DEPLOY.md`

## A health check that never touches the database
Problem: uptime pings and the host's health check would keep a scale-to-zero database awake and burn its free compute hours (Neon: 100 a month; always-on at 0.25 CU is about 186).
Options: A) keep `SELECT 1` in `/api/health`; B) no DB in `/api/health`, with a separate `/api/health/db`.
Chose: B
Why: "is the process up" and "is the database up" are different questions; only the first should be asked every few minutes.
Trade-off: a green `/api/health` doesn't prove the database works; that's what `/api/health/db` is for.
Say it in an interview: "My liveness check costs nothing. The database check exists, but nothing polls it."
Where in code: `server/src/routes/health.js`, `server/tests/health.test.js`

## Clear glass instead of a transmissive sapphire
Problem: on the live site the dial looked blurred through the crystal while the case and strap were sharp.
Options: A) render the transmission pass at full resolution; B) a thin, low-opacity glass layer; C) make the crystal's faces draw nothing and keep only its rim as faint glass.
Chose: C, in every mode, plus a pixel-ratio floor of 1.5 on desktop
Why: measured, not guessed (dial sharpness as Laplacian variance at 1366x657). Live as shipped: 18; full quality with the real sapphire: 179; the crystal truly hidden: 1346 live, 1741 full. three.js samples what is behind a transmissive material from a filtered render target, so the sapphire softened the dial even at full resolution. A low-opacity layer was a visible veil (opacity 0.1: 385; 0.03: 923). Transparent faces measured the same as no crystal (1346 / 1743), and the extra render pass is gone.
Trade-off: the crystal no longer refracts or reflects across the dial; only its rim shows (enough for the S4 label). A reflections-only glass is in POLISH.md. Lesson: my first "crystal hidden" test toggled a node the rig re-shows every frame, and an image library's stats() read the whole screenshot, not the crop; both gave wrong conclusions until I looked at the crops.
Say it in an interview: "Two of my first measurements were wrong, and the crops caught it. The fix only went in once 'with crystal' and 'without crystal' gave the same number in both render modes."
Where in code: `client/src/landing/scene/Watch.jsx` (`withClearGlass`), `client/src/landing/storyboard.js` (`QUALITY`)

## A capture check that fails on overlapping text
Problem: text sized in pixels but placed in % of the height collided on short desktop windows (S5 counter and spec line, S6 price and button), and screenshots alone didn't stop it shipping.
Options: A) eyeball screenshots; B) a CSS rule of thumb; C) measure every visible DOM text box at four desktop sizes and fail the run on any intersection.
Chose: C
Why: the dev hooks already report each text box and its effective opacity (including faded parents), so the check is a pairwise rectangle test. It was proven both ways: with the fix stashed it reported 18 overlaps and exited 1; with the fix, 0.
Trade-off: only DOM text is checked. The 3D words (LAPIS, LAZULI, AARON) and the watch itself are not; the portrait zone check covers those for recordings.
Say it in an interview: "Overlaps are a number in my pipeline, not a screenshot someone has to notice."
Where in code: `scripts/capture.mjs` (`checkDesktopOverlaps`), `client/src/dev/aaron.js` (`effectiveOpacity`)

## Every dependency, and why
- `express`: routing. Version 5 passes async errors to the error handler.
- `pg`: PostgreSQL driver.
- `zod`: input checks at the edge, with readable messages.
- `cookie-parser`: reads the admin cookie.
- `express-rate-limit`: slows password guessing and hold hoarding.
- `compression`: gzip. It matters on 3G.
- `vitest`, `supertest`: tests and HTTP calls in tests.
- `react`, `react-dom`, `react-router-dom`: the client.
- `three`, `@react-three/fiber`: the 3D hero, in its own file that loads late.
- `@react-three/drei`, `@react-three/postprocessing` (+ `postprocessing`): helpers and bloom/grain for the landing page rebuild. Pinned exactly.
- `gsap` (ScrollTrigger), `lenis`: the scroll timeline and smooth scrolling for the landing page. Pinned exactly.
- `vite`, `@vitejs/plugin-react`: build and dev server.
- `prettier`: one formatter.
- `playwright` (root, dev only): `scripts/capture.mjs`. Drives the installed Chrome, so no browser download.
- In `tools/` only, never shipped: `puppeteer-core`, `sharp`, `@gltf-transform/*`, `meshoptimizer`, `@fontsource-variable/commissioner`.
