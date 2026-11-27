# AARON landing page: polish list

Small visual fixes found in review. They don't block the section they belong to (S2, S3 and S4 were accepted at
`2121daf`, `709f375` and `a3df3ca`); each needs its STORYBOARD number (if any) agreed before it is built, then a capture as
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
| 8 | S5, p ≈ 0.71-0.84 | visitors only | Spec line sits on the counter's unit line | open |
| 9 | S5, p ≈ 0.70-0.84 | visitors only | Header wordmark overlaps the S5 title | open |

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
