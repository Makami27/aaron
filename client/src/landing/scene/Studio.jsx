// Reflections and the key light (§1.7). The environment is built from glowing panels, copied
// from the softboxes in hero/studio.js, so no HDR file is downloaded. S5 (§7) adds a warm and a
// cool rim light from behind. Every light always exists (intensity 0 when off): switching one on
// would change the light count and recompile every shader mid-scroll.
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { S1, S5 } from '../storyboard.js';

const DEG = Math.PI / 180;
const ROOM_COLOUR = '#3f444d';
const SOFTBOXES = [
  { position: [0, 8, 3], scale: [14, 7, 1], intensity: 5 },
  { position: [-5, 3, 10], scale: [9, 9, 1], intensity: 1.9 },
  { position: [-9, 0, 2], scale: [3, 10, 1], intensity: 6 },
  { position: [9, 1, 3], scale: [2, 10, 1], intensity: 4.5 },
  { position: [3, -8, 4], scale: [10, 4, 1], intensity: 1.8 },
  { position: [0, 2, -10], scale: [12, 8, 1], intensity: 2.5 },
];
const SHADOW_REACH = 36;

export function Studio({ rig, quality }) {
  const key = useRef(null);
  const warm = useRef(null);
  const cool = useRef(null);

  useFrame(({ scene }) => {
    scene.environmentIntensity = rig.light.envIntensity;
    scene.environmentRotation.set(0, rig.light.envRotationY * DEG, 0);
    if (key.current) {
      key.current.intensity = rig.light.key;
      key.current.position.copy(rig.light.keyPosition);
    }
    if (warm.current) warm.current.intensity = rig.light.warm;
    if (cool.current) cool.current.intensity = rig.light.cool;
  });

  return (
    <>
      <Environment resolution={512} frames={1}>
        <color attach="background" args={[ROOM_COLOUR]} />
        {SOFTBOXES.map((box, i) => (
          <Lightformer key={i} form="rect" target={[0, 0, 0]} {...box} />
        ))}
      </Environment>
      <directionalLight
        ref={key}
        position={S1.keyLight.position}
        intensity={S1.keyLight.intensity}
        castShadow
        shadow-mapSize={[quality.shadowMapSize, quality.shadowMapSize]}
        shadow-camera-left={-SHADOW_REACH}
        shadow-camera-right={SHADOW_REACH}
        shadow-camera-top={SHADOW_REACH}
        shadow-camera-bottom={-SHADOW_REACH}
        shadow-camera-near={40}
        shadow-camera-far={180}
        shadow-bias={-0.0006}
        shadow-normalBias={0.06}
      />
      {/* Rim lights: no shadows, aimed at the origin (the movement). */}
      <directionalLight
        ref={warm}
        color={S5.rimLights.warm.colour}
        position={S5.rimLights.warm.position}
        intensity={0}
      />
      <directionalLight
        ref={cool}
        color={S5.rimLights.cool.colour}
        position={S5.rimLights.cool.position}
        intensity={0}
      />
    </>
  );
}
