// Builds every image and the hero GLB into client/public. Run with `npm run assets` in tools/.
import { mkdir, writeFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, meshopt, prune, resample, textureCompress, weld } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import { collection } from './collection.js';
import { openStudio } from './studio-server.mjs';

const PUBLIC = fileURLToPath(new URL('../../client/public/', import.meta.url));
const HERO = collection[0];
const POSTER_SIZES = [640, 1200];
const PRODUCT_VIEWS = {
  front: { width: 960, height: 1200, spin: -0.3, tilt: 0.14, distance: 196 },
  side: { width: 960, height: 1200, spin: 0.95, tilt: 0.24, distance: 205 },
};
const DETAIL_VIEW = { width: 1800, height: 1000, spin: -0.72, tilt: 0.33, distance: 84, lift: 1 };

const toBuffer = (dataUrl) => Buffer.from(dataUrl.split(',')[1], 'base64');

async function savePoster(page) {
  const largest = Math.max(...POSTER_SIZES);
  const png = toBuffer(
    await page.evaluate((look, size) => window.studio.poster(look, size), HERO, largest),
  );
  for (const size of POSTER_SIZES) {
    const image = sharp(png).resize(size, size);
    await image.clone().avif({ quality: 58 }).toFile(`${PUBLIC}images/hero-poster-${size}.avif`);
    await image.clone().webp({ quality: 78 }).toFile(`${PUBLIC}images/hero-poster-${size}.webp`);
  }
}

async function saveHeroModel(page) {
  const raw = Buffer.from(await page.evaluate((look) => window.studio.glb(look), HERO), 'base64');
  await MeshoptEncoder.ready;
  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
  const document = await io.readBinary(raw);
  await document.transform(
    dedup(),
    weld(),
    resample(),
    prune(),
    textureCompress({ encoder: sharp, targetFormat: 'webp', quality: 80 }),
    meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
  );
  const small = await io.writeBinary(document);
  await writeFile(`${PUBLIC}models/aaron-lapis.glb`, small);
  console.log(`GLB: ${raw.length} bytes exported, ${small.length} bytes after compression`);
}

async function saveProductImages(page) {
  for (const look of collection) {
    for (const [name, view] of Object.entries(PRODUCT_VIEWS)) {
      const dataUrl = await page.evaluate((l, v) => window.studio.still(l, v), look, view);
      await sharp(toBuffer(dataUrl))
        .resize(view.width)
        .webp({ quality: 80 })
        .toFile(`${PUBLIC}images/${look.slug}-${name}.webp`);
    }
    const disc = await page.evaluate((l) => window.studio.disc(l, 640), look);
    await sharp(toBuffer(disc))
      .resize(400)
      .webp({ quality: 74 })
      .toFile(`${PUBLIC}images/${look.slug}-stone.webp`);
    console.log(`rendered ${look.slug}`);
  }
}

async function saveDetail(page) {
  const look = { ...HERO, textureSize: 2048 };
  const png = toBuffer(await page.evaluate((l, v) => window.studio.still(l, v), look, DETAIL_VIEW));
  await sharp(png)
    .resize(DETAIL_VIEW.width)
    .webp({ quality: 78 })
    .toFile(`${PUBLIC}images/detail-lapis.webp`);
}

await mkdir(`${PUBLIC}images`, { recursive: true });
await mkdir(`${PUBLIC}models`, { recursive: true });
const { page, close } = await openStudio();
try {
  await savePoster(page);
  await saveHeroModel(page);
  await saveDetail(page);
  await saveProductImages(page);
} finally {
  await close();
}
console.log(
  'poster (1200, avif):',
  (await stat(`${PUBLIC}images/hero-poster-1200.avif`)).size,
  'bytes',
);
