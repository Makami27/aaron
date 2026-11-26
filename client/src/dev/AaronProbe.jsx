// Put inside any <Canvas> to hand its camera, renderer and scene to window.__aaron.
// Renders nothing, and does nothing in a production build.
import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';

export function AaronProbe() {
  const { camera, gl, scene } = useThree();
  useEffect(() => {
    if (!import.meta.env.DEV || !window.__aaron) return;
    window.__aaron.register({ camera, renderer: gl, scene });
    return () => window.__aaron.unregister('camera', 'renderer', 'scene');
  }, [camera, gl, scene]);
  return null;
}
