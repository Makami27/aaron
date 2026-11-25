// Builds one AARON watch from plain three.js geometry. Units are millimetres.
// The dial faces +Z and 12 o'clock points to +Y.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paintStone } from './stones.js';

const DIAL_RADIUS = 16.6;
const DIAL_Z = 2.2;
const TURNING_AXIS_OFFSET = 17;
const METALS = {
  steel: { color: 0xd3d6da, hands: 0xe9ebee },
  gold: { color: 0xd9ac5e, hands: 0xe8c078 },
};

const metal = (color, roughness) =>
  new THREE.MeshStandardMaterial({ color, metalness: 1, roughness });

function lathe(points, segments = 128) {
  // Lathe spins around Y; the watch faces Z.
  const geometry = new THREE.LatheGeometry(
    points.map(([r, z]) => new THREE.Vector2(r, z)),
    segments,
  );
  return geometry.rotateX(Math.PI / 2);
}

function paintDial({ stone, stoneName, print, size }) {
  const canvas = paintStone(stone, size);
  const context = canvas.getContext('2d');
  const centre = size / 2;
  // Soft vignette, as if the dial were slightly domed.
  const shade = context.createRadialGradient(
    centre,
    centre,
    size * 0.3,
    centre,
    centre,
    size * 0.5,
  );
  shade.addColorStop(0, 'rgba(0,0,0,0)');
  shade.addColorStop(1, 'rgba(0,0,0,0.28)');
  context.fillStyle = shade;
  context.fillRect(0, 0, size, size);

  context.fillStyle = print;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.font = `500 ${size * 0.05}px Commissioner`;
  context.letterSpacing = `${size * 0.012}px`;
  context.fillText('AARON', centre + size * 0.006, size * 0.315);
  context.font = `400 ${size * 0.021}px Commissioner`;
  context.letterSpacing = `${size * 0.002}px`;
  context.fillText(stoneName, centre, size * 0.69);

  context.strokeStyle = print;
  for (let minute = 0; minute < 60; minute++) {
    if (minute % 5 === 0) continue;
    const angle = (minute / 60) * Math.PI * 2;
    context.lineWidth = size * 0.0022;
    context.beginPath();
    context.moveTo(
      centre + Math.sin(angle) * size * 0.468,
      centre - Math.cos(angle) * size * 0.468,
    );
    context.lineTo(
      centre + Math.sin(angle) * size * 0.488,
      centre - Math.cos(angle) * size * 0.488,
    );
    context.stroke();
  }
  return canvas;
}

function buildDial(options) {
  const texture = new THREE.CanvasTexture(paintDial(options));
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const material = new THREE.MeshPhysicalMaterial({
    map: texture,
    roughness: 0.32,
    clearcoat: 0.7,
    clearcoatRoughness: 0.12,
  });
  const dial = new THREE.Mesh(new THREE.CircleGeometry(DIAL_RADIUS, 96), material);
  dial.position.z = DIAL_Z;
  return dial;
}

