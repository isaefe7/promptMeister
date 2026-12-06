import type { APIRoute } from 'astro';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { OG_IMAGE_SIZE } from '../lib/brand';

/**
 * 1200x630 link-preview image (Open Graph / summary_large_image), built from the horizontal lockup.
 * Brand rules (CLAUDE.md, src/assets/brand/README.md): the lockup is not redrawn, recoloured or
 * stretched, and its opaque light-grey JPG may only sit on the same grey. So the canvas takes the
 * lockup's own plate colour (averaged from its edge), the lockup sits in the middle at its native
 * size, and only the plate's outer edge is faded so the square does not show. Without a lockup this route answers 404 and HeadMeta falls back to no image.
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

  // Canvas colour: the average of the lockup's outer 8 px ring, i.e. its own plate colour at the edge.
  const ring = 8;
  const { data: pixels, info } = await sharp(fitted.data).raw().toBuffer({ resolveWithObject: true });
  const sum = [0, 0, 0];
  let count = 0;
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      if (x >= ring && y >= ring && x < info.width - ring && y < info.height - ring) continue;
      const i = (y * info.width + x) * info.channels;
      sum[0] += pixels[i] ?? 0;
      sum[1] += pixels[i + 1] ?? 0;
      sum[2] += pixels[i + 2] ?? 0;
      count++;
    }
  }
  const background = { r: Math.round(sum[0] / count), g: Math.round(sum[1] / count), b: Math.round(sum[2] / count) };

  // Soft edge on the plate only: full opacity in the middle (where the mark is), fading over the
  // outer ~12 % so the square plate blends into the canvas. The logo itself is not changed.
  const margin = Math.round(Math.min(w, h) * 0.12);
  const mask = await sharp({ create: { width: w, height: h, channels: 3, background: { r: 0, g: 0, b: 0 } } })
    .composite([
      {
        input: await sharp({
          create: { width: w - 2 * margin, height: h - 2 * margin, channels: 3, background: { r: 255, g: 255, b: 255 } },
        })
          .png()
          .toBuffer(),
        left: margin,
        top: margin,
      },
    ])
    .blur(margin / 2)
    .extractChannel(0)
    .raw()
    .toBuffer();
  const feathered = await sharp(fitted.data)
    .joinChannel(mask, { raw: { width: w, height: h, channels: 1 } })
    .png()
    .toBuffer();

  const png = await sharp({ create: { width: WIDTH, height: HEIGHT, channels: 3, background } })
    .composite([{ input: feathered, left: Math.round((WIDTH - w) / 2), top: Math.round((HEIGHT - h) / 2) }])
    .png()
    .toBuffer();

  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
