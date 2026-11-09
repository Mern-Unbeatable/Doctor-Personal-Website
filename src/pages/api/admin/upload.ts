import type { APIRoute } from 'astro';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { slugify } from '../../../lib/dashboard/schema';
import { editingEnabled } from '../../../lib/store/server';
import { isDashboardRequest, jsonError } from '../../../lib/store/http';

export const prerender = false;

const MAX_BYTES = 12 * 1024 * 1024;
const MAX_WIDTH = 2000;

/** Saves an uploaded photo as a compressed WebP under /public/assets/uploads and returns its path and size. */
export const POST: APIRoute = async ({ request }) => {
	if (!isDashboardRequest(request)) return jsonError(400, 'Bad request.');
	if (!editingEnabled()) return jsonError(403, 'Uploading is only available when the site runs on your own computer.');

	const form = await request.formData().catch(() => null);
	const file = form?.get('file');
	if (!(file instanceof File)) return jsonError(400, 'Choose an image to upload.');
	if (!file.type.startsWith('image/')) return jsonError(415, 'That file is not an image.');
	if (file.size > MAX_BYTES) return jsonError(413, 'That image is too large (12 MB maximum).');

	try {
		const input = Buffer.from(await file.arrayBuffer());
		const { data, info } = await sharp(input)
			.rotate()
			.resize({ width: MAX_WIDTH, withoutEnlargement: true })
			.webp({ quality: 82 })
			.toBuffer({ resolveWithObject: true });

		const base = slugify(file.name.replace(/\.[^.]+$/, '')).slice(0, 40);
		const name = `${base}-${Math.random().toString(36).slice(2, 8)}.webp`;
		const dir = path.join(process.cwd(), 'public', 'assets', 'uploads');
		await mkdir(dir, { recursive: true });
		await writeFile(path.join(dir, name), data);

		return new Response(JSON.stringify({ src: `/assets/uploads/${name}`, width: info.width, height: info.height }), {
			status: 201,
			headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
		});
	} catch {
		return jsonError(422, 'That image could not be read. Try a JPG, PNG or WebP file.');
	}
};
