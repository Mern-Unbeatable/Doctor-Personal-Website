import { readdir, readFile, writeFile, stat } from 'node:fs/promises';
import path from 'node:path';

async function walk(dir, out = []) {
	for (const name of await readdir(dir)) {
		if (['node_modules', 'dist', '.vercel', '.git', 'scripts'].includes(name)) continue;
		const p = path.join(dir, name);
		const s = await stat(p);
		if (s.isDirectory()) await walk(p, out);
		else if (/\.(ts|js|mjs|astro|svelte|css|md|json)$/.test(name)) out.push(p);
	}
	return out;
}

const files = await walk('.');
let changed = 0;

for (const file of files) {
	const text = await readFile(file, 'utf8');
	const next = text
		.replaceAll(/\/assets\/([A-Za-z0-9._-]+)\.jpe?g\b/g, '/assets/$1.webp')
		.replaceAll(/\/assets\/([A-Za-z0-9._-]+)\.png\b/g, '/assets/$1.webp');
	if (next !== text) {
		await writeFile(file, next);
		changed += 1;
		console.log(file);
	}
}

console.log(`updated ${changed} files`);
