// Paints each stone as a texture, pixel by pixel, from layered noise.

const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (lo, hi, v) => {
  const t = clamp((v - lo) / (hi - lo));
  return t * t * (3 - 2 * t);
};

function hash(x, y, seed) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function noise(x, y, seed) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const fx = x - xi;
  const fy = y - yi;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const top = mix(hash(xi, yi, seed), hash(xi + 1, yi, seed), u);
  const bottom = mix(hash(xi, yi + 1, seed), hash(xi + 1, yi + 1, seed), u);
  return mix(top, bottom, v);
}

function fbm(x, y, seed, octaves = 5) {
  let sum = 0;
  let amplitude = 0.5;
  for (let i = 0; i < octaves; i++) {
    sum += amplitude * noise(x, y, seed + i * 17);
    // Turning each layer hides the grid the noise is built on.
    [x, y] = [x * 1.62 - y * 1.22 + 3.1, x * 1.22 + y * 1.62 + 7.7];
    amplitude *= 0.5;
  }
  return sum / (1 - 0.5 ** octaves);
}

// Round flecks: one random dot per grid cell, kept only when `density` allows it.
function flecks(x, y, seed, density) {
  let strongest = 0;
  const cellX = Math.floor(x);
  const cellY = Math.floor(y);
  for (let j = cellY - 1; j <= cellY + 1; j++) {
    for (let i = cellX - 1; i <= cellX + 1; i++) {
      if (hash(i, j, seed) > density) continue;
      const radius = 0.12 + hash(i, j, seed + 3) ** 3 * 0.5;
      const distance = Math.hypot(x - i - hash(i, j, seed + 1), y - j - hash(i, j, seed + 2));
      strongest = Math.max(strongest, 1 - smooth(radius * 0.7, radius, distance));
    }
  }
  return strongest;
}

// Thin branching lines: where the noise crosses its middle value.
const vein = (x, y, seed, width) => 1 - smooth(0, width, Math.abs(fbm(x, y, seed, 4) - 0.5));

function ramp(stops, t) {
  const position = clamp(t) * (stops.length - 1);
  const index = Math.min(stops.length - 2, Math.floor(position));
  const f = position - index;
  return stops[index].map((channel, c) => mix(channel, stops[index + 1][c], f));
}
const blend = (a, b, t) => a.map((channel, c) => mix(channel, b[c], clamp(t)));
const hex = (value) => [1, 3, 5].map((i) => parseInt(value.slice(i, i + 2), 16));
const palette = (...values) => values.map(hex);

