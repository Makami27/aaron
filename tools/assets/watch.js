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

// The polished bezel and the rehaut (the ring stepping down to the dial).
function bezelGeometries() {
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
  return [bezel, rehaut];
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
  const [bezel, rehaut] = bezelGeometries();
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

// Centre to edge. Lathed in this order the dome's faces point into the watch, so with front-face
// culling the shop model's crystal never draws from the front (the landing model builds its own).
const CRYSTAL_PROFILE = [
  [0.001, 4.95],
  [5, 4.9],
  [10, 4.7],
  [14, 4.4],
  [16.95, 4.05],
];

function buildCrystal() {
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 0,
    roughness: 0.02,
    transparent: true,
    opacity: 0.05,
    depthWrite: false,
  });
  const dome = lathe(CRYSTAL_PROFILE, 64);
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

// ---------------------------------------------------------------------------------------------
// The landing page's watch (STORYBOARD.md §2): the same head and strap, split into named parts
// that can explode, with an open case, a stylised movement and a sapphire caseback. Few, big
// parts: phone readability beats watchmaking accuracy. buildWatch() above is left as it was, so
// the shop's GLB, posters and product images never change.

// Assembled centre of each part on the stack axis (local z, mm). Every part is a group at
// (0, 0, PART_Z) with its meshes inside, so an exploded offset is just a change of position.z.
export const PART_Z = {
  crystal: 4.5,
  bezel: 3.2,
  hands: 2.8,
  dial: 2.2,
  case: -1.2,
  mainplate: 0.6,
  gears: -0.4,
  bridges: -1.6,
  rotor: -3.2,
  caseback: -5.3,
};
const BALANCE_Z = -1.8; // child of `bridges`
const JEWELS_Z = -1.1; // child of `bridges`
const DEG = Math.PI / 180;

const polar = (radius, degrees) => [
  radius * Math.cos(degrees * DEG),
  radius * Math.sin(degrees * DEG),
];
const plus = ([ax, ay], [bx, by]) => [ax + bx, ay + by];

// The movement is laid out towards 7 o'clock (-120°): at the S4 hold (orientation (-90, 0, 30-42),
// camera azimuth 0-12°) that side faces the camera, so the wheels show below the mainplate.
const FACING = -120;
const WHEELS = (() => {
  const large = polar(7.5, FACING);
  // Neighbouring wheels overlap by 0.3 mm, so their teeth read as meshing.
  return [
    { name: 'gearLarge', radius: 4.2, spokes: 12, at: large },
    { name: 'gearMedium', radius: 3.0, spokes: 10, at: plus(large, polar(6.9, -10)) },
    { name: 'gearSmall', radius: 2.2, spokes: 8, at: plus(large, polar(6.1, 160)) },
  ];
})();
const BALANCE = { radius: 4.6, at: polar(9.5, -15) };
const TRAIN_BRIDGE = { half: 2.4, line: [WHEELS[2].at, WHEELS[0].at, WHEELS[1].at] };
const BARREL_BRIDGE = {
  half: 4.5,
  line: [
    [-9, 3.5],
    [-2, 7],
    [5.5, 8.5],
  ],
};
// Nine jewels: one on each wheel's arbor, one on the balance staff, five along the barrel bridge.
const JEWELS = [
  ...WHEELS.map((wheel) => wheel.at),
  BALANCE.at,
  [-9, 3.5],
  [-5.5, 5.25],
  [-2, 7],
  [1.75, 7.75],
  [5.5, 8.5],
];
const JEWEL_RADIUS = 0.7;

function named(object, name) {
  object.name = name;
  return object;
}

function part(name, ...children) {
  const group = named(new THREE.Group(), name);
  group.position.z = PART_Z[name];
  group.add(...children);
  return group;
}

// Moves a mesh modelled at its place in the watch into its part's frame.
function intoPart(mesh, partName) {
  mesh.geometry.translate(0, 0, -PART_Z[partName]);
  return mesh;
}

function sapphire() {
  return new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 0,
    roughness: 0.02,
    transmission: 1,
    thickness: 1.2,
    ior: 1.77,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
  });
}

