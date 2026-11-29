// The watch: aaron-lapis-landing.glb, built by tools/assets/watch.js buildLandingWatch() with every
// part STORYBOARD.md §2 animates as a named group at its assembled position. Each frame this applies
// the rig: orientation + idle sway, the strap's world-space drop and fade (S4), every part's
// exploded offset and twist (S4), places the S4 labels on their parts, and in S5 sends the outer
// parts off screen and runs the movement (rotor, balance, wheels).
import { use, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { enableShadows } from '../../hero/studio.js';
import { sceneSeconds } from '../rig.js';
import { S1, S4, S5 } from '../storyboard.js';

export const MODEL_URL = '/models/aaron-lapis-landing.glb';
const DEG = Math.PI / 180;

// The parts STORYBOARD.md §2 names. `balance` and `jewels` are children of `bridges`.
const PART_NAMES = [
  'crystal',
  'bezel',
  'hands',
  'dial',
  'case',
  'mainplate',
  'gears',
  'bridges',
  'balance',
  'jewels',
  'rotor',
  'caseback',
];
const EXPLODING = Object.keys(S4.offsets);
const EXITING = [...S5.exit.up, ...S5.exit.down];

// Opaque materials for normal frames and transparent twins for a fade, per mesh (GLB materials are
// shared across parts, e.g. the buckle with the case), swapped while fading. Twins go into
// `warmUp` so the loader's shader precompile builds their programs too.
function fadeable(object, warmUp) {
  const meshes = [];
  object.traverse((mesh) => {
    if (!mesh.isMesh) return;
    // ?model=source keeps multi-material meshes (arrays); the GLB splits them into meshes.
    const clone = (material) =>
      Array.isArray(material) ? material.map((each) => each.clone()) : material.clone();
    const opaque = clone(mesh.material);
    const fading = clone(opaque);
    for (const material of [fading].flat()) material.transparent = true;
    mesh.material = opaque;
    meshes.push({ mesh, opaque, fading });
    const twin = new THREE.Mesh(mesh.geometry, fading);
    twin.castShadow = false;
    twin.receiveShadow = false;
    warmUp.add(twin);
  });
  return meshes;
}

function setOpacity(object, meshes, opacity) {
  object.visible = opacity > 0.001;
  for (const { mesh, opaque, fading } of meshes) {
    mesh.material = opacity < 1 ? fading : opaque;
    for (const material of [fading].flat()) material.opacity = opacity;
  }
}

// The crystal and caseback window are non-transmissive "clear" glass in every mode (live-site fix
// A, 30 Nov 2026). three.js draws whatever is behind a transmissive material into a separate render
// target and samples it back filtered, so the dial behind the sapphire was always soft: at 1366x657
// dial sharpness was 18 for live visitors (half-resolution target) and 179 at full quality, against
// 1346 / 1741 with the crystal hidden. A low-opacity veil softened it too (opacity 0.1: 385;
// 0.03: 923). So the crystal's two faces draw nothing (opacity 0: 1345, the same as no crystal),
// while its polished bevel and frosted edge stay as faint glass, so the exploded crystal in S4 still
// reads as a glass disc's rim. The transmission pass disappears, which is also cheaper.
const GLASS_PART_MESHES = ['crystalGlass', 'casebackWindow'];
const RIM_OPACITY = 0.1; // + 0.5 × roughness: the frosted edge reads more than the polished bevel

// The crystal's faces are the one material with a tinted, dimmed specular (watch.js:
// buildLandingCrystal); everything else transmissive there is its bevel or edge.
const isCrystalFace = (material) => material.specularIntensity < 0.5;

function clearGlass(material, meshName) {
  if (!material.transmission) return material;
  const isFace = meshName === 'crystalGlass' && isCrystalFace(material);
  const glass = new THREE.MeshPhysicalMaterial({
    color: material.color,
    metalness: 0,
    roughness: material.roughness,
    ior: material.ior,
    clearcoat: 1,
    clearcoatRoughness: material.roughness,
    transmission: 0,
    transparent: true,
    opacity: isFace ? 0 : Math.min(0.5, RIM_OPACITY + 0.5 * material.roughness),
    depthWrite: false,
  });
  glass.visible = !isFace;
  glass.name = `${material.name || 'glass'}-clear`;
  return glass;
}

export function withClearGlass(root) {
  for (const meshName of GLASS_PART_MESHES) {
    root.getObjectByName(meshName)?.traverse((node) => {
      if (!node.isMesh) return;
      node.material = Array.isArray(node.material)
        ? node.material.map((material) => clearGlass(material, meshName))
        : clearGlass(node.material, meshName);
    });
  }
  return root;
}

const prepare = (root, quality) =>
  namedWatch(quality?.glass === 'clear' ? withClearGlass(root) : root);

// Finds every part by name. Throws if one is missing, which the error boundary turns into the
// poster fallback.
export function namedWatch(root) {
  const find = (name) => {
    const node = root.getObjectByName(name);
    if (!node) throw new Error(`Watch model has no "${name}"`);
    return node;
  };
  const head = find('head');
  const strap = find('strap');
  const parts = Object.fromEntries(PART_NAMES.map((name) => [name, find(name)]));
  enableShadows(head);
  enableShadows(strap);
  // Glass casts no shadow. The GLB keeps a multi-material mesh as a group of meshes.
  for (const name of ['crystalGlass', 'casebackWindow']) {
    find(name).traverse((mesh) => (mesh.castShadow = false));
  }
  const assembledZ = Object.fromEntries(EXPLODING.map((name) => [name, parts[name].position.z]));

  // The strap fades in S4, the outer parts in S5. A shrunk group holds the transparent twins.
  const warmUp = new THREE.Group();
  warmUp.name = 'fadeWarmUp';
  warmUp.scale.setScalar(1e-4);
  const strapMeshes = fadeable(strap, warmUp);
  const exitMeshes = Object.fromEntries(
    EXITING.map((name) => [name, fadeable(parts[name], warmUp)]),
  );
  // S5 turns these about their own centres (local Z).
  const wheels = Object.keys(S5.gears).map((name) => ({ node: find(name), speed: S5.gears[name] }));
  // S5 tones the steel plates down (v2.6), on their own materials so nothing else changes.
  const steel = [];
  for (const name of ['mainplatePlate', 'bridgePlates']) {
    find(name).traverse((mesh) => {
      if (!mesh.isMesh) return;
      mesh.material = mesh.material.clone();
      steel.push({ material: mesh.material, colour: mesh.material.color.clone() });
    });
  }
  return { head, strap, parts, assembledZ, strapMeshes, exitMeshes, wheels, steel, warmUp };
}

// Dev only: ?model=source builds the landing watch from tools/assets/watch.js in the page instead
// of loading the GLB, to review model changes before exporting (STORYBOARD §0.1, answer 1).
const isSourceModel =
  import.meta.env.DEV && new URLSearchParams(window.location.search).get('model') === 'source';
let sourceModel = null;

function loadSourceModel() {
  sourceModel ??= (async () => {
    const [{ buildLandingWatch }, { collection }] = await Promise.all([
      import('../../../../tools/assets/watch.js'),
      import('../../../../tools/assets/collection.js'),
    ]);
    await document.fonts.load('500 40px Commissioner'); // the dial print is painted on a canvas
    const look = collection[0];
    return buildLandingWatch({ ...look, stone: look.slug, textureSize: 2048 });
  })();
  return sourceModel;
}

function SourceWatch(props) {
  const model = use(loadSourceModel());
  const watch = useMemo(() => prepare(model.clone(), props.quality), [model, props.quality]);
  return <WatchRig watch={watch} {...props} />;
}

function GlbWatch(props) {
  const { scene } = useGLTF(MODEL_URL);
  // Use a clone: useGLTF caches `scene`, and React re-runs this memo whenever a sibling suspends
  // (the 3D text does while its font loads), so the original must never be re-parented.
  const watch = useMemo(() => prepare(scene.clone(), props.quality), [scene, props.quality]);
  return <WatchRig watch={watch} {...props} />;
}

export function Watch(props) {
  return isSourceModel ? <SourceWatch {...props} /> : <GlbWatch {...props} />;
}

const sway = new THREE.Quaternion();
const swayEuler = new THREE.Euler();
const inverse = new THREE.Quaternion();
const point = new THREE.Vector3();
const exitOffset = new THREE.Vector3();
const wrapAngle = (angle) => angle - 2 * Math.PI * Math.round(angle / (2 * Math.PI));

// S4 labels (§6): text right edge at `right`, leader from `leaderFrom` (shares of the width) to the
// leftmost projected point of the part's rim circles; text y = the part's projected centre.
function placeLabels(labels, parts, rig, camera, size) {
  const isDesktop = size.width >= size.height;
  const right = (isDesktop ? S4.labelColumn.desktop : S4.labelColumn.portrait) * size.width;
  const leaderFrom = right + S4.labelColumn.gap * size.width;
  S4.labels.forEach((label, i) => {
    const node = labels.items[i];
    if (!node?.text) return;
    const { opacity, x } = rig.labels[i];
    node.text.style.opacity = String(opacity);
    node.line.style.opacity = String(opacity * S4.leaderOpacity);
    if (opacity <= 0) return;
    const part = parts[label.part];
    part.updateWorldMatrix(true, false);
    point.setFromMatrixPosition(part.matrixWorld).project(camera);
    const y = ((1 - point.y) / 2) * size.height;
    let rim = null;
    for (const [cx, cy, r] of label.rim) {
      for (let k = 0; k < 48; k++) {
        const angle = (k / 48) * Math.PI * 2;
        point.set(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r, 0);
        point.applyMatrix4(part.matrixWorld).project(camera);
        const px = ((point.x + 1) / 2) * size.width;
        if (!rim || px < rim.x) rim = { x: px, y: ((1 - point.y) / 2) * size.height };
      }
    }
    node.text.style.transform = `translate(${right + x}px, ${y}px) translate(-100%, -50%)`;
    node.line.setAttribute('x1', String(leaderFrom));
    node.line.setAttribute('y1', String(y));
    node.line.setAttribute('x2', String(rim.x));
    node.line.setAttribute('y2', String(rim.y));
  });
}

function WatchRig({ watch, rig, motionScale, labels }) {
  const root = useRef(null);
  // S5 rotor and wheel angles from the clock: integrated, because their speed eases in (§7) and
  // speed × clock would whip round as it does. Frozen captures add nothing; record.mjs steps the
  // frozen clock frame by frame, so a recording is still the same every run.
  const spin = useRef({ seconds: null, motion: 0, rotor: 0, wheels: [0, 0, 0] });

  useEffect(() => {
    const { head, strap, parts } = watch;
    const crown = parts.case.getObjectByName('crown');
    window.__aaron?.register({ parts: { watchRoot: root.current, head, strap, ...parts, crown } });
  }, [watch]);

  useFrame(({ camera, size }) => {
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

    // §1.1: the strap offset is world space ("y -140" is straight down on screen).
    inverse.copy(root.current.quaternion).invert();
    watch.strap.position.copy(rig.strap.offset).applyQuaternion(inverse);
    setOpacity(watch.strap, watch.strapMeshes, rig.strap.opacity);

    for (const name of EXPLODING) {
      const part = watch.parts[name];
      part.position.set(0, 0, watch.assembledZ[name] + rig.explode[name].z);
      part.rotation.z = rig.explode[name].twist * DEG;
    }

    // S5: the outer parts leave straight up / down on screen (world space, as the strap), from
    // their S4 offsets to ±`to` mm, and fade. S6 brings each one home (`land` 0 → 1), opaque from
    // the moment it starts, while it is still off-frame.
    const { exit } = rig;
    for (const name of EXITING) {
      const part = watch.parts[name];
      const home = rig.land[name];
      setOpacity(part, watch.exitMeshes[name], home > 0 ? 1 : exit.opacity);
      const u = exit.u * (1 - home);
      if (u <= 0) continue;
      const direction = S5.exit.up.includes(name) ? 1 : -1;
      const distance = direction * S5.exit.to - rig.explode[name].z;
      exitOffset.set(0, distance * u, 0).applyQuaternion(inverse);
      part.position.add(exitOffset);
    }

    for (const { material, colour } of watch.steel) {
      material.color.copy(colour).multiplyScalar(rig.light.steel);
    }

    // S5 motion: rotor and wheel speeds and the balance amplitude ease in with `motion`.
    // Scrolling back towards S4, the clock-driven angles unwind with `motion` (wrapped to ±π first,
    // which no part shows), so S4's hold is the same however the visitor got there.
    const motion = rig.movement.motion * motionScale;
    const clock = spin.current;
    const step = clock.seconds === null ? 0 : Math.min(0.1, Math.max(0, seconds - clock.seconds));
    const unwind = motion < clock.motion ? motion / clock.motion : 1;
    clock.seconds = seconds;
    clock.motion = motion;
    const turn = (angle, speed) => wrapAngle(angle) * unwind + speed * motion * step;
    clock.rotor = turn(clock.rotor, S5.rotor.radiansPerSecond);
    watch.parts.rotor.rotation.z += clock.rotor + rig.movement.rotorScroll;
    watch.wheels.forEach((wheel, i) => {
      clock.wheels[i] = turn(clock.wheels[i], wheel.speed);
      wheel.node.rotation.z = clock.wheels[i];
    });
    const { balance } = S5;
    watch.parts.balance.rotation.z =
      balance.degrees * DEG * motion * Math.sin(2 * Math.PI * balance.hz * seconds);

    if (labels) placeLabels(labels, watch.parts, rig, camera, size);
  });

  return (
    <group ref={root} name="watchRoot">
      <primitive object={watch.head} />
      <primitive object={watch.strap} />
      <primitive object={watch.warmUp} />
    </group>
  );
}

useGLTF.preload(MODEL_URL);
