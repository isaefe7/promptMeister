import type { APIRoute } from 'astro';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';

/**
 * /favicon.ico for browsers and crawlers that request it by default (the <link rel="icon"> tags in
 * HeadMeta cover everyone else). Built from the brand icon at build time: one 48x48 PNG wrapped in
 * an ICO container, which every current browser accepts.
 *
 * Brand files are optional (src/assets/brand/README.md, src/lib/brand.ts): the source is found with
 * the same patterns and preference order, and without one this route answers 404 instead of failing
 * the build.
 */
export const prerender = true;

const SIZE = 48;

// Same files and order as faviconSource in src/lib/brand.ts. Keys are project-root paths ("/src/…").
const candidates = [
  ...Object.keys(import.meta.glob('/src/assets/brand/logo-icon.{png,webp}')),
  ...Object.keys(import.meta.glob('/src/assets/brand/logo-icon-dark.{jpg,jpeg,png,webp}')),
];

export const GET: APIRoute = async () => {
  const source = candidates[0];
  if (!source) return new Response(null, { status: 404 });

  // Read from the project root: at build time this module runs from a bundled copy, not from src/pages.
  const input = await readFile(join(process.cwd(), source));
  const png = await sharp(input)
    .resize(SIZE, SIZE, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();

  const header = Buffer.alloc(6 + 16);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(1, 4); // one image
  header.writeUInt8(SIZE, 6); // width
  header.writeUInt8(SIZE, 7); // height
  header.writeUInt8(0, 8); // no palette
  header.writeUInt8(0, 9); // reserved
  header.writeUInt16LE(1, 10); // colour planes
  header.writeUInt16LE(32, 12); // bits per pixel
  header.writeUInt32LE(png.length, 14); // image size
  header.writeUInt32LE(header.length, 18); // image offset

  return new Response(Buffer.concat([header, png]), {
    headers: { 'Content-Type': 'image/x-icon' },
  });
};
