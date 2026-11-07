/**
 * Convert public/assets photos to high-quality WebP and keep filenames mapped.
 * Quality 86 ≈ prior JPEG look, usually smaller files.
 */
import { readdir, unlink, writeFile, stat } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ASSETS = path.resolve('public/assets');
const QUALITY = 86;
const files = await readdir(ASSETS);
const map = [];

for (const file of files) {
	const ext = path.extname(file).toLowerCase();
	if (!['.jpg', '.jpeg', '.png'].includes(ext)) continue;

	const input = path.join(ASSETS, file);
	const base = file.slice(0, -ext.length);
	const outName = `${base}.webp`;
	const output = path.join(ASSETS, outName);

	// Skip regenerating hero if already good (still refresh for consistency)
	const before = (await stat(input)).size;
	await sharp(input, { failOn: 'none' })
		.rotate()
		.webp({ quality: QUALITY, alphaQuality: 90, effort: 5 })
		.toFile(output);

	const after = (await stat(output)).size;
	map.push({ from: `/assets/${file}`, to: `/assets/${outName}`, before, after });
	console.log(`${file} → ${outName}: ${(before / 1024).toFixed(0)}KB → ${(after / 1024).toFixed(0)}KB`);

	// Remove old raster once webp exists (keep nothing duplicate)
	await unlink(input);
}

await writeFile(
	path.resolve('scripts/webp-rename-map.json'),
	JSON.stringify(map, null, 2),
	'utf8',
);
console.log(`\nConverted ${map.length} files → WebP @ quality ${QUALITY}`);
