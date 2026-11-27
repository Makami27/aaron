# AARON: rules for Claude

## Context
AARON is a full-stack watch store (React + Express + Postgres + Paystack test mode).
The landing page is being rebuilt as a scroll-driven 3D showcase for TikTok screen
recordings. Visual quality > page weight. Shop, product, cart, checkout and the
backend stay as they are: don't touch them unless asked.

## Source of truth
- STORYBOARD.md holds per-section numbers (scroll range, camera position/target, watch
  rotation, part offsets, lighting, background, easing, text behaviour).
  Implement the numbers exactly. Ask me rather than guessing spatial values.
- This page is meant to be motion-heavy. Ignore any "use motion sparingly" default.

## Versions
- Use only versions pinned in package.json (three, @react-three/fiber, @react-three/drei,
  @react-three/postprocessing, gsap, lenis). Read the .d.ts in node_modules before using
  an API you're unsure of. Never use @studio-freight/lenis or drei ScrollControls. No WebGPU/TSL.

## Architecture
- Fixed fullscreen <Canvas> behind normal DOM sections. Lenis + GSAP ScrollTrigger,
  one master timeline with a label per section.
- Lenis wiring: lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t*1000)); gsap.ticker.lagSmoothing(0).
- Animate by mutating refs inside useFrame/tweens. Never per-frame values in React state.
- The watch is built from separate named parts; animate those for the exploded view.

## Quality (allowed)
- HDR environment lighting, MeshPhysicalMaterial with transmission + clearcoat for the
  crystal, bloom/post-processing, soft shadows, particles, high-res textures.
- Branded loading screen, max ~3s. Precompile shaders during load.

## Recording format
- Primary viewport: 1080x1920 portrait (9:16). Design every section for it first;
  desktop second.
- Watch and headline centred. TikTok UI covers the top 8%, right 15% and bottom 20%
  (STORYBOARD §1.5, v2.3):
  - MUST stay outside those zones: all text, the dial face, price/CTA, and the focal detail
    of a macro shot (e.g. the crown at the S2 Bezel stop).
  - MAY pass through: strap, case/lug edges, top-zone crops of lugs.
  - scripts/capture.mjs checks this on every ?record portrait frame and fails the run on a
    violation. A failing zone check is a failing loop.
- Motion bold and slow enough to read on a phone. Every section must work as a still frame.
- Dev-only window.__aaron.autoplay(seconds): smooth scripted scroll for 60fps recording.

## Verification loop (run it yourself)
1. npm run build passes.
2. node scripts/capture.mjs → PNGs at progress 0, 0.1 … 1.0 at 1080x1920 (and 1440x900)
   + JSON (camera, part offsets, renderer.info). Read them.
3. capture.mjs must report "safe zones OK". Compare against STORYBOARD.md and /refs. Check for flicker, invisible or intersecting
   parts, bad framing, text overlap, anything in the TikTok UI zones.
4. Check fps with Chrome DevTools MCP; target smooth 60fps on a laptop.
Show me evidence (PNG paths, numbers). "Looks done" is not done.

## Working style
- One storyboard section per session. Commit after each passes the loop.
- Max 2 fix attempts on the same bug, then stop, explain, and suggest a reset.
- Red debug spheres/axes in dev for spatial work; remove before commit.
- Update interview/ docs with any real engineering decision.