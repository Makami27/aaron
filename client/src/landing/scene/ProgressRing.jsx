// A thin ring behind the watch with a lapis arc that grows with scroll progress (§3).
// The arc is a tube along a circle, built clockwise from 12 o'clock, so drawRange can cut it.
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { COLOURS, S1 } from '../storyboard.js';
import { toSceneColour } from './displayColor.js';

const SEGMENTS = 256;
const SIDES = 8;
const lineDisplay = new THREE.Color(COLOURS.line);
const lapisDisplay = new THREE.Color(COLOURS.lapis);

class ClockwiseCircle extends THREE.Curve {
  constructor(radius) {
    super();
    this.radius = radius;
  }
  getPoint(t, target = new THREE.Vector3()) {
    const angle = Math.PI / 2 - t * Math.PI * 2;
    return target.set(Math.cos(angle) * this.radius, Math.sin(angle) * this.radius, 0);
  }
}

function flatMaterial() {
  return new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false });
}

export function ProgressRing({ rig }) {
  const { radius, tube, z } = S1.ring;
  const geometry = useMemo(
    () => new THREE.TubeGeometry(new ClockwiseCircle(radius), SEGMENTS, tube, SIDES, false),
    [radius, tube],
  );
  const arcGeometry = useMemo(() => geometry.clone(), [geometry]);
  const base = useMemo(flatMaterial, []);
  const arcMaterial = useMemo(flatMaterial, []);
  const arc = useRef(null);
  const indicesPerSegment = SIDES * 6;

  useFrame(() => {
    const { exposure } = rig.light;
    toSceneColour(lineDisplay, exposure, base.color);
    toSceneColour(lapisDisplay, exposure, arcMaterial.color);
    base.opacity = rig.ring.opacity;
    arcMaterial.opacity = rig.ring.opacity * rig.ring.arcOpacity;
    const segments = Math.floor(rig.progress * SEGMENTS);
    arc.current.geometry.setDrawRange(0, segments * indicesPerSegment);
    // S6 hides the arc for the loop (p 1 = p 0, where it has no segments).
    arc.current.visible = segments > 0 && arcMaterial.opacity > 0;
  });

  return (
    <group name="progressRing" position={[0, 0, z]}>
      <mesh geometry={geometry} material={base} renderOrder={-1} />
      <mesh ref={arc} geometry={arcGeometry} material={arcMaterial} renderOrder={0} />
    </group>
  );
}
