// S3's giant vertical AARON (§5): 3D text rotated +90° about Z so it reads bottom → top, at world
// z 0 inside the strap ring, so the band hides the letters where it crosses them.
//
// Like the S1 words, it is placed from screen numbers: seen from the S3 hold camera (t 0.35), the
// ink is centred on x 50%, its centre sits at the rig's `vertical.y` (share of the viewport height)
// and the ink runs `length` of the height. The size comes from the ink length of "AARON" in cap
// heights (S3.vertical.inkCapHeights); the ink centre is measured from troika's bounds once the
// text has laid out.
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import { COLOURS, FOV, S3 } from '../storyboard.js';
import { CAP_HEIGHT_EM, DISPLAY_FONT, LETTER_SPACING } from './HeroWords.jsx';
import { toSceneColour } from './displayColor.js';

const lapisDisplay = new THREE.Color(COLOURS.lapis);
const QUARTER_TURN = Math.PI / 2;

// The S3 hold camera for this aspect, and the world point on the word's plane (z = S3.vertical.z)
// that it sees at x 50%, `share` of the height from the top.
function holdView(aspect) {
  const camera = new THREE.PerspectiveCamera(FOV, aspect, 10, 2000);
  camera.position.set(...S3.side.cameraPosition);
  camera.lookAt(new THREE.Vector3(...S3.side.cameraTarget));
  camera.updateMatrixWorld();

  const pointAt = (share, target = new THREE.Vector3()) => {
    const ray = target
      .set(0, 1 - 2 * share, 0.5)
      .unproject(camera)
      .sub(camera.position);
    const along = (S3.vertical.z - camera.position.z) / ray.z;
    return ray.multiplyScalar(along).add(camera.position);
  };

  const forward = camera.getWorldDirection(new THREE.Vector3());
  const holdCentre = pointAt(S3.vertical.y.hold);
  const depth = holdCentre.clone().sub(camera.position).dot(forward);
  const visibleHeight = 2 * depth * Math.tan(((FOV / 2) * Math.PI) / 180);
  const capHeight = (S3.vertical.length * visibleHeight) / S3.vertical.inkCapHeights;
  return { pointAt, capHeight, fontSize: capHeight / CAP_HEIGHT_EM };
}

export function VerticalWord({ rig }) {
  const { size } = useThree();
  const view = useMemo(() => holdView(size.width / size.height), [size.width, size.height]);
  const text = useRef(null);
  // Ink centre in the text's own (unrotated) frame, from troika's visible bounds.
  const inkCentre = useRef(new THREE.Vector2());
  const point = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    if (text.current) window.__aaron?.register({ parts: { aaronVertical: text.current } });
  }, []);

  const handleSync = (mesh) => {
    const bounds = mesh.textRenderInfo?.visibleBounds;
    if (bounds) inkCentre.current.set((bounds[0] + bounds[2]) / 2, (bounds[1] + bounds[3]) / 2);
  };

  useFrame(() => {
    const mesh = text.current;
    if (!mesh) return;
    const { opacity, y } = rig.vertical;
    mesh.fillOpacity = opacity;
    mesh.visible = opacity > 0.001;
    if (!mesh.visible) return;
    // Rotated +90° about Z, the text's local (x, y) lands on world (-y, x); offset by the ink centre
    // so the ink, not the layout box, is centred on the wanted point.
    view.pointAt(y, point);
    const { x: inkX, y: inkY } = inkCentre.current;
    mesh.position.set(point.x + inkY, point.y - inkX, S3.vertical.z);
    if (!(mesh.color instanceof THREE.Color)) mesh.color = new THREE.Color();
    toSceneColour(lapisDisplay, rig.light.exposure, mesh.color);
  });

  return (
    <Text
      ref={text}
      name="aaronVertical"
      font={DISPLAY_FONT}
      fontSize={view.fontSize}
      letterSpacing={LETTER_SPACING}
      anchorX="center"
      anchorY="middle"
      rotation={[0, 0, QUARTER_TURN]}
      sdfGlyphSize={128}
      fillOpacity={0}
      onSync={handleSync}
    >
      {S3.vertical.text}
    </Text>
  );
}
