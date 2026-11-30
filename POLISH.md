# AARON landing page: polish list

Small visual fixes found in review. They don't block the section they belong to (S2-S5 were accepted at
`2121daf`, `709f375`, `a3df3ca` and `a1835f3`); each needs its STORYBOARD number (if any) agreed before it is built, then a capture as
proof. Positions are % of the 360x640 @3x frame (x from the left, y from the top).

| # | Section, p | Mode | Problem | Status |
|---|---|---|---|---|
| 1 | S2 Finishing, p 0.25 | both | The crown face reads as a flat white disc (environment glare) | open |
| 2 | S2 Bezel stop, p ≈ 0.18-0.23 | visitors only | The header's "AARON" wordmark overlaps the bezel | open |
| 3 | S2 stops, S3 hold | `?record` | Sublines may be too small to read on a phone | open: needs a phone check |
| 4 | S1, p 0.0 | both | Final "I" of LAZULI touches the right TikTok zone | open |
| 5 | S3, p 0.33-0.34 | both | Strap ring cut off at the right edge before it centres | watch: fix only if it looks wrong in motion |
| 6 | S4 labels, p ≈ 0.6-0.66 | both | Leader lines too faint to survive on a phone | open |
| 7 | S4 hold, p ≈ 0.6-0.66 | both | Mainplate still partly inside the case ring | open: if there's time |
| 8 | S5, p ≈ 0.71-0.84 | visitors only | Spec line sits on the counter's unit line | fixed (live-site fix B2: stacked under the unit line) |
| 9 | S5, p ≈ 0.70-0.84 | visitors only | Header wordmark overlaps the S5 title | fixed (live-site fix B1: header fades out for the title) |
| 10 | S5, p ≈ 0.71-0.84 | both | Steel plates (mainplate, bridges) look flat | open |
| 11 | S5, p ≈ 0.68-0.84 | both | Particle vortex may only drift, not visibly swirl | open: check in the 30 s recording |
| 12 | S5, p ≈ 0.71-0.84 | both | Counter may be ~15% too big | open |
| 13 | S6 landing, p ≈ 0.86-0.884 | both | The mainplate's dial side reads as a flat white disc until the dial lands (steel back at tone 1 under full light; cf. 10) | open |
| 14 | S4 hold, p ≈ 0.6-0.66 | desktop | Exploded stack is small on short desktop windows, with empty width either side | open |
| 15 | S4 explode, p ≈ 0.54 | visitors, portrait | "Crystal" label passes over the minimal header's "AARON" wordmark while the crystal lifts | open |
| 16 | S1-S3, S6 | both | Crystal has no reflections across the dial (faces are fully transparent since fix A) | open |
| 17 | all | visitors, 1920x969 | Desktop DPR floor 1.5 drops to ~37 fps at 1920x969 on the build laptop | fixed: floor capped by a 2.02 MP budget (1920x969 → 1.05) |

## 1. Crown face is a flat white disc at p 0.25

- Where: S2 t ≈ 0.68, the end of the turn into the Finishing stop (`captures/1080x1920/p0.25.png`).
  The crown's end face points almost straight at a bright softbox in the environment, so it renders
  as one blown-out white disc. The knurled edge reads; the face has no detail.
- Not in `?record`'s zone check: the crown is only the focal detail at the Bezel stop (STORYBOARD
  §1.5, v2.3), so this is a look problem, not a safe-zone failure.
