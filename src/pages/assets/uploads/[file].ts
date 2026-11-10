import type { APIRoute } from 'astro';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { uploadDir } from '../../../lib/store/paths';
import { isSafeUploadName } from '../../../lib/store/uploads';

export const prerender = false;

/**
 * Serves photos uploaded in the dashboard. They live on the persistent volume, not in the build,
 * so they are read from disk here. Only names the dashboard generated are accepted.
 */
export const GET: APIRoute = async ({ params }) => {
	const name = params.file ?? '';
	if (!isSafeUploadName(name)) return new Response('Not found', { status: 404 });
	try {
		const data = await readFile(path.join(uploadDir(), name));
		return new Response(new Uint8Array(data), {
			headers: { 'Content-Type': 'image/webp', 'Cache-Control': 'public, max-age=31536000, immutable' },
		});
	} catch {
		return new Response('Not found', { status: 404 });
	}
};
