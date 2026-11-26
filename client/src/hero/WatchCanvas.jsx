// The live 3D watch. This file pulls in three.js, so nothing may import it except lazily.
import { Suspense, useEffect, useRef } from 'react';
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { AaronProbe } from '../dev/AaronProbe.jsx';
import {
  CAMERA,
  START_ANGLE,
  TILT,
  createKeyLight,
  createStudioEnvironment,
  enableShadows,
} from './studio.js';

const MODEL_URL = '/models/aaron-lapis.glb';
const RADIANS_PER_SECOND = 0.32;
// The watch turns slowly while its face is visible and quicker round the back.
const FACE_SLOWDOWN = 0.6;
// After a hidden tab or a slow frame, don't let the watch jump.
const LONGEST_STEP_SECONDS = 0.1;

const useMeshopt = (loader) => loader.setMeshoptDecoder(MeshoptDecoder);

function Studio() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const environment = createStudioEnvironment(gl);
    const light = createKeyLight();
    scene.environment = environment;
    scene.add(light);
    return () => {
      scene.environment = null;
      scene.remove(light);
      environment.dispose();
    };
  }, [gl, scene]);
  return null;
}

function Watch({ isPaused, onReady }) {
  const model = useLoader(GLTFLoader, MODEL_URL, useMeshopt).scene;
  const turntable = useRef(null);
  const hasReported = useRef(false);

  useEffect(() => enableShadows(model), [model]);

  useFrame((_, seconds) => {
    if (!hasReported.current) {
      hasReported.current = true;
      onReady();
    }
    if (isPaused) return;
    const { rotation } = turntable.current;
    const speed = RADIANS_PER_SECOND * (1 - FACE_SLOWDOWN * Math.cos(rotation.y));
    rotation.y += speed * Math.min(seconds, LONGEST_STEP_SECONDS);
  });

  return (
    <group ref={turntable} rotation={[TILT, START_ANGLE, 0]}>
      <primitive object={model} />
    </group>
  );
}

export default function WatchCanvas({ isPaused, isOnScreen, onReady }) {
  return (
    <Canvas
      shadows="percentage"
      dpr={[1, 2]}
      frameloop={isOnScreen ? 'always' : 'never'}
      camera={{
        fov: CAMERA.fov,
        near: CAMERA.near,
        far: CAMERA.far,
        position: [0, 0, CAMERA.distance],
      }}
      aria-hidden="true"
    >
      {import.meta.env.DEV && <AaronProbe />}
      <Suspense fallback={null}>
        <Studio />
        <Watch isPaused={isPaused} onReady={onReady} />
      </Suspense>
    </Canvas>
  );
}
