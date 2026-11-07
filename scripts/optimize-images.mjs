/**
 * One-shot compressor for public/assets photos.
 * Keeps filenames; recompresses JPEG in place (mozjpeg).
 */
import { readdir, rename, stat, unlink } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ASSETS = path.resolve('public/assets');
const MAX_WIDTH = 1600;
const JPEG_QUALITY = 78;

const files = await readdir(ASSETS);
let saved = 0;
let touched = 0;

for (const file of files) {
	const ext = path.extname(file).toLowerCase();
	if (ext !== '.jpg' && ext !== '.jpeg') continue;

	const input = path.join(ASSETS, file);
	const before = (await stat(input)).size;
	if (before < 120_000) continue;

	const tmp = `${input}.tmp`;
	const image = sharp(input, { failOn: 'none' }).rotate();
	const meta = await image.metadata();

	let pipeline = image;
	if ((meta.width ?? 0) > MAX_WIDTH) {
		pipeline = pipeline.resize({
			width: MAX_WIDTH,
			withoutEnlargement: true,
			fit: 'inside',
		});
	}

	await pipeline
		.jpeg({ quality: JPEG_QUALITY, mozjpeg: true, progressive: true, chromaSubsampling: '4:2:0' })
		.toFile(tmp);

	const after = (await stat(tmp)).size;
	if (after >= before) {
		await unlink(tmp);
		continue;
	}

	await unlink(input);
	await rename(tmp, input);
	saved += before - after;
	touched += 1;
	console.log(
		`${file}: ${(before / 1024).toFixed(0)}KB → ${(after / 1024).toFixed(0)}KB (−${Math.round(((before - after) / before) * 100)}%)`,
	);
}

console.log(`\nOptimized ${touched} images, saved ${(saved / 1024 / 1024).toFixed(1)}MB`);