// The landing crystal (v2.5): a solid sapphire lens. Its face has an anti-reflective look (faint
// blue reflections, no clearcoat), so it lays no large glare over the dial; the polished bevel is
// §1.7 sapphire. Its 1 mm edge is frosted, like a cut sapphire edge: assembled it sits inside the
// bezel (behind the rehaut, so S1-S3 never see it), exploded it draws the disc's rim in S4.
// Clear of the hands, whose cap tops out at z 4.05.
function buildLandingCrystal() {
  const top = latheFaces([
    [
      [16.0, 4.2],
      [14, 4.4],
      [10, 4.7],
      [5, 4.9],
      [0.001, 4.95],
    ],
  ]);
  const underside = latheFaces([
    [
      [0.001, 4.6],
      [5, 4.55],
      [10, 4.35],
      [14, 4.05],
      [16.95, 2.9],
    ],
  ]);
  const bevel = latheFaces([
    [
      [16.95, 3.9],
      [16.0, 4.2],
    ],
  ]);
  const edge = latheFaces([
    [
      [16.95, 2.9],
      [16.95, 3.9],
    ],
  ]);
  const face = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 0,
    roughness: 0.02,
    transmission: 1,
    thickness: 1.2,
    ior: 1.77,
    specularIntensity: 0.35,
    specularColor: 0x8fa2ff,
  });
  const frosted = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 0,
    roughness: 0.35,
    transmission: 0.5,
    thickness: 1.2,
    ior: 1.77,
  });
  const geometry = mergeGeometries([top, underside, bevel, edge], true);
  return new THREE.Mesh(geometry, [face, face, sapphire(), frosted]);
}

// Lathes several open profiles and merges them, so every edge between them stays sharp.
function latheFaces(profiles, segments = 128) {
  return mergeGeometries(profiles.map((points) => lathe(points, segments)));
}

// A polyline drawn with a thick round-capped pen, as a flat shape: how the bridges are outlined.
function strokeShape(points, half, holes) {
  const v = points.map(([x, y]) => new THREE.Vector2(x, y));
  const last = v.length - 1;
  const leftOf = (i) => {
    const d = v[i + 1].clone().sub(v[i]).normalize();
    return new THREE.Vector2(-d.y, d.x);
  };
  const side = v.map((_, i) => {
    if (i === 0) return leftOf(0);
    if (i === last) return leftOf(last - 1);
    const a = leftOf(i - 1);
    const miter = a.clone().add(leftOf(i)).normalize();
    return miter.divideScalar(miter.dot(a));
  });
  const shape = new THREE.Shape();
  v.forEach((point, i) => {
    const { x, y } = point.clone().addScaledVector(side[i], half);
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  });
  const endAngle = Math.atan2(side[last].y, side[last].x);
  shape.absarc(v[last].x, v[last].y, half, endAngle, endAngle - Math.PI, true);
  for (let i = last; i >= 0; i--) {
    const { x, y } = v[i].clone().addScaledVector(side[i], -half);
    shape.lineTo(x, y);
  }
  const startAngle = Math.atan2(-side[0].y, -side[0].x);
  shape.absarc(v[0].x, v[0].y, half, startAngle, startAngle - Math.PI, true);
  for (const [x, y, radius] of holes) shape.holes.push(circlePath(x, y, radius));
  return shape;
}

function circlePath(x, y, radius) {
  const path = new THREE.Path();
  path.absarc(x, y, radius, 0, Math.PI * 2, false);
  return path;
}

// A wheel: an outline, a rim, spokes and a hub with a hole for its arbor (the jewel).
function spokedWheel(outline, rimInner, spokes, halfSpoke, hubOuter = 1.05) {
  for (let s = 0; s < spokes; s++) {
    const a0 = (s / spokes) * Math.PI * 2;
    const a1 = ((s + 1) / spokes) * Math.PI * 2;
    const window = new THREE.Path();
    const hubFrom = a0 + halfSpoke / hubOuter;
    window.moveTo(Math.cos(hubFrom) * hubOuter, Math.sin(hubFrom) * hubOuter);
    window.absarc(0, 0, rimInner, a0 + halfSpoke / rimInner, a1 - halfSpoke / rimInner, false);
    window.absarc(0, 0, hubOuter, a1 - halfSpoke / hubOuter, hubFrom, true);
    outline.holes.push(window);
  }
  outline.holes.push(circlePath(0, 0, JEWEL_RADIUS + 0.05));
  return outline;
}

