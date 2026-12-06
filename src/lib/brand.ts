/**
 * Optional brand images in src/assets/brand/. The site must work without them
 * (see src/assets/brand/README.md), so they are discovered with import.meta.glob
 * instead of static imports, which would fail the build when a file is missing.
 */

type ImageModule = { default: ImageMetadata };

function first(modules: Record<string, ImageModule>): ImageMetadata | undefined {
  const [module] = Object.values(modules);
  return module?.default;
}

/** Transparent icon (logom.png): header mark and preferred favicon source. */
export const logoIcon = first(
  import.meta.glob<ImageModule>('/src/assets/brand/logo-icon.{png,webp}', { eager: true }),
);

/** Icon on a black square (f63de1.jpg variant): favicon source only. */
export const logoIconDark = first(
  import.meta.glob<ImageModule>('/src/assets/brand/logo-icon-dark.{jpg,jpeg,png,webp}', { eager: true }),
);

/** Horizontal lockup on an opaque light-gray background (promptmeister.jpg): footer only. */
export const logoLockup = first(
  import.meta.glob<ImageModule>('/src/assets/brand/logo-lockup.{jpg,jpeg,png,webp}', { eager: true }),
);

/** Horizontal lockup with a transparent background, if one is ever provided: header. */
export const logoLockupTransparent = first(
  import.meta.glob<ImageModule>('/src/assets/brand/logo-lockup-transparent.{png,webp}', { eager: true }),
);

/** Best available source for favicons. */
export const faviconSource = logoIcon ?? logoIconDark;

/** Size of the link-preview image built by src/pages/og-image.png.ts (Open Graph, summary_large_image). */
export const OG_IMAGE_SIZE = { width: 1200, height: 630 } as const;