- Options (pick one, then verify at p 0.25 and 0.3):
  a) Give the crown its own polished material with a slightly higher roughness (0.1 → 0.22) so the
     softbox spreads into a gradient instead of a hot spot.
  b) Shift the Finishing stop's `envRotationY` again (it is 180 → 140° after `2121daf`); the S2
     session found env changes trade off against the dial colour, so check the dial too.
  c) Add a fine concentric groove normal texture to the crown face (like the rotor's côtes), which
     breaks the highlight up and reads as machined at phone size.
- Done when: at p 0.25 the crown face shows a visible gradient or texture (no flat area of pure
  white larger than ~10 px at 1080 wide), and the dial and Finishing copy are unchanged.

## 2. Visitor header wordmark overlaps the bezel at the Bezel stop

- Where: visitors only (the header doesn't exist in `?record`), S2 Bezel stop: turn t 0.28-0.38,
  hold t 0.38-0.58, i.e. p ≈ 0.162-0.228. The minimal header band is y 8-15.5% with the wordmark at
  the left (x ≈ 5.5-25%); the Bezel macro puts the dial and bezel at x 5.7-67.4%, y from 11.3%
  (v2.3, `watchRoot` x -6.5 mm), so the wordmark sits on top of the polished bezel.
- Options:
  a) Fade the whole minimal header to opacity 0 over the turn into Bezel (t 0.28-0.38) and back to
     1 over the turn into Finishing (t 0.58-0.68), so it is never hidden while copy is reading and
     never on top of the macro. Links get `pointer-events: none` while faded.
  b) Fade only the wordmark and keep "Shop" + bag on the right (they don't touch the watch there).
  c) Shift the header up into y 0-7.5% during the macro (fine for visitors: TikTok zones don't apply).
- Recommendation: (b). It keeps the shop links usable on every frame and removes only what collides.
- Done when: a visitor capture (`node scripts/capture.mjs --visitor`) at p 0.2 and 0.205 shows no
  header text over the watch, and p 0.141 / p 0.3 show the full header as before.

## 3. Sublines may be too small on a phone

- Which: the one-line facts under the copy titles in `?record`, e.g. "polished, stepped to the stone"
  (S2 Bezel) and "9.6 mm, crystal to caseback" (S3).
- Now: `.landing-copy-text` is already 16 px CSS at 360 wide (48 px in the 1080x1920 frame),
  weight 400, `#10173a`. That is the ~16 px target, so nothing changes unless it fails on a phone.
- Check: play `recordings/s1-s2/s1-s2.mp4` (and an S3 clip) full-screen on a real phone at normal
  viewing distance, with TikTok-style compression (upload as a draft or re-encode at ~4 Mb/s).
- If it fails: raise the facts to 18 px CSS (54 px) and re-run the capture. The S2 band is
  y 69-79%, so the block grows ~2% and must still clear y 80% and the head (S2 head bottom ≤ 66%).
  S3's block (y 8.6-18.4%) must still clear the vertical AARON (top 19.4%), so S3 may need the
  copy nudged up or AARON shortened. Those are STORYBOARD numbers: propose before changing.

## 4. Final "I" of LAZULI touches the right TikTok zone at p 0.0

- Measured (`captures/1080x1920/capture.json`, p 0, S1 v2.1): LAZULI ink x 16.15-83.83%; the zone
  starts at x 85%, so the "I" stops 1.2% (13 px at 1080) short. It is inside the rule, but at a
  glance on a phone it reads as touching the TikTok buttons.
- Options: a) letter-spacing -0.01 em → -0.03 em (about -2.6% width, ≈ x 17.1-82.9%);
  b) LAZULI cap height 8.44% → 8.1% (both words, to keep them matched); c) move both words
  1-2% left with the watch's x -3 mm (the composition is already shifted left).
- Done when: LAZULI ink x1 ≤ 82% at p 0.0 and p 1.0 (loop), with LAPIS/LAZULI still matched.

## 5. Strap ring cut off at the right edge before centring (p 0.33-0.34)

- Measured (`captures/s3/1080x1920/capture.json`): strap x1 138.7% at p 0.33, 119.5% at p 0.34,
  93.8% at p 0.35. The ring slides in from the right as `watchRoot` moves to x -22 mm, so for about
  0.02 of scroll (≈ 0.3 s in the 30 s cut) the right side of the ring is off-frame.
- The strap may pass through the zones (STORYBOARD §1.5, v2.3), so this is not a rule failure.
- Fix only if it looks wrong in motion (check an S2-S3 recording). If so, start the `watchRoot`
  move earlier in S3 (t 0 → 0.35 is power2.inOut; power1.inOut or an earlier start would get the
  ring on screen sooner).

## 6. S4 leader lines are too faint for a phone

- Now (`a3df3ca`): `.landing-leaders line` is 1 px CSS (3 px at 1080 wide), `#10173a` at 40%
  opacity (STORYBOARD §6). On a phone after TikTok compression a 3 px line at 40% on the light-grey
  S4 background tends to break up.
- Proposal: 1.5 px CSS (4.5 px at 1080) at 70% opacity, same colour; the label text stays as it is.
  This is a STORYBOARD §6 number, so agree it before building.
- Done when: in a full-quality capture at p 0.64 every leader is continuous from label to part at
  1080x1920, and an S4 clip re-encoded at ~4 Mb/s still shows all seven lines.

## 7. S4 mainplate still partly inside the case ring

- Now (`a3df3ca`, v2.5): `mainplate` offset -18 mm; at the hold it is about 57% visible below the
  case ring (STORYBOARD §0, v2.5 table). The rest of the movement clears it (gears ~98%, bridges ~82%).
