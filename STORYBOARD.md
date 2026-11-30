# AARON landing page: storyboard

Status: **v2.7** (27 Nov 2026): v2 as approved with the edits in §0.2, plus the S1 framing fix in §0.3, the S2 Bezel/copy fix in §0.4, the safe-zone rules + S2 fixes in §0.5, the S3 copy/type fix in §0.6, the S4 model/explode decisions in §0.7, the S5 build decisions in §0.8 and the S6 finale/loop changes in §0.9. Every number here is meant to be
built exactly. If a capture shows a number is wrong, change it here first (with the reason), then
in code.

Primary frame: **360x640 CSS px at deviceScaleFactor 3 = 1080x1920 output** (9:16 portrait).
All DOM sizes are CSS px at 360 wide. Desktop (1440x900) rules are in §9.

---

## 0. Where the decisions came from

### 0.1 Interview (v1)

| # | Question | Answer |
|---|---|---|
| 1 | Which watch? | Extend `tools/assets/watch.js`. Stylised movement, max ~8 big readable parts: mainplate, 2 bridges, gold rotor, balance wheel, 3 gears, jewels as instanced dots, plus a sapphire caseback. Every part named. Rotor and balance wheel animate. Phone readability beats watchmaking accuracy. **Gate:** after adding the movement, run `capture.mjs` and show front, back and exploded views **before** exporting the new GLB. |
| 2 | Strap in S4/S5? | Strap + buckle + stitches slide down and fade out as S4 starts; slide back in during S6. |
| 3 | Length? | Page sized for a thumb: **38 screens**. Autoplay and recording only set speed. Default cut: 30 s full; clips: 10-15 s single sections. |
| 4 | Palette | Chalk studio (S1-S4) → lapis-black with pyrite particles (S5) → chalk (S6). |
| 5 | Hero headline | **LAPIS** above the watch, **LAZULI** below, as if the watch sits inside the word. |
| 6 | Finale | Live price from `GET /api/products` (lapis-lazuli). If the API fails, hide the price; never show a stale number. CTA "Shop AARON" → `/watches`; small "Lapis lazuli" link → `/watches/lapis-lazuli`. |
| 7 | Header/footer | Visitors: minimal transparent header from the start (wordmark left; "Shop" + bag icon right), below the top 8%. Full header + footer in S6. `?record`: no header, cursor or overlays except the storyboard text. |
| 8 | Explode axis | Vertical, dial up, camera **42°** above the horizon. All labels on the **left**. |

### 0.2 Edits for v2

| # | Edit | Where |
|---|---|---|
| 1 | Design and capture at 360x640 CSS, dsf 3. Minimums: body 16 px, labels 14 px, section titles ≥ 32 px, CTA ≥ 56 px tall | §1.5, §1.6, all text tables |
| 2 | `scripts/record.mjs`: frame-by-frame deterministic recording → PNG sequence → ffmpeg MP4, with section ranges | §13 |
| 3 | `?record`: skip the loader, start on S1 with LAPIS/LAZULI animating in; CTA replaced by a big "aaron.store" line (real domain later) | §1.9, §8, §10 |
| 4 | S2 video copy = title + short fact; full sentences for visitors only. Turning and text alternate, never at once | §4 |
| 5 | S4 labels are names only, colour `#10173a`; every part still explodes | §6 |
| 6 | S5: no spec line in `?record`; counter reads "28,800 vph · 4 Hz"; strong bloom only in S5, ≤ 0.25 elsewhere | §7, all bloom rows |
| 7 | Loop: S6 ends exactly on S1 t = 0 (orientation, framing, LAPIS/LAZULI back in) | §8 |
| 8 | Weights: display + counters 200, price + titles 300 | §1.6 |
| 9 | `prefers-reduced-motion` path for visitors: still poses + fades | §11 |
| — | Answers: "9.6 mm" is fine (fictional brand). Copy approved apart from the cuts above | §5 |

### 0.3 v2.1: S1 framing fix A (from the first S1 capture)

The v2 numbers put the strap at x 92.9% (TikTok zone), hid most of "PIS" behind it, and put the
visitor scroll cue on top of LAZULI's L. Changes, approved 26 Nov 2026:

| Number | v2 | v2.1 | Measured after (p 0, 1080x1920) |
|---|---|---|---|
| S1 t 0 camera | (0, 0, 290) | (0, 0, 340) | strap x 35.9-82.7% |
| S1 `watchRoot` position | (0, 0, 0) | (-3, 0, 0), held through S1 | head x 22.0-74.9% |
| LAPIS cap centre | y 19% | y 18.5% (strap covers the bottom ≈ 25% of the letters) | ink y 14.1-22.8%; strap top 20.7%; overlap 24.7% |
| Scroll cue (visitors) | left 7%, y 74% | x 50%, y 90% | clear of LAZULI |

Because S6 ends on S1 t = 0 (loop), its final camera and position change the same way (§8).

### 0.4 v2.2: S2 Bezel framing and visitor copy (from the first S2 capture)

At the Bezel hold (p 0.2, 1080x1920) the v2.1 camera let the lower strap hang behind the copy, so
the fact line and the visitor sentence sat on navy strap and couldn't be read; the lugs broke the
66% line and reached into the top TikTok zone. The visitor block (number row + title + 3-line
sentence) measured 18 px taller than the 66-84% band allows. Changes, approved 27 Nov 2026.
Extents are every vertex projected, % of the viewport:

| Number | v2.1 | v2.2 | Measured before | Measured after |
|---|---|---|---|---|
| Bezel camera position | (0, 34, 180), d 185 | (0, 34, 212), d 218.5, elev. still 14° | strap y ≤ 78.0% (behind copy at 69.1-78.9%) | strap y ≤ 66.4% |
| Bezel camera target | (0, -11, 0) | (0, -19, 0) | head (case, lugs) y 7.0-67.4%; bezel y 10.9-61.2% | head y 4.8-56.6%; bezel y 8.0-50.8% |
| Crosshair centre | x 50%, y 36% | x 50%, y 29.5% (through the bezel centre) | — | bezel centre y 29.4% |
| Visitor copy number | own row above the title | on the title row, before the title | block y 66.0-85.8% | see §4 |

### 0.5 v2.3: what the safe zones protect, and two S2 fixes (27 Nov 2026)

Decision: §1.5 now says, by category, what must stay out of TikTok's zones, and `capture.mjs`
checks it on every `?record` portrait frame (text boxes from the DOM and 3D text; dial, crown and
CTA from projected vertices) and fails the run on a violation.

