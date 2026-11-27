// The watch: aaron-lapis-landing.glb, built by tools/assets/watch.js buildLandingWatch() with every
// part STORYBOARD.md §2 animates as a named group at its assembled position. Each frame this applies
// the rig: orientation + idle sway, the strap's world-space drop and fade (S4), every part's
// exploded offset and twist (S4), and places the S4 labels on their parts.
import { use, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { enableShadows } from '../../hero/studio.js';
import { sceneSeconds } from '../rig.js';
import { S1, S4 } from '../storyboard.js';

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

  // The strap fades in S4. Its materials are shared with the head in the GLB (the buckle with the
  // case), so it gets its own: opaque ones for S1-S3 and transparent twins for the fade, swapped
  // while it fades (no shader is compiled mid-scroll: see `warmUp`).
  const strapMeshes = [];
  strap.traverse((mesh) => {
    if (!mesh.isMesh) return;
    const opaque = mesh.material.clone();
    const fading = opaque.clone();
    fading.transparent = true;
    mesh.material = opaque;
    strapMeshes.push({ mesh, opaque, fading });
  });
  // A copy of the strap in its transparent materials, shrunk to nothing, so the loader's shader
  // precompile (LandingCanvas WhenCompiled) builds those programs too.
  const warmUp = new THREE.Group();
  warmUp.name = 'strapWarmUp';
  for (const { mesh, fading } of strapMeshes) {
    const twin = new THREE.Mesh(mesh.geometry, fading);
    twin.castShadow = false;
    twin.receiveShadow = false;
    warmUp.add(twin);
  }
  warmUp.scale.setScalar(1e-4);
  return { head, strap, parts, assembledZ, strapMeshes, warmUp };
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
  const watch = useMemo(() => namedWatch(model.clone()), [model]);
  return <WatchRig watch={watch} {...props} />;
}

function GlbWatch(props) {
  const { scene } = useGLTF(MODEL_URL);
  // Use a clone: useGLTF caches `scene`, and React re-runs this memo whenever a sibling suspends
  // (the 3D text does while its font loads), so the original must never be re-parented.
  const watch = useMemo(() => namedWatch(scene.clone()), [scene]);
  return <WatchRig watch={watch} {...props} />;
}

export function Watch(props) {
  return isSourceModel ? <SourceWatch {...props} /> : <GlbWatch {...props} />;
}

const sway = new THREE.Quaternion();
const swayEuler = new THREE.Euler();
const inverse = new THREE.Quaternion();
const point = new THREE.Vector3();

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
    const { opacity } = rig.strap;
    watch.strap.visible = opacity > 0.001;
    for (const { mesh, opaque, fading } of watch.strapMeshes) {
      mesh.material = opacity < 1 ? fading : opaque;
      fading.opacity = opacity;
    }

    for (const name of EXPLODING) {
      const part = watch.parts[name];
      part.position.z = watch.assembledZ[name] + rig.explode[name].z;
      part.rotation.z = rig.explode[name].twist * DEG;
    }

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