- Proposal, if there's time: drop the mainplate a few mm (e.g. -18 → -22 mm) and check the
  12 mm-ish spacing to `gears` and the label gap (≥ 58 CSS px) still hold; shift `gears`,
  `bridges`, `rotor` and `caseback` by the same amount if they get too close. STORYBOARD §2 number:
  agree before building.
- Done when: at p 0.64 the mainplate is ≥ 80% visible, the labels stay ≥ 58 CSS px apart and inside
  the safe zones, and "safe zones OK" still prints.

## 8. S5 spec line sits on the counter's unit line (visitors)

- Where: S5, visitors only (`?record` has no spec line). The spec line "Seen through the sapphire
  caseback." is in from t 0.4 (p ≈ 0.73) to t 0.95-1.0.
- Measured (`captures/s5/1440x900/capture.json`, p 0.8, the S5 build): counter block
  (number + "vph · 4 Hz") y 65.6-77.7%, spec line y 75.4-78.6%, both from x 8%: the two 16 px lines
  overlap by 2.3% of the height (≈ 21 px at 900). Portrait is the same by construction: the 64 px
  number is centred on y 70% with the unit line under it (counter block y 65.0-78.6% at 360x640),
  and §7 centres the spec line on y 77%.
- Options: a) visitors' spec line at y 84% (no TikTok zones for visitors); b) the spec line replaces
  the unit line's slot and the unit line goes on the number's row; c) drop the unit line to 14 px
  and the spec line to y 82%. These are STORYBOARD §7 numbers: agree before building.
- Done when: a visitor capture (`node scripts/capture.mjs --visitor`) at p 0.8 shows ≥ 8 CSS px
  between the unit line and the spec line in portrait and desktop.

## 9. Header wordmark overlaps the S5 title (visitors)

- Where: S5, visitors only (no header in `?record`), title in from t 0.25 (p ≈ 0.705).
- Measured (p 0.8, 1440x900): title y 10.1-19.9%, x 8-26.8%; the minimal header band is
  y 8%-8% + 60 px (≈ 8-14.7% at 900) with the "AARON" wordmark at its left, so the wordmark sits on
  the title's first line. The header is ink (`#10173a`) on the lapis-black background, so it barely
  shows, but it is still there and clickable. Same shape as item 2 (S2 Bezel) and the S3 copy,
  which moved visitors' copy to y 86%.
- Options: a) fade the minimal header out over S5 t 0-0.25 and back in during S6 (S6 shows the full
  header from t 0.50 anyway); b) visitors' title lower (e.g. y 24%; check it against the rotor top
  ≈ 21.7% at p 0.8); c) header text switches to chalk in S5. STORYBOARD §7/§1.9: agree first.
- Done when: a visitor capture at p 0.75 and p 0.8 shows no header text over the title, in
  portrait and desktop.

## 10. S5 steel plates look flat

- Now (`a1835f3`, v2.6): `mainplate` and `bridges` are plain steel (`#cfd3d8`, roughness 0.45 /
  0.28) with S5's steel tone at 0.55, so in the dark they read as flat grey shapes.
- Proposal: a subtle perlage normal map on the mainplate (overlapping circular graining, ~1.5 mm
  spots) and Côtes de Genève stripes on the bridges (parallel waves, ~1.2 mm pitch), both as
  normal maps generated in `tools/assets/watch.js` like the rotor's côtes. Normal strength low
  (≈ 0.3) so they catch the rim lights without noise at phone size.
- Done when: at p 0.8 (`?record`, 1080x1920) both finishes are visible as a light pattern on the
  plates, with no moiré, and live fps over S5 doesn't drop.

## 11. Check the particle vortex visibly swirls in the recording

- Now: 9,000 points; angle = base + 0.12 rad/s × clock + 2.4 rad × S5 t. In the 30 s cut S5 lasts
  ≈ 5.4 s, so the vortex turns ≈ 3.05 rad (≈ 175°): about 0.56 rad/s, ≈ 14 mm/s at the densest
  radius (25 mm). Stills can't show whether that reads as a swirl or a drift.
- Check: watch S5 in the full 30 s recording (after S6), at phone size.
- If it only drifts: raise `radiansPerSection` 2.4 → 4 (≈ 0.86 rad/s in the cut) and/or
  `radiansPerSecond` 0.12 → 0.3; keep the rise at 6 mm/s so it still reads as dust, not a tornado.
- Done when: the swirl direction is obvious within ~1 s of S5 in the recording.

## 12. S5 counter maybe ~15% smaller

