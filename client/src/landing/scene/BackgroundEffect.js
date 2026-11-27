// The studio background, drawn as the first effect in the composer: wherever the scene left the
// frame transparent, it shows a radial gradient. Doing it here, not as a mesh in the scene, means:
//  - bloom never sees it (bloom reads the raw scene), so a white studio doesn't glow;
//  - it goes through the same tone mapping, grain and vignette as the watch;
//  - edges stay antialiased, because the scene is premultiplied by its own alpha.
import * as THREE from 'three';
import { BlendFunction, Effect } from 'postprocessing';

const fragmentShader = /* glsl */ `
uniform vec3 inner;
uniform vec3 outer;
uniform vec2 centre;     // screen share, y from the top
uniform float radius;    // share of the viewport height
uniform float aspect;
uniform vec3 lineColour;
uniform float crosshair; // opacity of the 1 px lines through crosshairCentre
uniform vec2 crosshairCentre; // screen share, y from the top
uniform vec2 resolution;

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec2 middle = vec2(centre.x, 1.0 - centre.y);
  vec2 offset = (uv - middle) * vec2(aspect, 1.0);
  float t = clamp(length(offset) / radius, 0.0, 1.0);
  vec3 studio = mix(inner, outer, t * t * (3.0 - 2.0 * t));

  vec2 crossPoint = vec2(crosshairCentre.x, 1.0 - crosshairCentre.y);
  vec2 pixels = abs(uv - crossPoint) * resolution;
  float line = (1.0 - step(0.5, min(pixels.x, pixels.y))) * crosshair;
  studio = mix(studio, lineColour, line);

  outputColor = vec4(studio * (1.0 - inputColor.a) + inputColor.rgb, 1.0);
}
`;

export class BackgroundEffect extends Effect {
  constructor() {
    super('BackgroundEffect', fragmentShader, {
      blendFunction: BlendFunction.SRC,
      uniforms: new Map([
        ['inner', new THREE.Uniform(new THREE.Color())],
        ['outer', new THREE.Uniform(new THREE.Color())],
        ['centre', new THREE.Uniform(new THREE.Vector2(0.5, 0.5))],
        ['radius', new THREE.Uniform(0.75)],
        ['aspect', new THREE.Uniform(1)],
        ['lineColour', new THREE.Uniform(new THREE.Color())],
        ['crosshair', new THREE.Uniform(0)],
        ['crosshairCentre', new THREE.Uniform(new THREE.Vector2(0.5, 0.5))],
        ['resolution', new THREE.Uniform(new THREE.Vector2(1, 1))],
      ]),
    });
  }

  setSize(width, height) {
    this.uniforms.get('aspect').value = width / height;
    this.uniforms.get('resolution').value.set(width, height);
  }
}
