import fs from 'node:fs';
import path from 'node:path';
import '../src/stills/welcome-backdrops';
import { openSession } from './browser';
import { WELCOME_BACKDROPS } from './paths';
import { PROMO_SITE } from './serve-sites';

const ICC_PROFILE_FLAG = 0x20;

// Chromium embeds its sRGB profile in every WebP, about 0.5 KB, and browsers read an image without one as sRGB.
function dropColourProfile(webp: Buffer) {
  const chunks: Buffer[] = [];
  for (let offset = 12; offset < webp.length;) {
    const size = webp.readUInt32LE(offset + 4);
    const chunk = Buffer.from(webp.subarray(offset, offset + 8 + size + (size % 2)));
    const type = chunk.toString('ascii', 0, 4);
    if (type === 'VP8X') chunk.writeUInt8(chunk.readUInt8(8) & ~ICC_PROFILE_FLAG, 8);
    if (type !== 'ICCP') chunks.push(chunk);
    offset += chunk.length;
  }
  const header = Buffer.from(webp.subarray(0, 12));
  const body = Buffer.concat(chunks);
  header.writeUInt32LE(body.length + 4, 4);
  return Buffer.concat([header, body]);
}

// Renders src/stills/welcome-backdrops.ts into the WebP images and the manifest of the website's welcome cards.
const { browser, context } = await openSession([PROMO_SITE]);
const page = await context.newPage();
await page.goto(`${PROMO_SITE.origin}/?still=welcome-backdrops`);
await page.waitForFunction(() => window.welcomeBackdrops !== undefined);
const { images, manifest } = await page.evaluate(() => {
  if (window.welcomeBackdrops === undefined) throw new Error('The backdrops are not ready');
  return window.welcomeBackdrops.render();
});
await browser.close();

fs.rmSync(WELCOME_BACKDROPS, { recursive: true, force: true });
fs.mkdirSync(WELCOME_BACKDROPS, { recursive: true });
let totalBytes = 0;
for (const image of images) {
  const bytes = dropColourProfile(Buffer.from(image.base64, 'base64'));
  fs.writeFileSync(path.join(WELCOME_BACKDROPS, image.file), bytes);
  totalBytes += bytes.length;
  console.log(`${image.file.padEnd(36)} ${(bytes.length / 1024).toFixed(1)} KB`);
}
fs.writeFileSync(
  path.join(WELCOME_BACKDROPS, 'manifest.json'),
  `${JSON.stringify(manifest, null, 2)}\n`,
);
console.log(
  `${String(images.length)} images, ${(totalBytes / 1024).toFixed(1)} KB in ${WELCOME_BACKDROPS}`,
);
