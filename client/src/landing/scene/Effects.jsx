// Post-processing chain (§1.7): studio background → bloom → ACES tone mapping → vignette → grain.
// Bloom stays ≤ 0.25 except in S5, which turns it up to 1.1 (threshold 0.55, radius 0.75).
// Every value is read from the rig each frame.
import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Bloom, EffectComposer, Noise, ToneMapping, Vignette } from '@react-three/postprocessing';
import { BlendFunction, ToneMappingMode } from 'postprocessing';
import { COLOURS, NOISE_OPACITY, S1 } from '../storyboard.js';
import { BackgroundEffect } from './BackgroundEffect.js';
import { toSceneColour } from './displayColor.js';
import * as THREE from 'three';

const lineDisplay = new THREE.Color(COLOURS.line);

export function Effects({ rig, quality }) {
  const { size } = useThree();
  const background = useMemo(() => new BackgroundEffect(), []);
  const bloom = useRef(null);
  const vignette = useRef(null);

  useFrame(({ gl }) => {
    const { exposure } = rig.light;
    gl.toneMappingExposure = exposure;
    const uniforms = background.uniforms;
    toSceneColour(rig.background.inner, exposure, uniforms.get('inner').value);
    toSceneColour(rig.background.outer, exposure, uniforms.get('outer').value);
    toSceneColour(lineDisplay, exposure, uniforms.get('lineColour').value);
    uniforms.get('centre').value.copy(rig.background.centre);
    uniforms.get('radius').value = rig.background.radius;
    uniforms.get('crosshair').value = rig.background.crosshair;
    uniforms.get('crosshairCentre').value.copy(rig.background.crosshairCentre);
    background.setSize(size.width, size.height);

    if (bloom.current) {
      bloom.current.intensity = rig.post.bloom;
      bloom.current.luminanceMaterial.threshold = rig.post.threshold;
      bloom.current.luminanceMaterial.smoothing = rig.post.smoothing;
      bloom.current.mipmapBlurPass.radius = rig.post.radius;
    }
    if (vignette.current) vignette.current.darkness = rig.post.vignette;
  });

  return (
    <EffectComposer multisampling={quality.multisampling} frameBufferType={THREE.HalfFloatType}>
      <primitive object={background} />
      <Bloom
        ref={bloom}
        mipmapBlur
        intensity={S1.bloom.intensity}
        luminanceThreshold={S1.bloom.threshold}
        luminanceSmoothing={S1.bloom.smoothing}
        radius={S1.bloom.radius}
        resolutionScale={quality.bloomResolutionScale}
      />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <Vignette ref={vignette} offset={S1.vignette.offset} darkness={S1.vignette.darkness} />
      <Noise premultiply blendFunction={BlendFunction.OVERLAY} opacity={NOISE_OPACITY} />
    </EffectComposer>
  );
}
