# AARON landing page: polish list

Small visual fixes found in review. They don't block the section they belong to (S2 was accepted at
`2121daf`); each needs its STORYBOARD number (if any) agreed before it is built, then a capture as
proof. Positions are % of the 360x640 @3x frame (x from the left, y from the top).

| # | Section, p | Mode | Problem | Status |
|---|---|---|---|---|
| 1 | S2 Finishing, p 0.25 | both | The crown face reads as a flat white disc (environment glare) | open |
| 2 | S2 Bezel stop, p ≈ 0.18-0.23 | visitors only | The header's "AARON" wordmark overlaps the bezel | open |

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
