// LAPIS behind the watch, LAZULI in front (§3). Each word is placed so that, seen from the S1
// t = 0 camera, its cap centre sits at the storyboard's screen height and its cap height is the
// storyboard's share of the viewport. After that it stays fixed in the world, so the S1 dolly gives
// parallax between the two words and the watch.
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import { introAmount, sceneSeconds } from '../rig.js';
import { COLOURS, FOV, S1 } from '../storyboard.js';
import { toSceneColour } from './displayColor.js';

export const DISPLAY_FONT = '/fonts/commissioner-display-200.woff';
// From the font file (OS/2 sCapHeight 1426 / unitsPerEm 2000).
export const CAP_HEIGHT_EM = 0.713;
export const LETTER_SPACING = -0.01;
const lapisDisplay = new THREE.Color(COLOURS.lapis);

// Where a word sits for a given viewport aspect (the vertical fov is fixed, so only the camera
// pose matters for height, and the word is centred horizontally).
export function placeWord(word, aspect) {
  const camera = new THREE.PerspectiveCamera(FOV, aspect, 10, 2000);
  camera.position.set(...S1.start.cameraPosition);
  camera.lookAt(new THREE.Vector3(...S1.start.cameraTarget));
  camera.updateMatrixWorld();

  const ndcY = 1 - 2 * word.capY;
  const ray = new THREE.Vector3(0, ndcY, 0.5).unproject(camera).sub(camera.position).normalize();
  const along = (word.z - camera.position.z) / ray.z;
  const capCentre = camera.position.clone().addScaledVector(ray, along);

  const forward = camera.getWorldDirection(new THREE.Vector3());
  const depth = capCentre.clone().sub(camera.position).dot(forward);
  const visibleHeight = 2 * depth * Math.tan(((FOV / 2) * Math.PI) / 180);
  const capHeight = word.capHeight * visibleHeight;
  return {
    capCentre,
    capHeight,
    fontSize: capHeight / CAP_HEIGHT_EM,
    rise: S1.wordIntro.riseShareOfHeight * visibleHeight,
  };
}

function Word({ rig, word, aspect, skipIntro }) {
  const text = useRef(null);
  const place = useMemo(() => placeWord(word, aspect), [word, aspect]);

  useEffect(() => {
    if (text.current) window.__aaron?.register({ parts: { [word.name]: text.current } });
  }, [word]);

  useFrame(() => {
    const mesh = text.current;
    if (!mesh) return;
    const intro = skipIntro ? 1 : introAmount(sceneSeconds(rig.startedAt), word.delay);
    // Baseline sits half a cap below the cap centre.
    mesh.position.set(
      0,
      place.capCentre.y - place.capHeight / 2 - (1 - intro) * place.rise,
      word.z,
    );
    mesh.fillOpacity = intro * rig.text[word.name];
    mesh.visible = mesh.fillOpacity > 0.001;
    if (!(mesh.color instanceof THREE.Color)) mesh.color = new THREE.Color();
    toSceneColour(lapisDisplay, rig.light.exposure, mesh.color);
  });

  return (
    <Text
      ref={text}
      name={word.name}
      font={DISPLAY_FONT}
      fontSize={place.fontSize}
      letterSpacing={LETTER_SPACING}
      anchorX="center"
      anchorY="bottom-baseline"
      sdfGlyphSize={128}
      fillOpacity={0}
    >
      {word.text}
    </Text>
  );
}

export function HeroWords({ rig, skipIntro }) {
  const { size } = useThree();
  const aspect = size.width / size.height;
  return S1.words.map((word) => (
    <Word key={word.name} rig={rig} word={word} aspect={aspect} skipIntro={skipIntro} />
  ));
}