function gearGeometry(radius, spokes) {
  const teeth = Math.round(radius * 11);
  const root = radius - 0.32;
  const outline = new THREE.Shape();
  for (let i = 0; i < teeth; i++) {
    const step = (Math.PI * 2) / teeth;
    const a = i * step;
    const profile = [
      [root, a],
      [radius, a + step * 0.2],
      [radius, a + step * 0.5],
      [root, a + step * 0.7],
    ];
    profile.forEach(([r, angle], k) =>
      outline[i === 0 && k === 0 ? 'moveTo' : 'lineTo'](r * Math.cos(angle), r * Math.sin(angle)),
    );
  }
  outline.closePath();
  const shape = spokedWheel(outline, root - 0.35, spokes, 0.14);
  return new THREE.ExtrudeGeometry(shape, {
    depth: 0.5,
    bevelEnabled: false,
    curveSegments: 6,
  }).translate(0, 0, -0.25);
}

// Radial côtes for the rotor: rays from the pivot, each a rounded ridge (tangent-space normals,
// for UVs that map x, y ∈ [-15, 15] onto [0, 1]).
function paintCotes(size = 1024, rays = 44, slope = 0.32) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d');
  const image = context.createImageData(size, size);
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const x = (i + 0.5) / size - 0.5;
      const y = 0.5 - (j + 0.5) / size; // canvas rows run down, v runs up
      const angle = Math.atan2(y, x);
      const tilt = slope * Math.sin(rays * angle);
      const normal = new THREE.Vector3(
        -Math.sin(angle) * tilt,
        Math.cos(angle) * tilt,
        1,
      ).normalize();
      const k = (j * size + i) * 4;
      image.data[k] = (normal.x * 0.5 + 0.5) * 255;
      image.data[k + 1] = (normal.y * 0.5 + 0.5) * 255;
      image.data[k + 2] = (normal.z * 0.5 + 0.5) * 255;
      image.data[k + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  return canvas;
}

function movementMaterials() {
  const cotes = new THREE.CanvasTexture(paintCotes());
  cotes.anisotropy = 8;
  const gold = { color: 0xd9ac5e, metalness: 1 };
  return {
    rotor: new THREE.MeshStandardMaterial({ ...gold, roughness: 0.22, normalMap: cotes }),
    rotorEdge: new THREE.MeshStandardMaterial({ ...gold, roughness: 0.22 }),
    wheels: new THREE.MeshStandardMaterial({ ...gold, roughness: 0.3 }),
    bridges: metal(0xcfd3d8, 0.28),
    mainplate: metal(0xcfd3d8, 0.45),
    blued: new THREE.MeshStandardMaterial({ color: 0x1f3a93, metalness: 0.85, roughness: 0.25 }),
    jewels: new THREE.MeshPhysicalMaterial({
      color: 0xb3122e,
      transmission: 0.6,
      roughness: 0.05,
    }),
  };
}

// The middle of the case as an open ring (no floor): the movement sits inside, the caseback
// closes it from below. Above z -2 it keeps buildCase()'s outline.
const CASE_INNER = 16;
const CASE_BOTTOM = -4.6;
function openCaseGeometry() {
  return latheFaces([
    [
      [18.6, CASE_BOTTOM],
      [18.75, -4.0],
      [19.0, -3.2],
      [19.4, -2.3],
      [19.75, -1.85],
      [19.95, -1.5],
      [20, -1],
      [20, 1.4],
      [19.9, 1.8],
      [19.6, 2.1],
    ],
    [
      [19.6, 2.1],
      [CASE_INNER, 2.1],
    ],
    [
      [CASE_INNER, 2.1],
      [CASE_INNER, CASE_BOTTOM],
    ],
    [
      [CASE_INNER, CASE_BOTTOM],
      [18.6, CASE_BOTTOM],
    ],
  ]);
}

// Steel disc r 15.5, 1.4 thick, with a hole for the hand arbors and 6 blued screws on top.
function buildMainplate(materials) {
  const [bottom, top] = [-0.1, 1.3];
  const plate = new THREE.Mesh(
    latheFaces(
      [
        [
          [15.5, bottom],
          [15.5, top - 0.4],
        ],
        [
          [15.5, top - 0.4],
          [15.1, top],
        ],
        [
          [15.1, top],
          [1.0, top],
        ],
        [
          [1.0, top],
          [1.0, bottom],
        ],
        [
          [1.0, bottom],
          [15.5, bottom],
        ],
      ],
      96,
    ),
    materials.mainplate,
  );
  const screws = [];
  for (let k = 0; k < 6; k++) {
    const [x, y] = polar(13.4, 30 + k * 60);
    screws.push(
      new THREE.SphereGeometry(0.95, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2)
        .rotateX(Math.PI / 2)
        .scale(1, 1, 0.55)
        .translate(x, y, top),
    );
  }
  const screwMesh = new THREE.Mesh(mergeGeometries(screws), materials.blued);
  return part(
    'mainplate',
    intoPart(named(plate, 'mainplatePlate'), 'mainplate'),
    intoPart(named(screwMesh, 'mainplateScrews'), 'mainplate'),
  );
}

