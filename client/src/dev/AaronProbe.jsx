// Put inside any <Canvas> to hand its camera, renderer and scene to window.__aaron.
// Renders nothing, and does nothing in a production build.
import { useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';

export function AaronProbe() {
  const { camera, gl, scene } = useThree();

  useEffect(() => {
    if (!import.meta.env.DEV || !window.__aaron) return;
    // A post-processing composer renders several passes per frame, and three resets its counters
    // on each one. Count the whole frame instead: reset once, before anything renders.
    gl.info.autoReset = false;
    window.__aaron.register({ camera, renderer: gl, scene });
    return () => {
      gl.info.autoReset = true;
      window.__aaron.unregister('camera', 'renderer', 'scene');
    };
  }, [camera, gl, scene]);

  useFrame(() => {
    if (import.meta.env.DEV) gl.info.reset();
  }, -1000);

  return null;
}
