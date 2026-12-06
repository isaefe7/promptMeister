import type { APIRoute } from 'astro';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { OG_IMAGE_SIZE } from '../lib/brand';

/**
 * 1200x630 link-preview image (Open Graph / summary_large_image), built from the horizontal lockup.
 * Brand rules (CLAUDE.md, src/assets/brand/README.md): the lockup is not redrawn, recoloured or
 * stretched, and its opaque light-grey JPG may only sit on the same grey. So the canvas takes the
 * lockup's own background colour and the lockup sits in the middle, unchanged, at its native size.
 * No fade, mask or other effect (CLAUDE.md). A purpose-made 1200x630 design would look better. Without a lockup this route answers 404 and HeadMeta falls back to no image.
 */
export const prerender = true;

const { width: WIDTH, height: HEIGHT } = OG_IMAGE_SIZE;

// Same file and patterns as logoLockup in src/lib/brand.ts.
const candidates = Object.keys(import.meta.glob('/src/assets/brand/logo-lockup.{jpg,jpeg,png,webp}'));

export const GET: APIRoute = async () => {
  const source = candidates[0];
  if (!source) return new Response(null, { status: 404 });

  // Read from the project root: at build time this module runs from a bundled copy, not from src/pages.
  const lockup = await readFile(join(process.cwd(), source));

  // Never upscale: if the lockup were larger than the canvas it is scaled down, keeping its ratio.
  const fitted = await sharp(lockup)
    .resize({ width: WIDTH, height: HEIGHT, fit: 'inside', withoutEnlargement: true })
    .removeAlpha()
    .toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = fitted.info;

  // Canvas colour: the lockup's own background, read from its top-left corner pixel.
  const corner = await sharp(fitted.data).extract({ left: 0, top: 0, width: 1, height: 1 }).raw().toBuffer();
  const background = { r: corner[0] ?? 219, g: corner[1] ?? 224, b: corner[2] ?? 230 };

  const png = await sharp({ create: { width: WIDTH, height: HEIGHT, channels: 3, background } })
    .composite([{ input: fitted.data, left: Math.round((WIDTH - w) / 2), top: Math.round((HEIGHT - h) / 2) }])
    .png()
    .toBuffer();

  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