// Three gilt wheels, each on its own node at its arbor so S5 can turn them.
function buildGears(materials) {
  const wheels = WHEELS.map(({ name, radius, spokes, at: [x, y] }) => {
    const wheel = named(new THREE.Mesh(gearGeometry(radius, spokes), materials.wheels), name);
    wheel.position.set(x, y, 0);
    return wheel;
  });
  return part('gears', ...wheels);
}

class Hairspring extends THREE.Curve {
  getPoint(t, target = new THREE.Vector3()) {
    const angle = t * 5 * Math.PI * 2;
    const radius = 1.25 + t * 1.75;
    return target.set(Math.cos(angle) * radius, Math.sin(angle) * radius, -0.45);
  }
}

// The balance wheel (4 arms) with its hairspring on the caseback side, on its own node at its
// staff so it can swing (S5).
function buildBalance(materials) {
  const outline = new THREE.Shape();
  outline.absarc(0, 0, BALANCE.radius, 0, Math.PI * 2, false);
  const shape = spokedWheel(outline, BALANCE.radius - 0.65, 4, 0.3);
  const wheel = new THREE.ExtrudeGeometry(shape, {
    depth: 0.6,
    bevelEnabled: false,
    curveSegments: 24,
  }).translate(0, 0, -0.3);
  const balance = named(new THREE.Group(), 'balance');
  balance.add(
    named(new THREE.Mesh(wheel, materials.wheels), 'balanceWheel'),
    named(
      new THREE.Mesh(new THREE.TubeGeometry(new Hairspring(), 400, 0.07, 6), materials.blued),
      'hairspring',
    ),
  );
  balance.position.set(...BALANCE.at, BALANCE_Z - PART_Z.bridges);
  return balance;
}

// Ruby jewels as one InstancedMesh: short rods through the bridges, proud of both faces, so they
// read as red dots from the dial side (S4) and from the caseback side (S5).
function buildJewels(materials) {
  const rod = new THREE.CylinderGeometry(JEWEL_RADIUS, JEWEL_RADIUS, 2, 24)
    .toNonIndexed()
    .rotateX(Math.PI / 2);
  const dome = new THREE.SphereGeometry(JEWEL_RADIUS, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2)
    .toNonIndexed()
    .rotateX(-Math.PI / 2)
    .scale(1, 1, 0.3)
    .translate(0, 0, -1);
  rod.deleteAttribute('uv');
  dome.deleteAttribute('uv');
  const jewels = named(
    new THREE.InstancedMesh(mergeGeometries([rod, dome]), materials.jewels, JEWELS.length),
    'jewels',
  );
  const matrix = new THREE.Matrix4();
  JEWELS.forEach(([x, y], i) => jewels.setMatrixAt(i, matrix.makeTranslation(x, y, 0)));
  jewels.position.z = JEWELS_Z - PART_Z.bridges;
  return jewels;
}

// Two steel bridges (barrel and train), 1.0 thick, with the balance and jewels as children.
function buildBridges(materials) {
  const holes = (line) =>
    JEWELS.filter(([x, y]) =>
      line.some((point) => Math.hypot(point[0] - x, point[1] - y) < 0.01),
    ).map(([x, y]) => [x, y, JEWEL_RADIUS + 0.2]);
  const plates = [BARREL_BRIDGE, TRAIN_BRIDGE].map(({ line, half }) =>
    new THREE.ExtrudeGeometry(strokeShape(line, half, holes(line)), {
      depth: 0.7,
      bevelEnabled: true,
      bevelThickness: 0.15,
      bevelSize: 0.15,
      bevelSegments: 2,
      curveSegments: 24,
    }).translate(0, 0, PART_Z.bridges - 0.35),
  );
  const mesh = named(new THREE.Mesh(mergeGeometries(plates), materials.bridges), 'bridgePlates');
  return part(
    'bridges',
    intoPart(mesh, 'bridges'),
    buildBalance(materials),
    buildJewels(materials),
  );
}