// A tapered bar with a ridge along its back, the shape of an applied marker or a dauphine hand.
function ridgedBar(length, baseWidth, tipWidth, height, tail = 0) {
  const base = -tail;
  const positions = [];
  const corner = {
    bl: [-baseWidth / 2, 0, 0],
    br: [baseWidth / 2, 0, 0],
    tl: [-tipWidth / 2, length, 0],
    tr: [tipWidth / 2, length, 0],
    el: [-baseWidth / 4, base, 0],
    er: [baseWidth / 4, base, 0],
    ridgeBase: [0, 0, height],
    ridgeTip: [0, length, height * 0.75],
    ridgeEnd: [0, base, height * 0.7],
  };
  const face = (...names) => names.forEach((name) => positions.push(...corner[name]));
  face('bl', 'ridgeBase', 'ridgeTip');
  face('bl', 'ridgeTip', 'tl');
  face('br', 'ridgeTip', 'ridgeBase');
  face('br', 'tr', 'ridgeTip');
  face('tl', 'ridgeTip', 'tr');
  if (tail > 0) {
    face('el', 'ridgeEnd', 'ridgeBase');
    face('el', 'ridgeBase', 'bl');
    face('er', 'ridgeBase', 'ridgeEnd');
    face('er', 'br', 'ridgeBase');
    face('er', 'ridgeEnd', 'el');
  } else {
    face('br', 'ridgeBase', 'bl');
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function buildMarkers(material) {
  const bars = [];
  for (let hour = 0; hour < 12; hour++) {
    const isTwelve = hour === 0;
    for (const offset of isTwelve ? [-0.75, 0.75] : [0]) {
      const bar = ridgedBar(3.5, 1.05, 1.2, 0.55).translate(
        offset,
        DIAL_RADIUS - 5.2,
        DIAL_Z + 0.02,
      );
      bars.push(bar.rotateZ((-hour / 12) * Math.PI * 2));
    }
  }
  return new THREE.Mesh(mergeGeometries(bars), material);
}

// Ten past ten: the classic pose, with the hands framing the name.
function buildHands(material) {
  const hour = ridgedBar(8.6, 1.9, 0.12, 0.42, 2.4)
    .rotateZ(THREE.MathUtils.degToRad(55))
    .translate(0, 0, DIAL_Z + 0.7);
  const minute = ridgedBar(13, 1.6, 0.1, 0.4, 2.8)
    .rotateZ(THREE.MathUtils.degToRad(-57))
    .translate(0, 0, DIAL_Z + 1.15);
  const second = new THREE.BoxGeometry(0.16, 17.6, 0.12).toNonIndexed().translate(0, 4.8, 0);
  second.rotateZ(THREE.MathUtils.degToRad(-210)).translate(0, 0, DIAL_Z + 1.65);
  second.deleteAttribute('uv');
  const cap = new THREE.CylinderGeometry(0.75, 0.85, 1.6, 32)
    .toNonIndexed()
    .rotateX(Math.PI / 2)
    .translate(0, 0, DIAL_Z + 1.05);
  cap.deleteAttribute('uv');
  return new THREE.Mesh(mergeGeometries([hour, minute, second, cap]), material);
}

function buildCase(polished, brushed, blackened) {
  const group = new THREE.Group();
  const middle = lathe([
    [0, -4.6],
    [13, -4.6],
    [15.5, -4.3],
    [17.4, -3.4],
    [18.6, -2.4],
    [19.5, -2.0],
    [19.9, -1.6],
    [20, -1],
    [20, 1.4],
    [19.9, 1.8],
    [19.6, 2.1],
  ]);
  const bezel = lathe([
    [19.6, 2.1],
    [19.55, 2.5],
    [19.2, 3.1],
    [18.6, 3.7],
    [17.9, 4.1],
    [17.4, 4.25],
    [17.1, 4.2],
    [16.95, 4.0],
  ]);
  const rehaut = lathe([
    [16.95, 4.0],
    [16.6, DIAL_Z - 0.05],
  ]);
  group.add(new THREE.Mesh(middle, brushed), new THREE.Mesh(bezel, polished));
  group.add(new THREE.Mesh(rehaut, polished));
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(16.8, 48).translate(0, 0, DIAL_Z - 0.15),
    blackened,
  );
  group.add(floor);
  return group;
}

function buildLugs(material) {
  const profile = new THREE.Shape();
  profile.moveTo(12, 1.9);
  profile.bezierCurveTo(17, 2.1, 20.6, 0.8, 23.1, -4.2);
  profile.bezierCurveTo(23.5, -5.2, 22.9, -5.8, 21.9, -5.5);
  profile.bezierCurveTo(19.6, -4.4, 17, -3.4, 12, -3.2);
  profile.closePath();
  const blade = new THREE.ExtrudeGeometry(profile, {
    depth: 2.2,
    bevelEnabled: true,
    bevelSize: 0.35,
    bevelThickness: 0.35,
    bevelSegments: 3,
    curveSegments: 14,
  });
  // The profile was drawn in (Y, Z); turn it so it runs along Y and is extruded along X.
  blade.applyMatrix4(
    new THREE.Matrix4().makeBasis(
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(0, 0, 1),
      new THREE.Vector3(1, 0, 0),
    ),
  );
  const lugs = [];
  for (const side of [10.6, -12.8]) {
    for (const end of [0, Math.PI]) lugs.push(blade.clone().translate(side, 0, 0).rotateZ(end));
  }
  return new THREE.Mesh(mergeGeometries(lugs), material);
}

function buildCrown(material) {
  const teeth = 36;
  const outline = new THREE.Shape();
  for (let i = 0; i < teeth * 2; i++) {
    const angle = (i / (teeth * 2)) * Math.PI * 2;
    const radius = i % 2 ? 2.45 : 2.7;
    outline[i ? 'lineTo' : 'moveTo'](Math.cos(angle) * radius, Math.sin(angle) * radius);
  }
  const knob = new THREE.ExtrudeGeometry(outline, {
    depth: 2.6,
    bevelEnabled: true,
    bevelSize: 0.25,
    bevelThickness: 0.3,
    bevelSegments: 2,
  });
  knob.rotateY(Math.PI / 2).translate(20.5, 0, 0);
  const stem = new THREE.CylinderGeometry(1.3, 1.3, 2, 24)
    .toNonIndexed()
    .rotateZ(Math.PI / 2)
    .translate(20, 0, 0);
  return new THREE.Mesh(mergeGeometries([knob, stem]), material);
}

function buildCrystal() {
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 0,
    roughness: 0.02,
    transparent: true,
    opacity: 0.05,
    depthWrite: false,
  });
  const dome = lathe(
    [
      [0.001, 4.95],
      [5, 4.9],
      [10, 4.7],
      [14, 4.4],
      [16.95, 4.05],
    ],
    64,
  );
  return new THREE.Mesh(dome, glass);
}

