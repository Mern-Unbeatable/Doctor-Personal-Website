import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { ResponsiveManifest } from './responsive-images';

/**
 * Reads the list of smaller photo copies that scripts/make-responsive-images.mjs wrote. On the server it is in the built
 * files (dist/client); while developing it is in public. Without it (the script has not run) pages are sent as they are.
 */
const MANIFEST_PATHS = ['dist/client/assets/_r/manifest.json', 'public/assets/_r/manifest.json'];
const REFRESH_MS = 60_000;

let cached: { at: number; manifest: ResponsiveManifest } | null = null;

export async function loadResponsiveManifest(now = Date.now()): Promise<ResponsiveManifest> {
	if (cached && now - cached.at < REFRESH_MS) return cached.manifest;
	let manifest: ResponsiveManifest = {};
	for (const file of MANIFEST_PATHS) {
		try {
			manifest = JSON.parse(await readFile(path.resolve(file), 'utf8')) as ResponsiveManifest;
			break;
		} catch {
			/* try the next place */
		}
	}
	cached = { at: now, manifest };
	return manifest;
}