// Gold half-disc rotor, r 15, 0.8 thick, pivoting on the centre, with radial côtes. Its weight
// rests towards the camera at the S4 hold (FACING).
function buildRotor(materials) {
  const [radius, hub] = [15, 2.4];
  const from = (FACING - 90) * DEG;
  const outline = new THREE.Shape();
  outline.moveTo(Math.cos(from) * radius, Math.sin(from) * radius);
  outline.absarc(0, 0, radius, from, from + Math.PI, false);
  outline.absarc(0, 0, hub, from + Math.PI, from + Math.PI * 2, false);
  outline.closePath();
  const geometry = new THREE.ExtrudeGeometry(outline, {
    depth: 0.6,
    bevelEnabled: true,
    bevelThickness: 0.1,
    bevelSize: 0.1,
    bevelSegments: 2,
    curveSegments: 64,
  }).translate(0, 0, PART_Z.rotor - 0.3);
  // UVs from x, y, so the côtes texture is centred on the pivot.
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, position.getX(i) / (radius * 2) + 0.5, position.getY(i) / (radius * 2) + 0.5);
  }
  // ExtrudeGeometry: group 0 = the two faces, group 1 = the edges.
  const weight = named(
    new THREE.Mesh(geometry, [materials.rotor, materials.rotorEdge]),
    'rotorWeight',
  );
  const screw = new THREE.SphereGeometry(1.2, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2)
    .rotateX(-Math.PI / 2)
    .scale(1, 1, 0.45)
    .translate(0, 0, PART_Z.rotor - 0.4);
  const pivot = named(new THREE.Mesh(screw, materials.blued), 'rotorScrew');
  return part('rotor', intoPart(weight, 'rotor'), intoPart(pivot, 'rotor'));
}

// Sapphire window r 14 in a steel ring r 18.5, 1.4 thick (z -6.0 to -4.6).
function buildCaseback(steel) {
  const [top, bottom] = [CASE_BOTTOM, CASE_BOTTOM - 1.4];
  const ring = latheFaces([
    [
      [17.6, bottom],
      [18.3, bottom + 0.25],
      [18.5, bottom + 0.6],
      [18.5, top],
    ],
    [
      [18.5, top],
      [14, top],
    ],
    [
      [14, top],
      [14, bottom + 0.4],
    ],
    [
      [14, bottom + 0.4],
      [14.4, bottom],
      [17.6, bottom],
    ],
  ]);
  const window = new THREE.CylinderGeometry(14, 14, 1, 96)
    .rotateX(Math.PI / 2)
    .translate(0, 0, top - 0.5);
  return part(
    'caseback',
    intoPart(named(new THREE.Mesh(ring, steel), 'casebackRing'), 'caseback'),
    intoPart(named(new THREE.Mesh(window, sapphire()), 'casebackWindow'), 'caseback'),
  );
}

// Returns a group 'aaronWatch' → 'head' (every part in §2) + 'strap'. Origin = centre of the
// case, dial towards +Z, 12 o'clock +Y, crown +X (§1.1); no strap-loop turning offset.
export function buildLandingWatch({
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
  const materials = movementMaterials();

  const glass = buildLandingCrystal();
  const [bezelRing, rehaut] = bezelGeometries();
  const dial = buildDial({ stone, stoneName, print, size: textureSize });
  dial.position.z = 0; // the part group carries DIAL_Z

  const head = named(new THREE.Group(), 'head');
  head.add(
    part('crystal', intoPart(named(glass, 'crystalGlass'), 'crystal')),
    part(
      'bezel',
      intoPart(named(new THREE.Mesh(bezelRing, polished), 'bezelRing'), 'bezel'),
      intoPart(named(new THREE.Mesh(rehaut, polished), 'rehaut'), 'bezel'),
    ),
    part('hands', intoPart(named(buildHands(handMetal), 'handSet'), 'hands')),
    part(
      'dial',
      named(dial, 'dialStone'),
      intoPart(named(buildMarkers(handMetal), 'markers'), 'dial'),
    ),
    part(
      'case',
      intoPart(named(new THREE.Mesh(openCaseGeometry(), brushed), 'caseMiddle'), 'case'),
      intoPart(named(buildLugs(polished), 'lugs'), 'case'),
      intoPart(named(buildCrown(polished), 'crown'), 'case'),
    ),
    buildMainplate(materials),
    buildGears(materials),
    buildBridges(materials),
    buildRotor(materials),
    buildCaseback(brushed),
  );
  const strap = named(new THREE.Group(), 'strap');
  strap.add(
    named(buildStrap(leather), 'strapBand'),
    named(buildStitches(thread), 'stitches'),
    named(buildBuckle(brushed), 'buckle'),
  );
  const watch = named(new THREE.Group(), 'aaronWatch');
  watch.add(head, strap);
  return watch;
}