// The strap follows an ellipse around an invisible wrist, from the top lugs to the bottom lugs.
const LOOP = { centreZ: -22, radiusY: 30.5, radiusZ: 24.5, start: 0.715 };

function loopPoint(t) {
  const angle = LOOP.start + t * (Math.PI * 2 - LOOP.start * 2);
  // Angle 0 points at the viewer (+Z), so the loop starts just above the case.
  const position = new THREE.Vector3(
    0,
    Math.sin(angle) * LOOP.radiusY,
    LOOP.centreZ + Math.cos(angle) * LOOP.radiusZ,
  );
  const outward = new THREE.Vector3(
    0,
    Math.sin(angle) / LOOP.radiusY,
    Math.cos(angle) / LOOP.radiusZ,
  ).normalize();
  return { position, outward };
}

const distanceFromLug = (t) => Math.min(t, 1 - t) * 2;
const strapWidth = (t) => THREE.MathUtils.lerp(20.6, 16, Math.min(1, distanceFromLug(t) * 1.6));
const strapThickness = (t) => THREE.MathUtils.lerp(3.6, 2.2, Math.min(1, distanceFromLug(t) * 2.5));

function buildStrap(material) {
  const STEPS = 96;
  const section = [];
  const CORNERS = 24;
  for (let i = 0; i < CORNERS; i++) {
    const angle = (i / CORNERS) * Math.PI * 2;
    // A superellipse: flat strap with rounded edges and a slightly padded back.
    const x = Math.sign(Math.cos(angle)) * Math.abs(Math.cos(angle)) ** 0.22;
    const y = Math.sign(Math.sin(angle)) * Math.abs(Math.sin(angle)) ** 0.5;
    section.push([x / 2, y / 2]);
  }
  const positions = [];
  const indices = [];
  for (let step = 0; step <= STEPS; step++) {
    const t = step / STEPS;
    const { position, outward } = loopPoint(t);
    for (const [x, y] of section) {
      const height = y * strapThickness(t);
      positions.push(
        x * strapWidth(t),
        position.y + outward.y * height,
        position.z + outward.z * height,
      );
    }
  }
  for (let step = 0; step < STEPS; step++) {
    for (let i = 0; i < CORNERS; i++) {
      const a = step * CORNERS + i;
      const b = step * CORNERS + ((i + 1) % CORNERS);
      indices.push(a, a + CORNERS, b, b, a + CORNERS, b + CORNERS);
    }
  }
  // Close the two open ends with a fan of triangles.
  const last = STEPS * CORNERS;
  for (let i = 1; i < CORNERS - 1; i++) {
    indices.push(0, i, i + 1, last, last + i + 1, last + i);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return new THREE.Mesh(geometry, material);
}

function buildStitches(material) {
  const COUNT = 46;
  const stitches = [];
  for (let i = 1; i < COUNT; i++) {
    const t = i / COUNT;
    if (Math.abs(t - 0.5) < 0.03) continue;
    const { position, outward } = loopPoint(t);
    const tilt = Math.atan2(-outward.y, outward.z);
    for (const side of [-1, 1]) {
      const stitch = new THREE.BoxGeometry(0.28, 1.7, 0.26);
      stitch.rotateX(tilt);
      const lift = strapThickness(t) * 0.46;
      stitch.translate(
        side * (strapWidth(t) / 2 - 1.7),
        position.y + outward.y * lift,
        position.z + outward.z * lift,
      );
      stitches.push(stitch);
    }
  }
  return new THREE.Mesh(mergeGeometries(stitches), material);
}

function buildBuckle(material) {
  const frame = new THREE.Shape();
  frame.moveTo(-10, -4.5);
  frame.lineTo(10, -4.5);
  frame.lineTo(10, 4.5);
  frame.lineTo(-10, 4.5);
  frame.closePath();
  const hole = new THREE.Path();
  hole.moveTo(-8.6, -3);
  hole.lineTo(8.6, -3);
  hole.lineTo(8.6, 3);
  hole.lineTo(-8.6, 3);
  hole.closePath();
  frame.holes.push(hole);
  const ring = new THREE.ExtrudeGeometry(frame, {
    depth: 1,
    bevelEnabled: true,
    bevelSize: 0.4,
    bevelThickness: 0.4,
    bevelSegments: 3,
  });
  ring
    .translate(0, 0, 0.6)
    .rotateY(Math.PI)
    .translate(0, 0, LOOP.centreZ - LOOP.radiusZ);
  const tongue = new THREE.BoxGeometry(1.4, 8, 0.8)
    .toNonIndexed()
    .translate(0, 0.5, LOOP.centreZ - LOOP.radiusZ - 1.7);
  return new THREE.Mesh(mergeGeometries([ring, tongue]), material);
}

export function buildWatch({
  stone,
  stoneName,
  print,
  caseMetal,
  strapColor,
  stitchColor,
  textureSize = 1024,
}) {
  const tones = METALS[caseMetal];
  const polished = metal(tones.color, 0.1);
  const brushed = metal(tones.color, 0.3);
  const handMetal = metal(tones.hands, 0.16);
  const leather = new THREE.MeshPhysicalMaterial({
    color: strapColor,
    roughness: 0.78,
    specularIntensity: 0.45,
  });
  const thread = new THREE.MeshStandardMaterial({ color: stitchColor, roughness: 0.8 });
  const blackened = new THREE.MeshStandardMaterial({ color: 0x101014, roughness: 0.9 });

  const watch = new THREE.Group();
  watch.add(
    buildCase(polished, brushed, blackened),
    buildLugs(polished),
    buildCrown(polished),
    buildDial({ stone, stoneName, print, size: textureSize }),
    buildMarkers(handMetal),
    buildHands(handMetal),
    buildStrap(leather),
    buildStitches(thread),
    buildBuckle(brushed),
    buildCrystal(),
  );
  // Put the centre of the strap loop on the turning axis, so the watch spins in place.
  watch.position.z = TURNING_AXIS_OFFSET;
  const pivot = new THREE.Group();
  pivot.add(watch);
  return pivot;
}
