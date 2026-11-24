/**
 * Makes smaller copies of the site's photos, so a phone does not download a 1600px picture to show it 340px wide.
 *
 * The original files in public/assets are never changed. For each WebP photo wider than the sizes below, this writes
 * public/assets/_r/<name>-<width>.webp and a manifest (public/assets/_r/manifest.json) that the server reads to add
 * `srcset` to the pages (see src/lib/site/responsive-images.ts). Copies are only kept when they are really smaller.
 * It runs before `npm run dev` and `npm run build`, and skips copies that are already up to date.
 */
import { mkdir, readdir, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ASSETS = path.resolve('public/assets');
const OUT = path.join(ASSETS, '_r');
const WIDTHS = [480, 800, 1200];
const QUALITY = 85;
/** A copy is made only for a photo that is at least this much wider than the copy. */
const MIN_GAIN = 1.25;
const MIN_PHOTO_WIDTH = 600;

await mkdir(OUT, { recursive: true });

const manifest = {};
let made = 0;
let skipped = 0;
let savedBytes = 0;

for (const file of (await readdir(ASSETS)).sort()) {
	if (path.extname(file).toLowerCase() !== '.webp') continue;
	const name = path.basename(file, '.webp');
	const source = path.join(ASSETS, file);
	const sourceStat = await stat(source);
	const meta = await sharp(source).metadata();
	const width = meta.width ?? 0;
	if (width < MIN_PHOTO_WIDTH) continue;

	const kept = [];
	for (const target of WIDTHS) {
		if (width < target * MIN_GAIN) continue;
		const output = path.join(OUT, `${name}-${target}.webp`);
		let outputStat = await stat(output).catch(() => null);
		if (!outputStat || outputStat.mtimeMs < sourceStat.mtimeMs) {
			await sharp(source).resize({ width: target, withoutEnlargement: true, kernel: 'lanczos3' }).webp({ quality: QUALITY, effort: 5, smartSubsample: true }).toFile(output);
			outputStat = await stat(output);
			made += 1;
		} else {
			skipped += 1;
		}
		// A copy that is not smaller than the original is of no use.
		if (outputStat.size >= sourceStat.size) continue;
		kept.push(target);
		savedBytes += sourceStat.size - outputStat.size;
	}
	if (kept.length > 0) manifest[name] = { width, sizes: kept };
}

await writeFile(path.join(OUT, 'manifest.json'), `${JSON.stringify(manifest, null, 1)}\n`);
console.log(`Responsive images: ${Object.keys(manifest).length} photos, ${made} copies made, ${skipped} already up to date.`);
