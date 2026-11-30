// The fixed full-screen canvas behind the landing page's DOM. Loaded lazily (it pulls in three.js).
import { Suspense, useCallback, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import { AaronProbe } from '../../dev/AaronProbe.jsx';
import { FOV, S1 } from '../storyboard.js';
import { Effects } from './Effects.jsx';
import { HeroWords } from './HeroWords.jsx';
import { Particles } from './Particles.jsx';
import { ProgressRing } from './ProgressRing.jsx';
import { Studio } from './Studio.jsx';
import { VerticalWord } from './VerticalWord.jsx';
import { Watch } from './Watch.jsx';

function CameraRig({ rig }) {
  useFrame(({ camera }) => {
    camera.position.copy(rig.camera.position);
    camera.lookAt(rig.camera.target);
  });
  useEffect(() => {
    window.__aaron?.register({ target: () => rig.camera.target });
  }, [rig]);
  return null;
}

// Mounts once everything inside the Suspense boundary has loaded: compiles every shader, waits for
// one real frame, then reports ready (§10: "precompile shaders during load").
function WhenCompiled({ onReady }) {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    let isCancelled = false;
    gl.compileAsync(scene, camera)
      .catch(() => {})
      .then(() => requestAnimationFrame(() => !isCancelled && onReady()));
    return () => {
      isCancelled = true;
    };
  }, [gl, scene, camera, onReady]);
  return null;
}

// Live visitors only (§1.10): drei's PerformanceMonitor watches the frame rate and moves the
// device pixel ratio up or down within the profile's range.
// Desktop (a mouse and a wide window) keeps a floor so the watch and its dial stay crisp even on a
// 1x screen: `desktopMin`, lowered on big windows so the frame stays within `desktopPixelBudget`
// render pixels, and never below 1. Phones keep the full adaptive range.
const isDesktop = () =>
  window.matchMedia('(pointer: fine)').matches && window.innerWidth >= window.innerHeight;

export function desktopDprFloor(dpr, width, height) {
  const withinBudget = Math.sqrt(dpr.desktopPixelBudget / (width * height));
  return Math.min(dpr.desktopMin, Math.max(1, Math.round(withinBudget * 20) / 20));
}

function liveDprRange(quality) {
  const floor = isDesktop()
    ? desktopDprFloor(quality.dpr, window.innerWidth, window.innerHeight)
    : quality.dpr.min;
  const max = Math.max(floor, Math.min(quality.dpr.max, window.devicePixelRatio));
  const min = Math.min(floor, max);
  return { min, max, start: min + (max - min) * quality.dpr.start };
}

function AdaptiveResolution({ quality }) {
  const setDpr = useThree((state) => state.setDpr);
  const range = liveDprRange(quality);
  const handleChange = useCallback(
    ({ factor }) => setDpr(Math.round((range.min + (range.max - range.min) * factor) * 20) / 20),
    [setDpr, range.min, range.max],
  );
  return (
    <PerformanceMonitor
      factor={quality.dpr.start}
      onChange={handleChange}
      onFallback={() => setDpr(range.min)}
    />
  );
}

// `quality` is QUALITY.full (?record, recording, captures) or QUALITY.live (visitors).
export default function LandingCanvas({ rig, quality, motionScale, labels, onReady }) {
  const dpr = quality.adaptive ? liveDprRange(quality).start : window.devicePixelRatio;
  return (
    <Canvas
      className="landing-canvas"
      flat
      shadows="percentage"
      dpr={dpr}
      gl={{ antialias: false, powerPreference: 'high-performance' }}
      camera={{ fov: FOV, near: 10, far: 2000, position: S1.start.cameraPosition }}
      onCreated={({ gl }) => {
        gl.setClearColor(0x000000, 0);
        gl.transmissionResolutionScale = quality.transmissionResolutionScale;
      }}
      aria-hidden="true"
    >
      {import.meta.env.DEV && <AaronProbe />}
      {quality.adaptive && <AdaptiveResolution quality={quality} />}
      <CameraRig rig={rig} />
      <Suspense fallback={null}>
        <Studio rig={rig} quality={quality} />
        <Watch rig={rig} motionScale={motionScale} labels={labels} quality={quality} />
        <HeroWords rig={rig} skipIntro={motionScale === 0} />
        <VerticalWord rig={rig} />
        <ProgressRing rig={rig} />
        <Particles rig={rig} motionScale={motionScale} />
        <Effects rig={rig} quality={quality} />
        <WhenCompiled onReady={onReady} />
      </Suspense>
    </Canvas>
  );
}