// Each painter gets u, v in 0..1 and returns [r, g, b].
const painters = {
  'lapis-lazuli'(u, v) {
    const cloud = fbm(u * 5, v * 5, 3) * 0.7 + fbm(u * 22, v * 22, 9, 3) * 0.3;
    let color = ramp(
      palette('#0b1446', '#172a86', '#2340a8', '#3a5cc0'),
      smooth(0.25, 0.78, cloud),
    );
    const calcite = vein(u * 3 + v, v * 3.4, 21, 0.018) * smooth(0.5, 0.66, fbm(u * 4, v * 4, 33));
    color = blend(color, hex('#b9c6e2'), calcite * 0.55);
    const density = smooth(0.5, 0.7, fbm(u * 4, v * 4, 41)) * 0.55;
    return blend(color, hex('#e2c168'), flecks(u * 96, v * 96, 5, density));
  },
  malachite(u, v) {
    const warp = fbm(u * 2.2, v * 2.2, 4) * 1.5;
    const centre = Math.hypot(u - 0.22 + warp * 0.12, (v - 0.15) * 0.9 + warp * 0.2);
    const bands = 0.5 + 0.5 * Math.sin(centre * 58 + warp * 7 + fbm(u * 6, v * 6, 8) * 2);
    const fine = 0.5 + 0.5 * Math.sin(centre * 190 + warp * 22);
    return ramp(palette('#032a20', '#07503c', '#0f7a59', '#3fae84'), bands * 0.75 + fine * 0.2);
  },
  carnelian(u, v) {
    const glow = fbm(u * 2.4, v * 2.8, 12);
    const bands = 0.5 + 0.5 * Math.sin((v + glow * 0.5) * 34 + fbm(u * 5, v * 5, 2) * 5);
    return ramp(palette('#6b1608', '#a82f12', '#cf4c1e', '#e67a3c'), glow * 0.75 + bands * 0.2);
  },
  onyx(u, v) {
    const haze = fbm(u * 4, v * 4, 6);
    const line = v * 0.94 + u * 0.34 + fbm(u * 2, v * 2, 18) * 0.22 - 0.93;
    const color = ramp(palette('#08080b', '#15161b', '#24262d'), haze);
    const stripe =
      (1 - smooth(0, 0.011, Math.abs(line))) * 0.85 +
      (1 - smooth(0, 0.005, Math.abs(line - 0.035))) * 0.6;
    return blend(color, hex('#c9ccd4'), stripe);
  },
  amethyst(u, v) {
    const facets = fbm(u * 5 + fbm(u * 3, v * 3, 2) * 2, v * 5, 14);
    const zone = 0.5 + 0.5 * Math.sin((u * 0.8 + v * 1.3) * 16 + facets * 4);
    return ramp(palette('#24123f', '#472573', '#6d3f9e', '#a580c9'), facets * 0.7 + zone * 0.22);
  },
  'tigers-eye'(u, v) {
    const wave = v * 9 + Math.sin(u * 5 + fbm(u * 2, v * 2, 3) * 3) * 0.5;
    const fibre = fbm(u * 60 + wave * 2, wave * 1.4, 7, 3);
    const chatoyance = 0.5 + 0.5 * Math.sin(wave * 2.2 + fbm(u * 3, v * 3, 20) * 5);
    return ramp(
      palette('#2a1406', '#6a3b0f', '#a9691b', '#e0a94b'),
      chatoyance * 0.7 + fibre * 0.3,
    );
  },
  turquoise(u, v) {
    const cloud = fbm(u * 5, v * 5, 30);
    const color = ramp(palette('#13857f', '#23a79c', '#4cc4b6'), cloud);
    const matrix = Math.max(vein(u * 4.5, v * 4.5, 50, 0.028), vein(u * 9, v * 9, 61, 0.02) * 0.6);
    return blend(color, hex('#3a2a1c'), matrix * smooth(0.36, 0.6, fbm(u * 3, v * 3, 71)) * 0.9);
  },
  'red-jasper'(u, v) {
    const mottled = fbm(u * 6 + fbm(u * 4, v * 4, 1) * 2, v * 6, 90);
    const color = ramp(
      palette('#48120f', '#7a211b', '#97372b', '#b25a45'),
      smooth(0.2, 0.85, mottled),
    );
    return blend(color, hex('#2a0c0c'), vein(u * 3.5, v * 5, 92, 0.016) * 0.8);
  },
  'lace-agate'(u, v) {
    const warp = fbm(u * 2.5, v * 2.5, 15);
    const bands = 0.5 + 0.5 * Math.sin((v * 1.1 + u * 0.3 + warp * 0.75) * 62);
    const broad = 0.5 + 0.5 * Math.sin((v + warp * 0.8) * 15);
    return ramp(palette('#6f8fb4', '#93b0cf', '#bfd2e6', '#eef4fa'), bands * 0.45 + broad * 0.5);
  },
  rhodonite(u, v) {
    const cloud = fbm(u * 5, v * 5, 44);
    const color = ramp(palette('#8e3a53', '#b85972', '#d4869a'), cloud);
    const dark = Math.max(vein(u * 3, v * 3, 47, 0.03), vein(u * 6, v * 7, 48, 0.018) * 0.8);
    return blend(color, hex('#1d1216'), dark * smooth(0.4, 0.58, fbm(u * 2.5, v * 2.5, 49)));
  },
  'moss-agate'(u, v) {
    const milk = ramp(palette('#b9c4b4', '#d3dbcd', '#e8ece2'), fbm(u * 4, v * 4, 25));
    const moss = fbm(u * 7 + fbm(u * 11, v * 11, 26) * 1.6, v * 7, 27);
    const grown = blend(milk, hex('#5f7f55'), smooth(0.5, 0.58, moss) * 0.8);
    return blend(grown, hex('#1e3a26'), smooth(0.57, 0.66, moss));
  },
  howlite(u, v) {
    const base = ramp(palette('#d9dadb', '#ebecec', '#f7f7f6'), fbm(u * 6, v * 6, 36));
    const web = Math.max(
      vein(u * 3.2, v * 3.2, 37, 0.012),
      vein(u * 6.4, v * 6.4, 38, 0.012) * 0.5,
    );
    return blend(base, hex('#5b5f66'), web * 0.85);
  },
};

export function paintStone(stone, size) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d');
  const image = context.createImageData(size, size);
  const paint = painters[stone];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const [r, g, b] = paint(x / size, y / size);
      image.data.set([r, g, b, 255], (y * size + x) * 4);
    }
  }
  context.putImageData(image, 0, 0);
  return canvas;
}
