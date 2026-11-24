/**
 * Smaller copies of the site's photos, so a phone does not download a 1600px picture to show it 340px wide.
 *
 * scripts/make-responsive-images.mjs writes the copies (/assets/_r/<name>-<width>.webp) and a manifest. This file adds
 * `srcset` (and `sizes`) to the images of a page when the page is sent. The original `src` is never changed, so a
 * browser that ignores `srcset` shows exactly what it always showed, and the biggest choice is the original file.
 */

export interface ResponsiveEntry {
	/** The width of the original file. */
	width: number;
	/** The widths of the smaller copies. */
	sizes: readonly number[];
}

export type ResponsiveManifest = Readonly<Record<string, ResponsiveEntry>>;

const IMAGE_TAG = /<img\b[^>]*>/gi;
const PRELOAD_TAG = /<link\b[^>]*>/gi;
const SRC = /\ssrc="\/assets\/([^"/?#]+)\.webp"/;
const HREF = /\shref="\/assets\/([^"/?#]+)\.webp"/;
/** A lazy image can say "auto": the browser then uses the width the image really has on the page. */
const LAZY_SIZES = 'auto, 100vw';
const EAGER_SIZES = '100vw';

export const srcsetFor = (name: string, entry: ResponsiveEntry): string =>
	[...entry.sizes.map((width) => `/assets/_r/${name}-${width}.webp ${width}w`), `/assets/${name}.webp ${entry.width}w`].join(', ');

/** Adds `srcset` and `sizes` to the page's images (and to the preload of an image) that have smaller copies. */
export function addResponsiveImages(html: string, manifest: ResponsiveManifest): string {
	if (Object.keys(manifest).length === 0) return html;

	const withImages = html.replace(IMAGE_TAG, (tag) => {
		if (/\ssrcset=/i.test(tag)) return tag;
		const src = SRC.exec(tag);
		const name = src?.[1];
		const entry = name === undefined ? undefined : manifest[name];
		if (!src || name === undefined || !entry) return tag;
		const sizes = /\ssizes=/i.test(tag) ? '' : ` sizes="${/\sloading="lazy"/i.test(tag) ? LAZY_SIZES : EAGER_SIZES}"`;
		return tag.replace(src[0], () => `${src[0]} srcset="${srcsetFor(name, entry)}"${sizes}`);
	});

	// A preloaded image must ask for the same choice as the image itself, or the browser downloads two.
	return withImages.replace(PRELOAD_TAG, (tag) => {
		if (!/\srel="preload"/i.test(tag) || !/\sas="image"/i.test(tag) || /\simagesrcset=/i.test(tag)) return tag;
		const href = HREF.exec(tag);
		const name = href?.[1];
		const entry = name === undefined ? undefined : manifest[name];
		if (!href || name === undefined || !entry) return tag;
		return tag.replace(href[0], () => `${href[0]} imagesrcset="${srcsetFor(name, entry)}" imagesizes="${EAGER_SIZES}"`);
	});
}
