// The watch, split into the named parts STORYBOARD.md §2 animates. Until the new GLB with a
// movement exists, this splits today's aaron-lapis.glb, whose nodes are unnamed but always in the
// order tools/assets/watch.js adds them.
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { enableShadows } from '../../hero/studio.js';
import { sceneSeconds } from '../rig.js';
import { S1 } from '../storyboard.js';

export const MODEL_URL = '/models/aaron-lapis.glb';
const DEG = Math.PI / 180;
// Order of buildWatch()'s children in tools/assets/watch.js.
const BUILD_ORDER = [
  'caseGroup',
  'lugs',
  'crown',
  'dial',
  'markers',
  'hands',
  'strap',
  'stitches',
  'buckle',
  'crystal',
];

function sapphire() {
  return new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 0,
    roughness: 0.02,
    transmission: 1,
    thickness: 1.2,
    ior: 1.77,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    specularIntensity: 1,
  });
}

function group(name, children) {
  const result = new THREE.Group();
  result.name = name;
  result.add(...children);
  return result;
}

// Returns { head, strap, parts } with every part named. Throws if the GLB isn't laid out as expected,
// which the error boundary turns into the poster fallback.
export function splitWatch(gltfScene) {
  // The group buildWatch() filled is the one node with exactly these ten children. It carries the
  // old z = 17 turning offset, which we drop by re-parenting its children.
  let built = null;
  gltfScene.traverse((node) => {
    if (!built && node.children.length === BUILD_ORDER.length) built = node;
  });
  if (built?.children.length !== BUILD_ORDER.length) {
    throw new Error(`Unexpected watch GLB layout: ${built?.children.length} parts`);
  }
  const node = Object.fromEntries(BUILD_ORDER.map((name, i) => [name, built.children[i]]));
  const [middle, bezelRing, rehaut, floor] = [...node.caseGroup.children];

  node.crystal.material = sapphire();
  node.crown.name = 'crown'; // measured on its own: the focal detail at the Bezel stop
  const parts = {
    crystal: group('crystal', [node.crystal]),
    bezel: group('bezel', [bezelRing, rehaut]),
    hands: group('hands', [node.hands]),
    dial: group('dial', [node.dial, node.markers]),
    case: group('case', [middle, floor, node.lugs, node.crown]),
  };
  const head = group('head', Object.values(parts));
  const strap = group('strap', [node.strap, node.stitches, node.buckle]);
  enableShadows(head);
  enableShadows(strap);
  node.crystal.castShadow = false;
  return { head, strap, parts };
}

const sway = new THREE.Quaternion();
const swayEuler = new THREE.Euler();

export function Watch({ rig, motionScale }) {
  const { scene } = useGLTF(MODEL_URL);
  // Split a clone: useGLTF caches `scene`, and React re-runs this memo whenever a sibling suspends
  // (the 3D text does while its font loads), so the original must never be re-parented.
  const watch = useMemo(() => splitWatch(scene.clone()), [scene]);
  const root = useRef(null);

  useEffect(() => {
    const { head, strap, parts } = watch;
    const crown = parts.case.getObjectByName('crown');
    window.__aaron?.register({ parts: { watchRoot: root.current, head, strap, ...parts, crown } });
  }, [watch]);

  useFrame(() => {
    const seconds = sceneSeconds(rig.startedAt);
    const weight = rig.watch.idleWeight * motionScale;
    const { idle } = S1;
    // Sway about the world axes, layered on the scroll-driven orientation (§3).
    swayEuler.set(
      idle.pitchDegrees * DEG * weight * Math.sin((2 * Math.PI * seconds) / idle.pitchPeriod),
      idle.yawDegrees * DEG * weight * Math.sin((2 * Math.PI * seconds) / idle.yawPeriod),
      0,
      'XYZ',
    );
    sway.setFromEuler(swayEuler);
    root.current.quaternion.multiplyQuaternions(sway, rig.watch.quaternion);
    root.current.position.copy(rig.watch.position);
    watch.strap.position.copy(rig.strap.offset);
  });

  return (
    <group ref={root} name="watchRoot">
      <primitive object={watch.head} />
      <primitive object={watch.strap} />
    </group>
  );
}

useGLTF.preload(MODEL_URL);
