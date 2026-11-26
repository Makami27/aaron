// The composer tone-maps the whole frame with ACES Filmic (three's version). That would turn the
// chalk studio grey and shift the brand blue. For flat colours that must look exact (background,
// 3D type), we feed the scene the colour that ACES maps back to the brand colour.
//
// three's ACES is: OUTPUT · fit(INPUT · colour · exposure / 0.6), where fit is a per-channel
// rational curve. Both matrices invert, and fit inverts with the quadratic formula, so the
// inverse is exact (up to the final clamp).
import * as THREE from 'three';

// Row-major (the GLSL source stores the transposes).
const INPUT = new THREE.Matrix3().set(
  0.59719,
  0.35458,
  0.04823,
  0.076,
  0.90834,
  0.01566,
  0.0284,
  0.13383,
  0.83777,
);
const OUTPUT = new THREE.Matrix3().set(
  1.60475,
  -0.53108,
  -0.07367,
  -0.10208,
  1.10813,
  -0.00605,
  -0.00327,
  -0.07276,
  1.07602,
);
const INPUT_INVERSE = INPUT.clone().invert();
const OUTPUT_INVERSE = OUTPUT.clone().invert();
// fit(v) = (v² + A·v − B) / (C·v² + D·v + E)
const [A, B, C, D, E] = [0.0245786, 0.000090537, 0.983729, 0.432951, 0.238081];
const FIT_CEILING = 1 / C - 1e-4; // fit never reaches 1/C

const fit = (v) => (v * (v + A) - B) / (v * (C * v + D) + E);

function fitInverse(u) {
  const y = Math.min(Math.max(u, 0), FIT_CEILING);
  // (1 − C·y)·v² + (A − D·y)·v − (B + E·y) = 0, positive root
  const a = 1 - C * y;
  const b = A - D * y;
  const c = -(B + E * y);
  return (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a);
}

export function acesFilmic(linear, exposure) {
  const v = new THREE.Vector3(...linear).multiplyScalar(exposure / 0.6).applyMatrix3(INPUT);
  v.set(fit(v.x), fit(v.y), fit(v.z)).applyMatrix3(OUTPUT);
  return v.toArray().map((c) => Math.min(1, Math.max(0, c)));
}

export function inverseAcesFilmic(target, exposure) {
  const u = new THREE.Vector3(...target).applyMatrix3(OUTPUT_INVERSE);
  u.set(fitInverse(u.x), fitInverse(u.y), fitInverse(u.z)).applyMatrix3(INPUT_INVERSE);
  return u
    .multiplyScalar(0.6 / exposure)
    .toArray()
    .map((c) => Math.max(0, c));
}

// `display` is how the colour should appear on screen (sRGB hex or THREE.Color in working
// space). Writes the pre-tone-mapping colour into `out`.
export function toSceneColour(display, exposure, out = new THREE.Color()) {
  const colour = display instanceof THREE.Color ? display : new THREE.Color(display);
  const [r, g, b] = inverseAcesFilmic([colour.r, colour.g, colour.b], exposure);
  return out.setRGB(r, g, b);
}
