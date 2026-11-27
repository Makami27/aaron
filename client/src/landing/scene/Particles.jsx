// S5's pyrite vortex (STORYBOARD.md §7): 9,000 points circling the world Y axis through the
// movement and rising slowly, additive, no depth writes. Everything moves in the vertex shader
// from three uniforms (angle, rise, opacity), so a frame costs one draw call and no CPU work per
// point. Angle and rise come from the scene clock (§1.4) plus the scroll, so a frozen clock gives
// the same frame every time.
import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { sceneSeconds } from '../rig.js';
import { S5 } from '../storyboard.js';

const SETTINGS = S5.particles;

// A small seeded generator, so the vortex is the same on every load (captures compare frames).
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Beta(2, b) on 0-1, whose mode is 1 / b: radii are densest at `peak` and thin out to `radius[1]`.
function betaTwo(random, b) {
  const gamma = (k) => {
    let sum = 0;
    for (let i = 0; i < k; i++) sum -= Math.log(1 - random());
    return sum;
  };
  const x = gamma(2);
  return x / (x + gamma(b));
}

function buildGeometry() {
  const random = mulberry32(SETTINGS.seed);
  const { count, radius, peak, height, size } = SETTINGS;
  const [rMin, rMax] = radius;
  const b = (rMax - rMin) / (peak - rMin); // mode of Beta(2, b) = 1 / b
  const angles = new Float32Array(count);
  const radii = new Float32Array(count);
  const heights = new Float32Array(count);
  const sizes = new Float32Array(count);
  const colours = new Float32Array(count * 3);
  const palette = SETTINGS.colours.map(([hex, share]) => ({ colour: new THREE.Color(hex), share }));
  for (let i = 0; i < count; i++) {
    angles[i] = random() * Math.PI * 2;
    radii[i] = rMin + (rMax - rMin) * betaTwo(random, b);
    heights[i] = height[0] + (height[1] - height[0]) * random();
    sizes[i] = size[0] + (size[1] - size[0]) * random();
    let pick = random();
    const { colour } = palette.find(({ share }) => (pick -= share) < 0) ?? palette[0];
    colour.toArray(colours, i * 3);
  }
  const geometry = new THREE.BufferGeometry();
  // `position` is unused (the shader places every point) but three needs it to count vertices.
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute('angle', new THREE.BufferAttribute(angles, 1));
  geometry.setAttribute('radius', new THREE.BufferAttribute(radii, 1));
  geometry.setAttribute('height', new THREE.BufferAttribute(heights, 1));
  geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute('colour', new THREE.BufferAttribute(colours, 3));
  return geometry;
}

const vertexShader = /* glsl */ `
  attribute float angle;
  attribute float radius;
  attribute float height;
  attribute float size;
  attribute vec3 colour;
  uniform float uAngle;
  uniform float uRise;
  uniform float uBottom;
  uniform float uSpan;
  uniform float uPixels; // device px per CSS px × the size reference distance
  varying vec3 vColour;
  varying float vEdge;
  void main() {
    float a = angle + uAngle;
    float y = uBottom + mod(height - uBottom + uRise, uSpan);
    vec4 view = modelViewMatrix * vec4(radius * cos(a), y, radius * sin(a), 1.0);
    gl_Position = projectionMatrix * view;
    gl_PointSize = size * uPixels / -view.z;
    // Fade near the wrap so no point pops in or out.
    float fromEdge = min(y - uBottom, uBottom + uSpan - y);
    vEdge = smoothstep(0.0, 10.0, fromEdge);
    vColour = colour;
  }
`;

const fragmentShader = /* glsl */ `
  uniform float uOpacity;
  varying vec3 vColour;
  varying float vEdge;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float alpha = (1.0 - smoothstep(0.25, 0.5, d)) * uOpacity * vEdge;
    // Alpha 0: the glow adds light without hiding the background, which BackgroundEffect
    // composites wherever the scene is transparent (studio × (1 - a) + colour).
    gl_FragColor = vec4(vColour * alpha, 0.0);
  }
`;

export function Particles({ rig, motionScale }) {
  const geometry = useMemo(buildGeometry, []);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms: {
          uAngle: { value: 0 },
          uRise: { value: 0 },
          uBottom: { value: SETTINGS.height[0] },
          uSpan: { value: SETTINGS.height[1] - SETTINGS.height[0] },
          uPixels: { value: 1 },
          uOpacity: { value: 0 },
        },
        // Colour is premultiplied in the shader and added: ONE, ONE.
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneFactor,
        transparent: true,
        depthWrite: false,
      }),
    [],
  );

  useFrame(({ gl }) => {
    const { opacity, spin } = rig.particles;
    // Outside S5 nothing is drawn (draw range 0; three skips the call). The object stays visible so
    // the loader's shader precompile includes it.
    const isShown = opacity > 0.001;
    geometry.setDrawRange(0, isShown ? SETTINGS.count : 0);
    if (!isShown) return;
    const seconds = sceneSeconds(rig.startedAt) * motionScale;
    const { uniforms } = material;
    uniforms.uAngle.value = SETTINGS.radiansPerSecond * seconds + spin;
    uniforms.uRise.value = SETTINGS.risePerSecond * seconds;
    uniforms.uPixels.value = gl.getPixelRatio() * SETTINGS.sizeDistance;
    uniforms.uOpacity.value = opacity;
  });

  return <points name="particles" geometry={geometry} material={material} frustumCulled={false} />;
}
