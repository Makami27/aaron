// Runs inside headless Chrome: renders stills and exports the GLB. build.mjs calls window.studio.
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import {
  CAMERA,
  START_ANGLE,
  TILT,
  createKeyLight,
  createStudioEnvironment,
  enableShadows,
} from '../../client/src/hero/studio.js';
import { buildLandingWatch, buildWatch } from './watch.js';
import { paintStone } from './stones.js';

// The canvas used for dial printing needs the font under its plain name.
document.fonts.add(new FontFace('Commissioner', await fontSource(), { weight: '100 900' }));
await document.fonts.load('500 40px Commissioner');

async function fontSource() {
  const url = new URL(
    '../node_modules/@fontsource-variable/commissioner/files/commissioner-latin-flar-normal.woff2',
    import.meta.url,
  );
  return (await fetch(url)).arrayBuffer();
}

const SUPERSAMPLE = 2;

function render(model, { width, height, spin, tilt, distance, fov = CAMERA.fov, lift = 0 }) {
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
  });
  renderer.setSize(width * SUPERSAMPLE, height * SUPERSAMPLE, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const scene = new THREE.Scene();
  scene.environment = createStudioEnvironment(renderer);
  scene.add(createKeyLight());
  const turntable = new THREE.Group();
  turntable.rotation.set(tilt, spin, 0);
  turntable.add(model);
  enableShadows(model);
  scene.add(turntable);

  const camera = new THREE.PerspectiveCamera(fov, width / height, 5, CAMERA.far);
  camera.position.set(0, lift, distance);
  renderer.render(scene, camera);
  const url = renderer.domElement.toDataURL('image/png');
  renderer.dispose();
  renderer.forceContextLoss();
  return url;
}

const base64 = (buffer) => {
  let text = '';
  for (const byte of new Uint8Array(buffer)) text += String.fromCharCode(byte);
  return btoa(text);
};

window.studio = {
  poster(look, size) {
    return render(buildWatch({ ...look, stone: look.slug }), {
      width: size,
      height: size,
      spin: START_ANGLE,
      tilt: TILT,
      distance: CAMERA.distance,
    });
  },
  still(look, view) {
    return render(buildWatch({ ...look, stone: look.slug }), view);
  },
  disc(look, size) {
    return paintStone(look.slug, size).toDataURL('image/png');
  },
  async glb(look) {
    const model = buildWatch({ ...look, stone: look.slug });
    return base64(await new GLTFExporter().parseAsync(model, { binary: true }));
  },
  // The landing page's model (STORYBOARD §2): named parts, movement, caseback.
  async landingGlb(look) {
    const model = buildLandingWatch({ ...look, stone: look.slug });
    return base64(await new GLTFExporter().parseAsync(model, { binary: true }));
  },
};
document.title = 'ready';
