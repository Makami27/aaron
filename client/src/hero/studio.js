// The photo studio: camera, lights and reflections. Used by the live 3D hero AND by the script that
// renders the poster, so the poster and the first 3D frame line up exactly.
import * as THREE from 'three';

export const CAMERA = { fov: 24, distance: 190, near: 50, far: 400 };
export const START_ANGLE = -0.42;
export const TILT = 0.16;

const SOFTBOXES = [
  // Big overhead softbox: the long clean highlight on the case.
  { position: [0, 8, 3], size: [14, 7], intensity: 5 },
  // Wide panel behind the camera: what the flat metal faces reflect.
  { position: [-5, 3, 10], size: [9, 9], intensity: 1.9 },
  // Left and right strips: bright edges on the lugs.
  { position: [-9, 0, 2], size: [3, 10], intensity: 6 },
  { position: [9, 1, 3], size: [2, 10], intensity: 4.5 },
  // Low fill and back rim.
  { position: [3, -8, 4], size: [10, 4], intensity: 1.8 },
  { position: [0, 2, -10], size: [12, 8], intensity: 2.5 },
];

// Builds reflections from glowing panels in a dim room, so no HDR file has to be downloaded.
export function createStudioEnvironment(renderer) {
  const room = new THREE.Scene();
  room.background = new THREE.Color(0x3f444d);
  for (const { position, size, intensity } of SOFTBOXES) {
    const material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    material.color.setScalar(intensity);
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(...size), material);
    panel.position.set(...position);
    panel.lookAt(0, 0, 0);
    room.add(panel);
  }
  const generator = new THREE.PMREMGenerator(renderer);
  const environment = generator.fromScene(room, 0.02).texture;
  generator.dispose();
  return environment;
}

// One key light, so the hands throw a small shadow on the dial.
export function createKeyLight() {
  const light = new THREE.DirectionalLight(0xffffff, 1.1);
  light.position.set(-35, 60, 90);
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  const reach = 36;
  Object.assign(light.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach });
  Object.assign(light.shadow.camera, { near: 40, far: 180 });
  light.shadow.bias = -0.0006;
  light.shadow.normalBias = 0.06;
  return light;
}

export function enableShadows(model) {
  model.traverse((part) => {
    if (!part.isMesh) return;
    const isGlass = part.material.transparent;
    part.castShadow = !isGlass;
    part.receiveShadow = !isGlass;
  });
}