| Number | v2.2 | v2.3 | Measured before | Measured after |
|---|---|---|---|---|
| Bezel `watchRoot` position | (0, 0, 0) | (-6.5, 0, 0), in the turn to Bezel; back to (0, 0, 0) in the turn to Finishing (camera ease) | crown x 85.5-96.0% (p 0.2) | crown x ≤ 83.2% over the hold; dial x 5.7-67.4%, y 11.3-47.5% |
| Crosshair centre | x 50%, y 29.5% | x 36.5%, y 29.5% (still through the bezel centre) | — | dial centre x 36.5% |
| Case env rotation y | 50° → 60° | 105° → 115° | dial centre mean rgb(184, 187, 207): the crystal mirrors a softbox | rgb(63, 82, 155) → rgb(58, 78, 152); the polished lugs catch the light |
| Finishing env rotation y (added after review) | 125° → 140° | 180° → 140° (the end stays S3's t 0 value) | p 0.25 rgb(190, 191, 199), p 0.27 rgb(213, 214, 216), p 0.30 rgb(117, 121, 135) | p 0.25 rgb(74, 86, 140), p 0.27 rgb(93, 103, 147), p 0.30 rgb(119, 124, 146) |

Bezel options tried: Y rotation alone barely moves the crown (-20° → 91.4%) and washes the dial
(blue-red 103 → 51), so the smallest change is the 6.5 mm shift. For the Case stop, env 0°-5°
also gives a deep dial, but the turn into it would sweep through the pale 30°-80° band; 105°-115°
keeps the turn on to Bezel (115° → 90°) deep blue all the way.

Finishing limit: from about p 0.29 the near-side-on orientation ((4, -78, 6) → (2, -84, 0)) puts the
dial behind the bezel; only a sliver shows, and no env rotation from 0° to 330° lifts it (blue-red
≤ 15 at p 0.32 for every value). The hold starts deep blue (blue-red 66 at p 0.25) and fades to
steel as the flank takes over. A deeper dial late in the hold would need a less side-on orientation
(open).

### 0.6 v2.4: S3 copy and vertical type (from the first S3 capture, 27 Nov 2026)

Built as v2.3, the S3 hold (p 0.4, 1080x1920) put the "Slim profile" copy (y 25.1-34.9%, ink x
8-63%) on the head (x 10.7-29.5%, y ≥ 27.9%), the strap's top band (y ≥ 21.7%) and the top of
AARON (x 37.7-62.3%). The only clear band is the top of the frame. And the word slid through
TikTok's bottom zone on its way in (ink bottom 186 / 116 / 86% at p 0.33 / 0.34 / 0.35) and the
top zone on its way out (ink top 7.3% at p 0.43) at full opacity, which §1.5 forbids. Changes,
approved 27 Nov 2026. Extents are the ink box / every vertex projected, % of the viewport:

| Number | v2.3 | v2.4 | Measured before | Measured after |
|---|---|---|---|---|
| S3 copy centre | left 8%, y 30% | left 8%, y 13.5% | box y 25.1-34.9% on head, strap and word | box y 8.6-18.4% (8.5% at its exit rise); nothing behind it |
| AARON ink length / hold centre | 63% / y 47% | 56% / y 49% (cap height 20.8% of the width) | y 15.4-78.5% (t 0.35), 13.5-80.0% (t 0.77) | y 21.0-77.0% (t 0.35), 19.4-78.4% (t 0.75) |
| AARON travel opacity | 1 | 0.35; 0.35 → 1 over t 0.30-0.35, 1 → 0.35 over t 0.75-0.80 (power1.inOut) | 5 zone violations | safe zones OK |
| S3 copy, visitors (portrait) | as `?record` | x 8%, y 86% (no TikTok UI for visitors) | at y 13.5% the title (y 8.6-14.1%) sat in the minimal header's band (y 8-15.5%) | title y 81.1-86.6%, fact 87.2-90.9%; word ends at 78.4% |
| S3 copy, desktop (§9) | as `?record` | left column x 8-34%, y 30% | title ran into the "AARON" wordmark | title y 25.7-30.6%, fact 31.1-34.3%; header ends at y 14.7%, head starts at x 35.5% |

The ink of "AARON" is 4.779 cap heights long (troika, letter-spacing -0.01 em). v2.3's "cap height
21.8% of width" and "63% of height" disagreed (63% gives 23.4%); v2.4 states the length and derives
the cap height. The word's centre sits 2% below the ring's (y 46.9%); the closest gap between the
copy box and the word is 1.0% (≈ 10 CSS px between inks) at t 0.75, as the camera dolly grows it.

### 0.7 v2.5: the landing model and S4 (from the model review, 27 Nov 2026)

Review stills of the new model (movement + caseback, `tools/assets/watch.js` `buildLandingWatch`)
at 1080x1920 showed five things; decisions approved 27 Nov 2026. ΔE = CIE76 between a part's mean
colour and the background around it, at the S4 hold (1080x1920, `scripts/review-model.mjs`).

| # | Finding | Decision (v2.5) | Measured after |
|---|---|---|---|
| 1 | The shop model's crystal dome faces into the watch, so it never drew from the front: S1-S3 had no glass | Landing crystal ON, as a solid lens with an anti-reflective face (specular 0.35, colour `#8fa2ff`, no clearcoat), a §1.7 sapphire bevel and a frosted 1 mm edge that sits inside the bezel when assembled (§1.7) | p 0.2 Bezel: the crystal lightens the dial by L* 1.7 on average (10.9% of its pixels by > 10); dial centre rgb 121,128,159 → 122,129,167. S4 hold: the crystal changes its footprint by mean ΔE 9.0 (target ≥ 10: see §14) |
| 2 | §6 env 185° → 210° mirrors the top softbox in every up-facing steel face: mainplate ΔE 2.9, caseback 8.3, bridges 9.3, hands 10.6 | S4 env rotates **forward** 175° → 420° (= 60°); S5 and S6 continue forward (§7, §8) | p 0.66: bezel 29.1, hands 17.2, case 42.2, mainplate 21.5, bridges 48.1, caseback 26.7 (all steel ≥ 15); dial 73.4, gears 61.0, rotor 62.6 |
| 3 | Hands → Dial and Rotor → Caseback labels 38 / 32 px apart (12 mm, not 24) | Labels: Crystal, Dial · Lapis, Case, Movement, Rotor (no Hands, no Caseback) | gaps 102 / 78 / 74 / 67 px at p 0.66 (99 / 76 / 72 / 65 at p 0.64) |
| 4 | Movement layers and hands didn't separate | New offsets (§2): hands 4 mm under the bezel (inside its ring, clear of the dial), crystal 9 mm over it (not over the hands, which it dulled to ΔE 12); the room goes to the movement | stack y 9.9-76.8%; mainplate clear of the case (visible 57%), gears 98% visible, bridges 82% |
| 5 | The caseback under z -4.6 makes the watch 10.95 mm, not 9.6 | S3 fact → "11 mm, crystal to caseback" | — |

### 0.8 v2.6: S5 (from the first S5 capture, approved 27 Nov 2026)

| # | Finding | Decision (v2.6) | Measured after |
|---|---|---|---|
| 1 | Offsets are local Z (§1.1), but the head flips 130° while the outer parts leave, so the dial would swing back through the frame (x 65%, y 40% at p 0.7) and leave at the bottom | The S5 exits run in **world space**: top parts straight up, case + caseback straight down (as the strap's drop); each keeps its S4 offset while the head turns | p 0.68: dial y 17.8-22%; p 0.7: every outer part off-frame |
| 2 | Leaving through the top, the dial crosses the top zone at opacity 1 (S5 t ≈ 0.12-0.14) | No early fade. New §1.5 rule: during S5 t 0-0.3 only, **exiting** parts may pass through the zones; anything that holds must stay out. `capture.mjs` applies it | `safe zones OK` incl. p 0.682 |
| 3 | §7's t 0 column still printed v2.4 offsets | S5 t 0 = S4's v2.5 hold exactly (text fix) | — |
| 4 | Steel read as flat white plates at p 0.8 (mainplate L 232, bridge 236; rotor 206). Cause: the environment reflection (rim lights off: 232 → 231; bloom off: → 208; environment off: black). Rotating the environment moves steel and rotor together, and gold reflects less than steel | The steel plates (mainplate, bridges) reflect at **0.55** of their colour in S5 (t 0-0.3, with the light); rotor and wheels unchanged | p 0.8: mainplate L 177, bridge 188, rotor 204 (brightest) |
| 5 | The movement reached x 93.7% over t 0.5-1 | Both S5 camera keys 10% further back and panned 7% of the width to the camera's right | x ≤ 84% over t 0.5-1 (§7) |


### 0.9 v2.7: S6 finale and loop (the user's S6 brief, 27 Nov 2026)

The user's S6 instructions, which win over v2.6 §8: *"Steel tone returns to 1 over t 0–0.2; light
comes back; parts land bottom-up; the crystal lands last with the back.out 'click'; strap slides back
in."* · *"Environment continues forward to 720° (= 0°) so lighting matches S1 at the loop point."* ·
*"Visitors: end on live price from /api/products (hidden if API fails) + 'Shop AARON' CTA + full
header. No LAPIS/LAZULI."* · *"?record: no header; CTA replaced by 'Link in bio'. Show price + 'Link in
bio' for the middle of S6, then in the last ~0.04 of p crossfade them out while LAPIS/LAZULI fade in
and the watch settles into the exact S1 t=0 pose and framing, so the final frame equals the first
frame and the 30 s video loops seamlessly. No overlap between price/CTA and LAPIS/LAZULI at any
frame."* Measured at 1080x1920 (`captures/s6`, S6 every 0.004 of p; loop frames `captures/s6-loop`).

| # | Number | v2.6 | v2.7 | Reason | Measured before → after |
|---|---|---|---|---|---|
| 1 | Price, product line, action out | t 0.74-0.80, both modes | `?record` t 0.78-0.88 (p 0.965-0.981), power2.in; visitors never | user: middle of S6, out in the last ~0.04 of p; visitors end on price + CTA | price 1.0 over p 0.924-0.964, 0.145 at p 0.980, 0 from 0.984 |
| 2 | `?record` action | "aaron.store", 36 px lapis | "Link in bio", same style | user | — |
| 3 | Settle to S1 t = 0 (camera, target, `watchRoot`, orientation, sway 0.5 → 1, background centre, env intensity 1.05 → 1.0) | t 0.78-0.95, then hold | t 0.75-1.0 (p 0.96-1.0), `?record` only; visitors hold the t 0.75 pose | user: the watch settles in the last ~0.04 of p; visitors don't return | p 1.0: camera (0, 0, 340), target (0, -6, 0), `watchRoot` (-3, 0, 0) |
| 4 | LAPIS / LAZULI in | t 0.84-0.95 / 0.86-0.97, both modes | `?record` only: t 0.865-0.97 / 0.89-0.98; line t 0.90-0.98 | user: no words for visitors; §1.5 (text ≥ 0.4 out of the zones) and "no overlap" | first build (both from t 0.85), p 0.98: LAPIS 0.50 at ink top y 7.7% (top zone), LAZULI 0.50 at x1 86.4% (right zone) → p 0.980 LAPIS 0.26 at y 7.7%, p 0.984 LAZULI 0.30 at x1 85.1%; ≥ 0.4 only from y ≥ 10.9% / x1 ≤ 84.3%. Price block and words overlap on 0 frames; nearest while both show: 42.6% of the height apart (p 0.980, LAPIS over the price) |
| 5 | Visitor ending | loop return + shop band after the spacer | price + "Shop AARON" + full header (t 0.50-0.58, the minimal header fades out) held to p 1; no words, ring, line or shop band | user | — |
| 6 | Crystal landing | one back.out(1.4) over t 0.31-0.43 | power3.out to 6 mm over its seat (t 0.31-0.39), then back.out(1.4) home (t 0.39-0.43) | user's "click"; one back.out over the whole drop overshoots 7.06% of it | overshoot ≈ 11 mm (7.06% of the 151 mm from its S5 end position: through the dial) → 0.42 mm (hands' cap 0.55 mm below). **6 mm is Claude's value: confirm** |
| 7 | §1.5 zone rule | exits pass in S5 t 0-0.3 only | + landings pass while each part flies home (S6) | the dial must enter through the top zone | p 0.884: dial y 5.6-25.8% (1 violation) → `safe zones OK`, 51 frames |
| 8 | Key light direction | stays at S4's (-20, 120, 60) | back to S1's (-35, 60, 90) over t 0-0.2 | loop: p 1 must equal p 0 (shadow direction) | p 1 = p 0 |
| 9 | Rotor/wheel speed, balance amplitude | not in §8 (stayed 1) | 1 → 0 over t 0-0.2 | loop: clock-driven angles unwind to 0, so p 1 doesn't depend on the clock | p 1 = p 0 |
| 10 | Full-loop recording clock | frame i at i / fps | 14.258333 s + i / fps (§13) | user: the final frame equals the first | first/last frame: words 0 vs 1, sway yaw 0° vs 12.20°, pitch 0° vs 1.88° → yaw -7.07° / pitch +1.14° on both (mismatch 5e-14°) |

Loop proof (`?record`, frozen clock 14.258333 s): camera, target, `watchRoot` position and
quaternion, LAPIS/LAZULI positions, ink boxes and opacity, line, background colours/centre/radius,
exposure, env intensity, key/rim lights, steel tone, bloom, vignette and the ring are equal at p 0.0
and p 1.0 (155 values). The 21 stored values that differ render the same: env rotation 720° vs 0°,
arc opacity 0 vs an arc of 0 segments, S5's exit `u` 1 cancelled by `land` 1, rotor scroll 2π,
particle spin at opacity 0, the hidden price block's rise. Pixel diff p 0 vs p 1: max 3/255 per
channel, mean 0.509, 0 pixels > 8; two renders of p 0 differ by exactly as much (grain, §1.7).

---

## 1. Global rules

### 1.1 Units and axes
- World units are **millimetres** (same as `watch.js`).
- Watch local frame: dial faces **+Z**, 12 o'clock is **+Y**, crown at **+X**. Origin = centre of
  the case (dial plane at z = 2.2).
- Scene graph: `watchRoot` (position + orientation per section) → `head` (all head parts) and
  `strap` (strap, stitches, buckle). The head turns about its own centre; the old hero's
  strap-loop offset (`TURNING_AXIS_OFFSET`) is removed.
- The **strap offset** (S4-S6) is a world-space translation, converted into `watchRoot` local space
  each frame, so "y -140" always means straight down on screen.
- **Part offsets** are translations in watch-local space, added to the assembled position. The
  explode axis is local **+Z** (the stack axis).
- **Orientation** = Euler degrees, order `XYZ` (three.js default: Z applied first, then Y, then X),
  plus the world direction the dial faces. Between keyframes orientations use **quaternion slerp**.

### 1.2 Camera
- One `PerspectiveCamera`, **vertical fov 24°**, near 10, far 2000. FOV never animates. Roll 0.
- Framing maths (portrait): visible height at distance d = `0.4251·d` mm; device px per mm =
  `1920 / (0.4251·d)`; CSS px per mm = that ÷ 3. Visible width = 0.5625 × visible height.

### 1.3 Scroll
- Page = **38 screens** of scroll spacer (`38 × 100svh`), then (visitors) the shop band and footer
  in normal flow (§8).
- Global progress **p** = scroll / spacer scroll length (0-1). The canvas is fixed.
- Lenis 1.3.29: `lerp 0.085`, `wheelMultiplier 0.9`, `touchMultiplier 1.4`, `syncTouch false`.
  Wiring exactly as CLAUDE.md.
- One ScrollTrigger on the spacer (`start 'top top'`, `end 'bottom bottom'`, `scrub: true`) drives
  one master timeline of duration 1, labels `s1`…`s6`. Section keyframes use **local t** (0-1).

| Section | Label | p start | p end | Screens |
|---|---|---|---|---|
| S1 Hero | `s1` | 0.000 | 0.100 | 3.8 |
| S2 Pinned rotation + copy | `s2` | 0.100 | 0.320 | 8.4 |
| S3 Side profile + vertical type | `s3` | 0.320 | 0.450 | 4.9 |
| S4 Exploded view | `s4` | 0.450 | 0.660 | 8.0 |
| S5 Movement (dark) | `s5` | 0.660 | 0.840 | 6.8 |
| S6 Reassemble + price + loop | `s6` | 0.840 | 1.000 | 6.1 |

### 1.4 Time-based motion (not scroll)
Idle sway, the S1 text intro, rotor spin, balance swing, gear turn and particle drift read one scene
clock: `window.__aaron.frozenTime` when set (capture, record), otherwise the R3F clock. So the same
(p, time) always renders the same frame.

### 1.5 Safe zones (360x640 CSS = 1080x1920)
- **Top 0-8%** (0-51 px): TikTok tabs. Nothing that must be read.
- **Right 85-100%** (306-360 px): TikTok buttons. Nothing important; decorative lines may cross.
- **Bottom 80-100%** (512-640 px): caption area. Text may pass through it faded (< 0.4 opacity) but
  never holds there.
- **v2.3, by category.** MUST stay outside all three zones: all text (DOM and 3D, at opacity
  ≥ 0.4), the dial face, price/CTA, and the focal detail of a macro shot while it holds (the crown
  at the S2 Bezel stop). MAY pass through: strap, case/lug edges, top-zone crops of lugs.
  `capture.mjs` checks every `?record` portrait frame and fails the run on a violation.
- **v2.6, exits.** During S5 t 0-0.3 only, the parts leaving the frame (`crystal`, `bezel`,
  `hands`, `dial`, `case`, `caseback`) may pass through the zones while they move out; anything
  that holds must still stay out. Something entirely outside the frame is in no zone.
- **v2.7, landings.** The mirror of the exit rule: during S6, each outer part may pass through the
  zones while it flies home (from its landing start to its landing end, §8; the dial lands through
  the top zone over t 0.22-0.34); once landed it must stay out. `capture.mjs` applies it (`LAND_PASS`).
- Text positions are the element's **centre** as % of the viewport (x from left, y from top).

### 1.6 Type
- Family: Commissioner variable (OFL). Weights, everywhere:
  **display + counters 200**, **price + titles 300**, body 400, labels/UI 500. Display uses
  `FLAR 100`; body and labels `FLAR 0`.
- Minimum sizes (CSS px): body 16, labels 14, section titles 32, CTA height 56.
- Fonts to build (asset task in S1):
  - DOM: re-cut `commissioner-latin.woff2` (and the naira file) to **wght 200-600**, FLAR 0-100.
  - 3D: troika can't pick a variable instance, so a **static instance wght 200, FLAR 100**,
    subset to capitals, digits and `·.,'-`, saved as `commissioner-display-200.woff`.
- **Display words around the watch are 3D text** (drei `<Text>`) so they can sit truly behind or in
  front of parts and pass through the strap. Each also exists as visually hidden DOM text. Copy,
  labels, counters, price and CTA are DOM.

### 1.7 Rendering
- WebGL2, `toneMapping ACESFilmic`, sRGB output. Resolution, antialiasing, bloom and shadow sizes
  come from the quality profile (§1.10).
- Shadows: `shadows="percentage"` (PCF). Never `true`/`"soft"`: fiber maps those to
  `PCFSoftShadowMap`, removed in three r186.
- Environment: drei `<Environment resolution={512} frames={1}>` from `<Lightformer>`s copying the
  `studio.js` softboxes (no HDR download). `scene.environmentRotation.y` animates per section.
- Background: fullscreen shader quad in the scene (not CSS). Uniforms: `inner`, `outer` colours,
  `centre` (screen %), `radius` (% of height), `crosshair` opacity.
- Post: Bloom (mipmapBlur), Vignette, Noise (grain, opacity 0.03 always: dithers gradients against
  TikTok banding). **Bloom intensity ≤ 0.25 everywhere except S5.**
- Materials: crystal + caseback = `MeshPhysicalMaterial` `transmission 1`, `thickness 1.2`,
  `ior 1.77`, `roughness 0.02`, `clearcoat 1`, `clearcoatRoughness 0.02`. **v2.5 crystal**: a solid
  lens (dome z 4.95 at the centre, underside 4.6, clear of the hands' cap at 4.05); the face is
  anti-reflective: as above but no clearcoat, `specularIntensity 0.35`, `specularColor #8fa2ff`;
  the bevel (r 16.0-16.95) is the full material above; the 1 mm edge wall (r 16.95, z 2.9-3.9,
  inside the bezel when assembled) is frosted: `transmission 0.5`, `roughness 0.35`. Rotor = gold `#d9ac5e`,
  metalness 1, roughness 0.22, radial (côtes) normal texture. Bridges/mainplate = steel `#cfd3d8`,
  roughness 0.28 / 0.45. Jewels = `#b3122e`, transmission 0.6, roughness 0.05.

### 1.8 Easing defaults
Camera `power2.inOut`. Orientation slerp `power2.inOut`. Parts out `power3.inOut`. Parts landing
`power3.out`; the crystal's last landing `back.out(1.4)`. Text in `power2.out`, out `power2.in`.
Background/light `power1.inOut`.

### 1.9 Modes
| | Visitor | `?record` | Visitor + reduced motion |
|---|---|---|---|
| Loader | yes (§10) | **skipped**; S1 starts with LAPIS/LAZULI animating in (clips; a full loop starts after the intro, §13 v2.7) | yes, no counter animation |
| Header | minimal from start, full in S6 | none | as visitor |
| Cursor | normal | hidden (`cursor: none`) | normal |
| S2 copy | number + title + sentence | title + short fact | as visitor |
| S5 spec line | yes | no | yes |
| S6 action (v2.7) | price, link, "Shop AARON" button and full header, held to p = 1 (no return to S1) | price + "Link in bio", then out while the watch returns to S1 t = 0 and LAPIS/LAZULI come back | as visitor |
| Motion | scroll-scrubbed + clock | scroll-scrubbed + frozen clock per frame | still poses + fades (§11) |
| Quality (§1.10) | live | full | live |

### 1.10 Quality profiles (v2.1)

`?record`, `record.mjs` and the capture script always render **full** quality: frame-by-frame output
doesn't need real-time speed. Live visitors get **live**, tuned for 60 fps.

| | full (`?record`, `?quality=full`) | live (visitors) |
|---|---|---|
| Device pixel ratio | `window.devicePixelRatio` exactly (3 at 360x640 @3x = 1080x1920) | adaptive: drei `PerformanceMonitor` maps its factor (start 0.5) onto 0.75 → min(2, device), in 0.05 steps. **Desktop** (fine pointer, landscape): floor 1.5, even on 1x screens (live-site fix A), lowered on big windows to keep the frame within 2.02 MP render pixels (1366x657 at 1.5), never below 1: 980x535 1.5, 1366x657 1.5, 1440x789 1.35, 1920x969 1.05 |
| Composer MSAA | 4 | 0 |
| Bloom resolution | 1 | 0.5 |
| Glass (crystal, caseback window) | **clear, non-transmissive** (live-site fix A): crystal faces draw nothing, bevel and frosted edge stay as faint glass | same. The transmissive sapphire softened the dial in both profiles (1366x657 dial sharpness: live 18, full 179; crystal hidden 1346 / 1741) |
| Shadow map | 2048 | 1024 |

Measured 26 Nov 2026, S1 autoplay, headless Chrome on Intel HD 520: live 360x640 @2 → 60.0 fps (DPR
settled 1.9); live 1440x900 @1 → 59.3 fps (DPR 0.95); full `?record` @3 → 21.5 fps (irrelevant:
recording is frame by frame). Before the profiles: 38.5 / 20.3 / 13.7 fps.

---

## 2. Parts

Names are the exact `Object3D.name` the scene animates.

| Name | Contents | Assembled local z (centre) | New? |
|---|---|---|---|
| `crystal` | domed crystal | 4.5 | existing |
| `bezel` | polished bezel + rehaut | 3.2 | existing (split from case group) |
| `hands` | hour, minute, second, cap | 2.8 | existing |
| `dial` | stone dial + markers | 2.2 | existing (markers merged in) |
| `case` | brushed middle (open ring, no floor), lugs, crown | -1.2 | existing, floor removed |
| `mainplate` | steel disc r 15.5, 1.4 thick, 6 screw dots | 0.6 | new |
| `gears` | 3 wheels r 4.2 / 3.0 / 2.2, 0.5 thick, 12/10/8 spokes | -0.4 | new |
| `bridges` | 2 bridges (barrel + train), 1.0 thick, + `balance` + `jewels` | -1.6 | new |
| `balance` | balance wheel r 4.6, 4 arms, hairspring ring (child of `bridges`) | -1.8 | new |
| `jewels` | `InstancedMesh`, 9 jewels r 0.7 (child of `bridges`) | -1.1 | new |
| `rotor` | half-disc r 15, 0.8 thick, gold, pivot at centre | -3.2 | new |
| `caseback` | sapphire window r 14 + steel ring r 18.5, 1.4 thick | -5.3 | new |
| `strap` | strap, stitches, buckle (moves as one) | — | existing |

Until the new GLB exists (gate in §0.1), S1-S3 use the current `aaron-lapis.glb` with the strap
meshes split into `strap` and everything else into `head`.

**Exploded offsets (S4 hold), local z, mm (v2.5).** v2.4 used even 12 mm steps (+60 … -62); v2.5
closes the top (the hands 4 mm under the bezel, so they float inside its ring, 17 mm clear of the
dial; the crystal 9 mm over the bezel) and gives the room to the movement layers (the mainplate
drops clear of the case).

| Part | Offset z (v2.4) | Part | Offset z (v2.4) |
|---|---|---|---|
| `crystal` | +54 (+60) | `mainplate` | -18 (-14) |
| `bezel` | +45 (+48) | `gears` | -29 (-26) |
| `hands` | +41 (+36) | `bridges` (+ balance, jewels) | -44 (-38) |
| `dial` | +24 (+24) | `rotor` | -54 (-50) |
| `case` | 0 (anchor) | `caseback` | -64 (-62) |

Model (v2.5, `buildLandingWatch`): every part is a group at (0, 0, assembled z) with its meshes
inside; `gears` holds `gearLarge` / `gearMedium` / `gearSmall` (each at its arbor, r 4.2 / 3.0 / 2.2),
laid out towards 7 o'clock, the side that faces the camera at the S4 hold; `balance` sits at
(9.18, -2.46) in `bridges`; the rotor's weight rests towards 7 o'clock. Gears and balance are gold
`#d9ac5e` (roughness 0.3); screws and hairspring blued `#1f3a93`.

---

## 3. S1 Hero (p 0.000-0.100)

Watch in 3/4 view between LAPIS and LAZULI, swaying slowly. **This is also the loop frame (§8).**

| Property | t = 0 | t = 1 (= S2 start) | Easing / notes |
|---|---|---|---|
| Camera position | (0, 0, 340) | (0, -2, 250) | power2.inOut, t 0.25-1.0 |
| Camera target | (0, -6, 0) | (0, -6, 0) | watch centre at y 45% |
| `watchRoot` position | (-3, 0, 0) | (-3, 0, 0) | held; S2 re-centres it (§4) |
| Orientation (XYZ °) | (9, -24, 0): dial faces left-front, crown visible right | (12, -40, 0) | slerp power2.inOut, t 0.25-1.0 |
| Idle sway | y += 14°·sin(2πτ/9 s), x += 2°·sin(2πτ/13 s); weight 1 | weight 0 | weight 1 for t ≤ 0.3, → 0 by t 0.8 (power1.inOut). τ = scene clock |
| Part offsets | all 0 | all 0 | |
| Strap | y 0, opacity 1 | same | |
| Background | inner `#f4f6f9`, outer `#d3d9e6`, centre (50%, 45%), radius 75%, crosshair 0 | same | |
| Env rotation y | 0° | 20° | linear |
| envMapIntensity / exposure | 1.0 / 1.0 | 1.05 / 1.0 | |
| Key light | dir (-35, 60, 90), 1.1, shadow 2048 | same | |
| Bloom | 0.25, threshold 0.92, smoothing 0.05, radius 0.6 | same | glints only |
| Vignette | offset 0.35, darkness 0.25 | same | |
| Progress ring | r 30 mm, tube 0.15 mm, world z -12, `#d3d9e6`; arc `#1d2f6f` = p × 360° from 12 o'clock | same | decorative; out in S3 t 0-0.2, base ring back in S6 |

At t = 0 (d 340, 4.43 CSS px/mm), measured: strap x 35.9-82.7%, y 20.7-65.8%; head (case, lugs,
crown) x 22.0-74.9%, y 27.9-62.6%.

**Text (S1)**

| Element | Kind | Position | Size / colour | Behaviour |
|---|---|---|---|---|
| `LAPIS` | 3D, world z -70 (behind strap) | cap centre y 18.5%, x 50% at t = 0; then fixed in world (parallax). The strap covers the bottom ≈ 25% of the letters | cap height 8.44% of viewport height (54 CSS px; font size from the cap height, 0.713 em), wght 200, `#1d2f6f` | in: opacity 0→1, y +13 CSS px→0, 0.9 s from scene clock 0 (after the loader; at once in `?record`). Out: t 0.55-0.9, power2.in |
| `LAZULI` | 3D, world z +60 (in front of strap) | cap centre y 71%, x 50% | cap height 8.44% (font size 11.8 mm), wght 200, `#1d2f6f` | in: as LAPIS, 0.15 s later. Out: t 0.55-0.9 |
| Line | DOM | y 78%, x 50% | 16 px / 1.45, wght 400, `#566083` | "Twelve stones. Twelve watches." In with LAZULI; out t 0.3-0.5. Spans y 76.2-79.8% |
| Scroll cue | DOM, visitors only | x 50%, y 90% | 1 × 16 px line + "Scroll" 14 px wght 500 `#566083` | line scale-y loops 0→1 every 1.6 s; out t 0.05-0.2 |
| Minimal header | DOM, visitors only | band y 8%-15.5% (51-99 px) | wordmark 16 px wght 500 tracking 0.24em left 20 px; "Shop" 16 px + 20 px bag icon right 20 px | static |

Safe zones (measured): LAPIS y 14.1-22.8%, LAZULI y 66.8-75.3% and x 16.2-83.8%, line ≤ 79.8%,
strap x ≤ 82.7%. Nothing important past x 85%.

---

## 4. S2 Pinned rotation + copy (p 0.100-0.320)

Three stops: Case, Bezel, Finishing. At each stop the watch **holds** (a 3° drift only) while its
copy fades in and out; then the watch **turns** to the next stop with no copy on screen.

| Phase | t | Watch | Copy |
|---|---|---|---|
| Turn to Case | 0.00-0.10 | moves; `watchRoot` (-3, 0, 0) → (0, 0, 0) (v2.1) | none |
| Hold Case | 0.10-0.28 | drift | block 1 in 0.10-0.14, out 0.24-0.28 |
| Turn to Bezel | 0.28-0.38 | moves; `watchRoot` → (-6.5, 0, 0) (v2.3) | none |
| Hold Bezel | 0.38-0.58 | drift | block 2 in 0.38-0.42, out 0.54-0.58 |
| Turn to Finishing | 0.58-0.68 | moves; `watchRoot` → (0, 0, 0) (v2.3) | none |
| Hold Finishing | 0.68-1.00 | drift | block 3 in 0.68-0.72, out 0.92-0.96 |

| Property | t 0 | t 0.10 → 0.28 (Case) | t 0.38 → 0.58 (Bezel) | t 0.68 → 1.00 (Finishing) |
|---|---|---|---|---|
| `watchRoot` position | (-3, 0, 0) | (0, 0, 0) | (-6.5, 0, 0) (v2.3: crown x ≤ 83.2%) | (0, 0, 0) |
| Camera position | (0, -2, 250) | (0, 0, 230) | (0, 34, 212), elev. ≈ 14° (v2.2) | (0, -4, 200) → (0, -2, 230) |
| Camera target | (0, -6, 0) | (0, -14, 0) | (0, -19, 0) (v2.2) | (0, -14, 0) → (0, -8, 0) |
| Orientation (XYZ °) | (12, -40, 0) | (6, -62, 0) → (6, -65, 0): flank + crown | (-22, -18, 0) → (-22, -21, 0): dial tipped up, bezel in the highlight | (4, -78, 6) → (2, -84, 0): near side-on, brushed flank vs polished edge |
| Part offsets | 0 | 0 | 0 | 0 |
| Env rotation y | 20° | 105° → 115° (v2.3; was 50° → 60°) | 90° → 100° | 180° → 140° (v2.3; was 125° → 140°) |
| envMapIntensity / exposure | 1.05 / 1.0 | 1.1 / 1.05 | 1.15 / 1.05 | 1.1 / 1.05 → 1.0 / 1.0 |
| Bloom | 0.25 / thr 0.9 | 0.25 / 0.9 | 0.25 / thr 0.88 | 0.25 / 0.9 |
| Background | as S1 | as S1 | crosshair 0.6 (`#d3d9e6`, 1 px, through x 36.5%, y 29.5% (v2.3)) | crosshair 0.6 → 0 by t 1 |

Turns: camera power2.inOut, slerp power2.inOut. Drifts (inside holds): linear.

Framing: Case (d 230, 4.40 CSS px/mm): head 48 mm spans y 11.5-60.5%, centre 36%. Bezel (d 218.5,
v2.2/2.3): bezel y 8.0-50.8%, centre (36.5%, 29.4%); crown x ≤ 83.2%; head 4.8-56.6% (upper lugs cropped by the top zone); strap
≤ 66.4%. Finishing (d 200): head y 10-66%.

**Copy blocks (S2)**: DOM, fixed band, left-aligned, box x 8%-78% (29-281 px).
Motion: in = opacity 0→1 + y +8 px→0 (power2.out); out = opacity 1→0 + y 0→-8 px (power2.in).

| Block | `?record` (title + fact) | Visitors: title / sentence |
|---|---|---|
| 1 | **Case** · 40 mm brushed steel | Case · 40 mm of brushed steel, with polished lugs that catch the light. |
| 2 | **Bezel** · polished, stepped to the stone | Bezel · A thin polished ring, stepped down so nothing stands between you and the stone. (30 Nov 2026) |
| 3 | **Finishing** · brushed and polished | Finishing · Brushed sides, polished edges and crown. Two finishes you can feel under your thumb. (30 Nov 2026) |

| Style | `?record` | Visitors |
|---|---|---|
| Number | — | removed 30 Nov 2026 (no "01 / 03" in either mode) |
| Title | 32 px / 1.1 wght 300 `#10173a` | same |
| Fact / sentence | 16 px / 1.45 wght 400 `#10173a`, one line | 16 px / 1.45, max 3 lines |
| Block position | centre y 74% (title + fact ≈ 63 px: y 69-79%) | top at y 66%; may run to y 84% (no TikTok UI for visitors) |

Copy never shares the screen with a turn, and never overlaps the head (head bottom ≤ 66%; block
top ≥ 66% for visitors, ≥ 69% in `?record`).

---

## 5. S3 Side profile + giant vertical type (p 0.320-0.450)

The watch turns side-on with the crown pointing at the camera; the strap reads as a ring. A giant
vertical **AARON** runs through the middle of the ring.

| Property | t = 0 | t = 0.35 | t = 1.0 | Easing |
|---|---|---|---|---|
| Camera position | (0, -2, 230) | (0, 0, 310) | (0, 0, 290) | power2.inOut |
| Camera target | (0, -8, 0) | (0, -4, 0) | (0, -4, 0) | |
| `watchRoot` position | (0, 0, 0) | (-22, 0, 0): ring centred on x 0 | (-22, 0, 0) | power2.inOut |
| Orientation (XYZ °) | (2, -84, 0) | (0, -90, 0): dial faces world -X, crown faces camera | (0, -96, 0) | slerp; t 0.35-1 linear drift |
| Part offsets | 0 | 0 | 0 | |
| Env rotation y | 140° | 160° | 175° | linear |
| envMapIntensity / exposure | 1.0 / 1.0 | 1.0 / 1.0 | 0.95 / 0.98 | |
| Bloom | 0.25 / thr 0.92 | 0.25 | 0.25 | |
| Background | inner `#f4f6f9`, outer `#d3d9e6` | same | inner `#e9edf3`, outer `#c3cad8`, radius 70% | power1.inOut |

Framing at t 0.35 (d 310, 4.86 CSS px/mm): ring 49 × 64 mm → x 17%-83%, y 23%-71% (centre 47%).
The head is the vertical slab on the ring's left, x ≈ 14%-27%, crown towards the camera.

**Text (S3)**

| Element | Kind | Position | Size / colour | Behaviour |
|---|---|---|---|---|
| `AARON` vertical | 3D, rotated +90° about Z (reads bottom→top), world z 0 (inside the ring; the band hides letters where it crosses them) | x 50%; ink centre y 150% (t 0.05) → 49% (t 0.35, v2.4), holds to t 0.75, → -50% (t 1.0). Screen numbers at the t 0.35 camera | ink length 56% of height (v2.4; y 21.0-77.0% at t 0.35, 19.4-78.4% at t 0.75 as the camera closes in), cap height 20.8% of width; wght 200, `#1d2f6f` | in power2.out, out power2.in. Opacity 0.35 while travelling; 0.35 → 1 over t 0.30-0.35, 1 → 0.35 over t 0.75-0.80 (v2.4). x 39-61% |
| Copy | DOM | left 8%, y 13.5% in `?record` (v2.4; box y 8.6-18.4%, above the word); visitors in portrait y 86%; desktop y 30% (left column) | title 32 px wght 300 "Slim profile"; fact 16 px wght 400 "11 mm, crystal to caseback" (v2.5; was 9.6 mm) | in t 0.3-0.36, out t 0.74-0.8. Same text in both modes |

---

## 6. S4 Exploded view (p 0.450-0.660)

Phase A, t 0-0.22: strap out, tip dial-up. Phase B, t 0.18-0.74: explode. Phase C, t 0.74-1.0: hold.

| Property | t = 0 | t = 0.22 | t = 0.70 | t = 1.0 | Easing |
|---|---|---|---|---|---|
| Camera position | (0, 0, 290) | (0, 197, 223): elev. 42°, d 300 | (0, 292, 343): elev. 42°, d 462 | (66, 271, 313): azimuth +12°, d 430 | power2.inOut; t 0.7-1 linear |
| Camera target | (0, -4, 0) | (0, -4, 0) | (0, -17, 0) | (0, -17, 0) | |
| `watchRoot` position | (-22, 0, 0) | (0, 0, 0) | (0, 0, 0) | (0, 0, 0) | power2.inOut |
| Orientation (XYZ °) | (0, -96, 0) | (-90, 0, 0): dial up, 12 o'clock away from camera | (-90, 0, 30) | (-90, 0, 42) | slerp; t 0.7-1 linear |
| Strap | y 0, opacity 1 | world y -140, opacity 0 (t 0-0.18) | hidden | hidden | power2.in |
| Part offsets | 0 | 0 | §2 exploded | same | stagger below |
| Part twist (local Z) | 0 | 0 | 0 | 0 | in flight: odd parts +18°, even -18° (in stagger order), 18° × sin(π × flight progress) |
| Env rotation y (v2.5) | 175° | 228.9° | 346.5° | 420° (= 60°) | linear 175 → 420, forward (v2.4: 175/185/200/210) |
| envMapIntensity / exposure | 0.95 / 0.98 | 0.95 / 1.0 | 0.9 / 1.0 | 0.9 / 1.0 | |
| Key light | as S1 | dir (-20, 120, 60) | same | same | |
| Bloom | 0.25 / thr 0.92 | 0.25 | 0.25 / thr 0.88 | 0.25 | |
| Vignette darkness | 0.25 | 0.3 | 0.35 | 0.4 | |
| Background | inner `#e9edf3`, outer `#c3cad8` | same | inner `#dfe4ec`, outer `#aeb6c6`, radius 65% | same | power1.inOut |

**Explode stagger:** each part 0 → final offset over 0.32 of the section, power3.inOut. Starts (t):
`crystal` 0.18, `caseback` 0.21, `bezel` 0.24, `rotor` 0.27, `hands` 0.30, `bridges` 0.33, `dial`
0.36, `gears` 0.39, `mainplate` 0.42. `case` stays. All arrive by t 0.74.

Hold framing (t 1, d 430, v2.5 offsets, measured): stack y 9.9%-76.8% (must stay within 9-78%);
dial x 32.7-67.3%, y 25.4-37.3%. Ellipse ratio sin 42° = 0.67.

**Labels (S4), names only.** DOM, 14 px / 18 px, wght 500, `#10173a`, sentence case, tracking
0.02em. Text right-aligned, right edge at x 27% (97 px), never left of x 4% (14 px). A 1 px
`#10173a` leader at 40% opacity runs from x 28.5% to the part's projected left rim (the leftmost
projected point of the part's rim circle(s)). Label y = the part's projected centre. Each fades in
(opacity 0→1, x -6 px→0, 0.04 of section, power2.out) when its part reaches 90% of its offset
(power3.inOut: 70.8% into its flight); `case`, which stays, when the mainplate below it does. All
out in S5 t 0-0.08.

| Label (v2.5) | Points at | In (t) |
|---|---|---|
| Crystal | `crystal` | 0.407 |
| Rotor | `rotor`, rim r 15 | 0.497 |
| Dial · Lapis | `dial` | 0.587 |
| Movement | `gears` (centre between mainplate and bridges; rim = the three wheels) | 0.617 |
| Case | `case`, rim r 20 | 0.647 |

v2.5: no Hands or Caseback labels. `bezel`, `hands`, `mainplate`, `bridges` and `caseback` explode
unlabelled. Neighbouring labels ≥ 58 CSS px apart (measured 102 / 78 / 74 / 67 px at p 0.66).
Capture rule: no label above y 8%, below 80%, or right of x 85%.

---

## 7. S5 Movement, dark (p 0.660-0.840)

| Property | t = 0 | t = 0.30 | t = 1.0 | Easing |
|---|---|---|---|---|
| Camera position | (66, 271, 313), d 430 | (3.5, 66.5, 194.7): elev. 20°, d 207 (v2.5: (0, 60, 177), d 189) | (-104, 63.2, 154.8): azimuth -35°, d 199 (v2.5: (-97, 57, 139), d 180) | power2.inOut; t 0.3-1 linear |
| Camera target | (0, -17, 0) | (3.5, -5, 0) (v2.5: (0, -5, 0)) | (2.7, -5, 1.9) (v2.5: (0, -5, 0)) | |
| Orientation (XYZ °) | (-90, 0, 42) | (140, 0, 60): back faces up-and-toward camera, rotor on top | (105, 0, 120): flatter | slerp power2.inOut (short way, through dial-away) |
| Offsets `crystal`/`bezel`/`hands`/`dial` | +54/+45/+41/+24 (S4 v2.5 hold) | exit top to +260: **world** y, straight up (v2.6) | +260 | power2.in t 0-0.3; opacity 1→0 t 0.15-0.3 |
| Offsets `case`/`caseback` | 0/-64 | exit bottom to -260: **world** y, straight down (v2.6) | -260 | same |
| Offsets `mainplate`/`gears`/`bridges`/`rotor` | -18/-29/-44/-54 | +1/-1/-3/-6 (movement re-centred on world origin) | same | power3.inOut t 0.05-0.35 |
| Rotor | 0 | 2.2 rad/s (clock) + 2π × t (scroll) | same | |
| Balance | still | ±150° at 1.5 Hz (readable, not real 4 Hz) | same | sine |
| Gears | still | 0.5 / -1.2 / 2.6 rad/s | same | |
| Background | inner `#dfe4ec`, outer `#aeb6c6` | inner `#0b1330`, outer `#020309`, centre (50%, 44%), radius 60% | same | power1.inOut t 0-0.25 |
| Env rotation y (v2.5) | 420° | 450° | 480° | linear (v2.4: 210/240/270; continues S4 forward) |
| envMapIntensity / exposure | 0.9 / 1.0 | 0.35 / 0.9 | 0.35 / 0.9 | |
| Key light | 1.1 | 0 | 0 | |
| Steel tone (v2.6): `mainplate` + `bridges` plates' colour × | 1 | 0.55 | same | power1.inOut |
| Rim lights | 0 | warm `#ffcf8a` 3.0 from (-80, 60, -90); cool `#7f9cff` 1.6 from (90, 20, -70) | same | |
| Bloom (strong: S5 only) | 0.25 / thr 0.88 | 1.1, threshold 0.55, smoothing 0.2, radius 0.75 | same | |
| Vignette darkness | 0.4 | 0.6 | 0.6 | |

Framing at t 0.30 (v2.5: d 189, 7.97 CSS px/mm): movement Ø 31 mm → 247 CSS px (69% of width), centre y 44%.
v2.6 (d 207 / 199, panned 7% left): the movement must stay at x ≤ 84% over t 0.5-1.

**Particles:** `Points`, 9,000. 85% pyrite `#e2b866`, 15% `#8796c8`. Vortex about the world Y axis
through the movement: radius 18-60 mm (densest near 25), y -90 to +90 mm. Size 0.5-1.5 CSS px
(1.5-4.5 device px) with distance attenuation; additive; depthWrite off. Angle = base + 0.12 rad/s ×
clock + 2.4 rad × t; rise 6 mm/s, wrapping. Opacity 0 → 1 over t 0.10-0.30.

**Text (S5)**

| Element | Kind | Position | Size / colour | Behaviour |
|---|---|---|---|---|
| Title | DOM | left 7%, y 15% (two lines) | "The heart" / "under the stone", 32 px / 1.1, wght 300, `#f4f6f9` | in t 0.25-0.35 (opacity, y +8 px→0), out t 0.92-1.0 |
| Counter | DOM | left 7%, y 70% | number 64 px wght 200 tabular `#e2b866`; unit line "vph · 4 Hz" 16 px wght 400 `#8796c8` under it | number counts 0 → 28,800 linearly over t 0.3-0.9 (thousands comma), then holds "28,800". Unit line in with the number |
| Spec line | DOM, **visitors only** | left 7%, y 77% | 16 px `#8796c8` | "Seen through the sapphire caseback." in t 0.4, out t 0.95 |

---

## 8. S6 Reassemble, price, loop (p 0.840-1.000)

Light returns, parts click home bottom-up, the strap slides back in, price and action hold. **Visitors
end there** (v2.7): live price + "Shop AARON" + full header, no LAPIS/LAZULI, no return. **`?record`**
then crossfades the price block out while the camera and watch return **exactly** to S1 t = 0 and
LAPIS/LAZULI fade back in: **frame p = 1.0 equals frame p = 0.0**, so a recording loops.

| Property | t = 0 | t = 0.20 | t = 0.45 | t = 0.75 (v2.7; was 0.78) | t = 1.0, `?record` only (v2.7; was 0.95 → 1.0) | Easing |
|---|---|---|---|---|---|---|
| Camera position | (-104, 63.2, 154.8) (v2.6) | (0, 30, 240) | (0, 0, 300) | (0, 0, 300) | (0, 0, 340) = S1 | power2.inOut |
| `watchRoot` position | (0, 0, 0) | (0, 0, 0) | (0, 0, 0) | (0, 0, 0) | (-3, 0, 0) = S1 | power2.inOut, t 0.75-1.0 |
| Camera target | (2.7, -5, 1.9) (v2.6) | (0, -10, 0) | (0, -18, 0): watch centre y 36% | (0, -18, 0) | (0, -6, 0) | |
| Orientation (XYZ °) | (105, 0, 120) | (-60, 0, 30) | (8, -18, 0) | (8, -22, 0) (linear drift from t 0.45) | (9, -24, 0) | slerp power2.inOut |
| Idle sway weight | 0 | 0 | 0.5 | 0.5 | 1 | power1.inOut |
| Offsets | top parts +260, case/caseback -260 (world y, v2.6), movement +1/-1/-3/-6 | in flight | 0 | 0 | 0 | landing order below |
| Steel tone (v2.6) | 0.55 | 1 (t 0-0.2) | 1 | 1 | 1 | power1.inOut |
| Rotor/wheel speed, balance amplitude (v2.7) | 1 (S5) | 0 (t 0-0.2) | 0 | 0 | 0 | power1.inOut |
| Strap | y -140, opacity 0 | same | y 0, opacity 1 (t 0.30-0.45) | same | same | power2.out |
| Background | inner `#0b1330`, outer `#020309` | chalk: inner `#f4f6f9`, outer `#d3d9e6`, radius 75%, centre (50%, 36%) | same | same | centre (50%, 45%) = S1 (t 0.75-1.0) | power1.inOut |
| Particles | 1 | 0 (t 0-0.15) | 0 | 0 | 0 | |
| Progress ring | hidden | hidden | hidden | hidden | `?record`: base ring in t 0.80-0.95, arc opacity 0 (= S1 at p 0) | |
| Env rotation y (v2.5) | 480° | 560° | 640° | 693° (at t 0.78) | 720° (= 0°) at t 0.95, both modes | linear, forward (v2.4: 270/300/330/350/360, same proportions) |
| envMapIntensity / exposure | 0.35 / 0.9 | 1.0 / 1.0 | 1.05 / 1.0 | 1.05 / 1.0 | 1.0 / 1.0 (t 0.75-1.0, both modes) | power1.inOut |
| Key / rim lights | 0 / on | 1.1 / 0 | same | same | same | power1.inOut |
| Key light direction (v2.7, added) | (-20, 120, 60) (S4) | (-35, 60, 90) = S1 | same | same | same | power1.inOut |
| Bloom | S5 values | 0.25 / thr 0.92 / smoothing 0.05 / radius 0.6 = S1 | 0.25 | 0.25 | 0.25 / 0.92 | power1.inOut t 0-0.2 |
| Vignette darkness | 0.6 | 0.3 | 0.25 | 0.25 | 0.25 | power1.inOut |

**Landing order** (each 0.12 of the section, power3.out): `caseback` 0.08, `rotor` 0.10, `bridges`
0.12, `gears` 0.14, `mainplate` 0.16, `case` 0.18, `dial` 0.22, `hands` 0.25, `bezel` 0.28, `crystal`
0.31 (lands t 0.43). Each outer part runs its S5 exit backwards (world-space ±260 and its S4 local
offset, both → 0) and is opaque from the moment it starts, while still off-frame. **Crystal (v2.7):**
power3.out t 0.31-0.39 to **6 mm** over its seat, then back.out(1.4) home over t 0.39-0.43: the
"click" overshoots 0.42 mm (7.06% of 6), clear of the hands' cap 0.55 mm under the crystal.

Hold framing (t 0.45-0.75, d 300, 5.02 CSS px/mm): watch with strap 61 mm → 306 CSS px, y 12%-60%
(measured p 0.935: y 9.8-57.2%).

**Text (S6)**

| Element | Mode | Position | Size / colour | Behaviour |
|---|---|---|---|---|
| Price | both | x 50%, y 64% | 40 px wght 300 tabular `#10173a` | live `priceKobo` for `lapis-lazuli` ("₦485,000" in the seed), fetched once, never cached; hidden if the API fails. In t 0.45-0.52. Out (`?record` only, v2.7) t 0.78-0.88, power2.in; visitors keep it |
| Product line | visitors: link → `/watches/lapis-lazuli`; record: plain text | x 50%, y 69% | 16 px wght 400 `#566083` | "Lapis lazuli · 40 mm steel". In t 0.47-0.54, out as the price |
| CTA button | visitors | x 50%, y 75% (70.6-79.4%) | 56 px tall, 200 px wide, radius 28 px, bg `#10173a`, label 16 px wght 500 white; hover bg `#1d2f6f` | "Shop AARON" → `/watches`. In t 0.49-0.56 (opacity, scale 0.96→1), stays (v2.7); pointer-events only while opacity > 0.5 |
| "Link in bio" (v2.7; was the "aaron.store" URL line) | `?record` | x 50%, y 75% | 36 px wght 300 `#1d2f6f` | In as the CTA; out as the price |
| Full header | visitors | top | existing Header (replaces the minimal one, which fades out) | in t 0.50-0.58, stays |
| `LAPIS`, `LAZULI` | `?record` only (v2.7) | as S1 t = 0 (same world positions) | as S1 | opacity 0→1 over t **0.865-0.97** and **0.89-0.98** (power2.out; v2.6: 0.84-0.95, 0.86-0.97). Each stays < 0.4 until the settling camera has moved it out of the zones (LAPIS ink top ≥ 8% from t ≈ 0.877, LAZULI x1 ≤ 85% from t ≈ 0.902); LAZULI starts only once the price block has gone (they share the y 60-80% band) |
| Line | `?record` only | as S1 | as S1 | in t 0.90-0.98 |

v2.7: no shop band. Visitors keep the CTA on screen at the end, so the band it stood in for is gone; the
footer follows the spacer as on every page.

---

## 9. Desktop (1440x900, dsf 1)

- Same camera keyframes: vertical fov fixed at 24°, so every object keeps its share of the height.
- 3D display text scales with the scene.
- DOM text: CSS sizes × 1.25. S2 copy, S4 labels and S5 title/counter move to a left column
  x 8%-34%, same y rules. S6 price/CTA stay centred.
- No safe-zone rules; the full header shows from the start.

---

## 10. Loader (visitors only, max 3 s)

Chalk `#f4f6f9`; wordmark "AARON" centred, 24 px wght 500 tracking 0.3em; counter 0-100 at left 7%,
y 70%, 64 px wght 200 tabular `#1d2f6f`. Counter = real progress of GLB + fonts +
`renderer.compileAsync` (shader precompile) + one rendered frame; never faster than 1.2 s for
0→100, never longer than 3.0 s. Exit: counter fades 0.3 s, wordmark scales 1 → 0.92 and fades 0.5 s,
then the scene clock starts at 0 (S1 text intro).

`?record`: no loader. The page waits (blank chalk) until assets are ready and shaders are compiled,
then the scene clock starts at 0.

---

## 11. Reduced motion (visitors with `prefers-reduced-motion: reduce`)

- No Lenis smoothing; native scroll. No idle sway, rotor/balance/gear motion or particle drift
  (particles shown still in S5).
- The scene shows **one still pose per stop**, chosen by scroll: the master timeline jumps to the
  stop's p. Changing stop = 0.35 s fade of a full-screen overlay (in the current background colour)
  to 1 and back, with the timeline jumping at the midpoint. Text for that stop fades in 0.25 s.
- Stops (p): S1 0.000 · S2 Case 0.141 · S2 Bezel 0.205 · S2 Finishing 0.290 · S3 0.400 ·
  S4 0.640 · S5 0.800 · S6 0.935. A stop is active while p is nearer to it than to its neighbours.
- At the S6 stop the CTA stays visible (no loop return).

---

## 12. Capture checklist (`scripts/capture.mjs`, 360x640 @3x and 1440x900)

Steps p 0, 0.1 … 1.0 plus two extra holds: **0.64** (S4 full explode) and **0.935** (S6 price).

| p | Section, t | Expected still |
|---|---|---|
| 0.0 | S1 t 0 | 3/4 watch centred; LAPIS behind top of strap, LAZULI in front of bottom; line at 78% |
| 0.1 | S1 end / S2 t 0 | watch (12, -40, 0), d 250; hero words gone; no copy |
| 0.2 | S2 t 0.455 | Bezel hold, block 2 fully shown |
| 0.3 | S2 t 0.909 | Finishing hold, block 3 fully shown |
| 0.4 | S3 t 0.615 | side profile, ring centred, vertical AARON holding, "Slim profile" copy |
| 0.5 | S4 t 0.238 | strap gone, dial up, crystal starting to lift |
| 0.6 | S4 t 0.714 | almost fully exploded, labels arriving |
| 0.64 | S4 t 0.905 | full explode, 5 labels (v2.5), all inside safe zones |
| 0.7 | S5 t 0.222 | dark coming in, movement flipping, outer parts leaving |
| 0.8 | S5 t 0.778 | dark, rotor over bridges, vortex, counter ≈ 22,900 |
| 0.9 | S6 t 0.375 | light back, dial/hands landing |
| 0.935 | S6 t 0.594 | assembled, price + CTA (or aaron.store) |
| 1.0 | S6 t 1 | `?record`: **identical to p 0.0** (loop; at the same frozen clock only grain differs). Visitors: the price hold |

Each frame's JSON (camera, part offsets, `renderer.info`) is compared with these tables.

---

## 13. Recording (`scripts/record.mjs`)

- Loads `?record` at **360x640, dsf 3** (1080x1920 frames).
- Deterministic: for frame i of N = seconds × fps (default 30 s × 60 = **1800 frames**):
  `freezeTime(i / fps)`, `setProgress(from + (to - from) × ramp(i / (N - 1)))`, wait for the
  frame, screenshot PNG. `ramp` = the same 10% ease-in/ease-out as `autoplay`. No real-time
  playback, so the machine's speed can't drop frames.
- `--from`/`--to` pick sections (1-based) for short clips, e.g. `--seconds 12 --from 4 --to 4`.
- **Loop clock (v2.7).** A full run (S1 to the end) ends on p 1 = p 0, but the scene clock has moved on
  by (N - 1) / fps. Two things read the clock at p 0: the S1 word intro and the idle sway (§3). So a
  full run freezes `start + i / fps`, where `start` is the first time after the intro (1.05 s) at
  which the sway is the same on the first and last frame: **14.258333 s** for 30 s × 60 fps (yaw
  -7.07°, pitch +1.14° on both; mismatch 5e-14°). The sway turns round at the loop point (as at
  any swing's end), and the last frame repeats the first. Clips (`--from`/`--to`) start at 0 with the
  intro; `--start-time` overrides. The full recording therefore no longer shows the word intro (§1.9).
- Output: `recordings/<name>/frames/00000.png …`, then ffmpeg:
  `-framerate 60 -i frames/%05d.png -c:v libx264 -preset slow -crf 14 -pix_fmt yuv420p
  -movflags +faststart <name>.mp4`. If ffmpeg is missing, the frames are kept and the command is
  printed.

---

## 14. Open items

1. ~~Edit 5 says "6 labels" but lists 7 names.~~ Settled in v2.5: 5 labels (Crystal, Dial · Lapis,
   Case, Movement, Rotor).
2. ~~"aaron.store" is a placeholder until you have the real domain.~~ v2.7: `?record` says "Link in
   bio".
3. ~~Visitors lose the S6 CTA during the loop return.~~ v2.7: visitors skip the return and keep the
   CTA, so there is no shop band.
4. (v2.5) Crystal at the S4 hold: mean ΔE 9.0 over its footprint (with vs without it) against the
   target 10; it reads as a disc with a frosted rim over the bezel ring. Variants
   tried: blue body tint (no effect over the background, which is composited where the scene is
   transparent; darkens the dial L* 45.5 → 37.1), wider bevel (9.6), height over the bezel (9.1-9.6),
   face specular 0.6 (9.6, more Bezel glare), frosted bevel (9.9, Bezel glare L* +6.5 on 23.5% of
   the dial). The frosted edge wall is the best trade.

---

## Live-site fixes (30 Nov 2026). Visitors only, except A, which also sharpens `?record`

| Fix | What changed | Where |
|---|---|---|
| A | Crystal and caseback window are clear, non-transmissive glass in **both** profiles (the crystal's faces draw nothing; its rim stays). Dial sharpness at 1366x657, as built vs crystal hidden: live 18 → 1346 (hidden 1348), full 179 → 1743 (hidden 1743). Desktop DPR floor 1.5, capped by a 2.02 MP pixel budget on big windows (§1.10). This changes `?record` too: its dial is now sharp | `scene/Watch.jsx` (`withClearGlass`), `QUALITY` |
| B1 | The minimal header fades out over S5 t 0.15-0.25 and back over 0.92-1.0, so the S5 title never sits under it | `S5.headerHidden`, `MiniHeader.jsx` |
| B2 | S5 spec line: top edge 12 px (× scale) under the "vph · 4 Hz" line, no longer centred on y 77% | `landing.css` |
| B3 | S6 price, product line and button: one stack from the price (centre still y 64%), gap `clamp(6px, 1.8svh, 18px)` | `landing.css` (`html:not(.is-recording)`) |
| C | Every header, landing included: "Watches" + bag icon with the item count | `components/BagLink.jsx` |
| F | `scripts/capture.mjs` fails the run if any visible DOM text box overlaps another, or the header's wordmark/nav, at 980x535, 1366x657, 1440x789, 1920x969 | `checkDesktopOverlaps` |
| Copy (30 Nov 2026) | S2: no "01 / 03" numbers in either mode; new Bezel and Finishing sentences (visitors) | `storyboard.js` (`S2.copy`), `CopyBlocks.jsx` |

