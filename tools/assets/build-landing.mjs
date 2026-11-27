// Builds only the landing page's GLB (STORYBOARD §2) into client/public/models. It never touches
// the shop's aaron-lapis.glb, posters or product images (those come from build.mjs).
// Run with `npm run assets:landing` in tools/.
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { collection } from './collection.js';
import { compressGlb } from './glb.mjs';
import { openStudio } from './studio-server.mjs';

const OUTPUT = fileURLToPath(
  new URL('../../client/public/models/aaron-lapis-landing.glb', import.meta.url),
);
// 2048 px dial: the S2 stops are macro shots (CLAUDE.md: visual quality over page weight).
const LOOK = { ...collection[0], textureSize: 2048 };

const { page, close } = await openStudio();
try {
  const raw = Buffer.from(
    await page.evaluate((look) => window.studio.landingGlb(look), LOOK),
    'base64',
  );
  const small = await compressGlb(raw);
  await writeFile(OUTPUT, small);
  console.log(
    `landing GLB: ${raw.length} bytes exported, ${small.length} after compression → ${OUTPUT}`,
  );
} finally {
  await close();
}
