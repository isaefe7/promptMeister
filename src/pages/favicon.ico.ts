import type { APIRoute } from 'astro';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';

/**
 * /favicon.ico for browsers and crawlers that request it by default (the <link rel="icon"> tags in
 * HeadMeta cover everyone else). Built from the brand icon at build time: one 48x48 PNG wrapped in
 * an ICO container, which every current browser accepts.
 */
export const prerender = true;

const SIZE = 48;

export const GET: APIRoute = async () => {
  // Read from the project root: at build time this module runs from a bundled copy, not from src/pages.
  const source = await readFile(join(process.cwd(), 'src/assets/brand/logo-icon.png'));
  const png = await sharp(source).resize(SIZE, SIZE, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();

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