- Now: number 64 px CSS (192 px at 1080), weight 200, pyrite; unit line "vph · 4 Hz" 16 px.
- Proposal: number 54 px CSS (≈ -15%); the unit line stays 16 px (the body minimum). Check the
  counter block still sits clear of the movement and the bottom zone at p 0.8.
- Done when: at p 0.8 the counter reads as a supporting number, not a second headline.

## 13. Mainplate reads flat white while S6 reassembles

- Where: S6 t ≈ 0.13-0.28 (p 0.86-0.884, `captures/s6/1080x1920/p0.864.png`, `p0.876.png`). The light and
  the steel tone are back to S1 values by t 0.2, the head faces the camera dial-up, and the mainplate's
  dial side (screws and all) mirrors the top softbox until the dial covers it at t ≈ 0.3.
- Options: a) keep the steel tone at 0.55 until the dial lands (t 0.34) instead of t 0.2 (changes the
  user's "steel tone returns to 1 over t 0–0.2"); b) a few degrees more env rotation in t 0.1-0.3;
  c) leave it: it lasts about a second of the 30 s video.
- Done when: p 0.876 shows the mainplate with a visible gradient, and S6 t 0.2 still matches the brief.

## 14. S4 exploded view is small on short desktop screens

- From the live-site fixes (item E, optional, not done). The S4 camera keeps the vertical fov, so on
  a short, wide window (e.g. 1366x657, 980x535) the whole stack shares the height while most of the
  width is empty: at 1366x657 p 0.64 the stack is about x 44-56% wide
  (`captures/overlap/1366x657/`).
- Idea: on desktop only (aspect > 1), move the S4 hold camera closer by the ratio of free width,
  clamped so the stack still fits between y ≈ 9% and 91% and the labels stay clear of the header
  content (`node scripts/capture.mjs --only overlap` checks that). That is a §6 number for desktop:
  agree it first.
- Done when: at 1366x657 the stack is ≥ 1.25× its current height, every label still points at its
  part, and the overlap check passes at all four desktop sizes.

## 15. S4 "Crystal" label crosses the header wordmark (visitors, 360x640)

- Found by the live-site size checks (30 Nov 2026), outside the requested fixes. At 360x640 the
  label follows the crystal up as it explodes: p 0.54 label y 11.5-14.3%, x 13.6-26.9% vs the
  wordmark y 9.7-13.7%, x 5.6-27.0% (opacity 0.91). By p 0.56 it is clear (label top 15.1%), and
  through the hold (p 0.6-0.64) it stays below 14.7%. Desktop sizes pass the overlap check.
- Options: fade the minimal header during the S4 explode on portrait (like S5, B1), or start the
  label fade-in once the crystal is past y ≈ 15%.
- Done when: a 360x640 visitor sweep (51 steps) reports no text overlap.

## 16. Crystal reflections without a veil

- Since live-site fix A (30 Nov 2026) the crystal's faces draw nothing (opacity 0), because every
  tested glass softened or veiled the dial (1366x657 dial sharpness, crystal hidden = 1346): real
  transmission 18 (live) / 179 (full); clear glass opacity 0.1 → 385, 0.03 → 923; reflections-only
  additive glass (black body, clearcoat 1) → 16 (the whole softbox reflection washes over the dial).
- Idea: additive reflections-only glass with the environment turned right down for that material
  (`envMapIntensity` ≈ 0.05-0.1, no clearcoat) so only a thin highlight band shows. Measure: dial
  sharpness must stay ≥ 1200 at p 0.205 and the highlight must be visible at p 0 and 0.935.

## 17. Desktop DPR floor 1.5 costs frames on large windows

- Measured 30 Nov 2026 (headless, Intel HD 520, CPU at 100%), live autoplay over the whole page:
  1366x657 at DPR 1.5 → 57.7 fps; 1920x969 at DPR 1.5 → 36.9 fps (p95 49.9 ms); phone 360x640 @2 →
  57.8 fps.
- Option: keep the 1.5 floor up to a pixel budget (e.g. 1366 × 657 × 1.5² ≈ 2.0 MP) and lower the
  floor on bigger windows so the render stays within it (1920x969 → floor ≈ 1.03). The dial stays
  sharp now that the glass doesn't blur it. Your call: the 1.5 floor was a requirement.
- Done 30 Nov 2026: floor = clamp(√(2.02 MP ÷ window pixels), 1, 1.5), in 0.05 steps. Measured
  live (12 s autoplay, same busy machine, CPU at 100%): 1366x657 DPR 1.5 → 45.5 fps; 1920x969 DPR
  1.05 → 41.8 fps (92% of 1366x657, was 64% with the flat 1.5 floor); 1440x789 DPR 1.35 → 43.0 fps.

