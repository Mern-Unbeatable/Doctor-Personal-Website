import type { ApiResult } from './admin-api';

/** Small helpers shared by the dashboard's API routes. */

export const json = (result: ApiResult): Response =>
	new Response(JSON.stringify(result.body), {
		status: result.status,
		headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
	});

export const jsonError = (status: number, error: string): Response => json({ status, body: { error } });

/**
 * Dashboard writes must come from the dashboard's own script. A custom header cannot be sent
 * cross-site without the browser asking permission first, which blocks forged requests.
 */
export const isDashboardRequest = (request: Request): boolean => request.headers.get('x-requested-with') === 'dashboard';

/** Largest body accepted: dashboard saves can hold long articles; the public form never needs more than a few KB. */
export const MAX_ADMIN_BODY = 1_000_000;
export const MAX_PUBLIC_BODY = 20_000;

/** Parses a JSON body, or returns undefined when it is missing, malformed or larger than `maxBytes`. */
export async function readJson(request: Request, maxBytes = MAX_ADMIN_BODY): Promise<unknown | undefined> {
	const declared = Number(request.headers.get('content-length') ?? 0);
	if (declared > maxBytes) return undefined;
	try {
		const text = await request.text();
		if (new TextEncoder().encode(text).length > maxBytes) return undefined;
		return JSON.parse(text);
	} catch {
		return undefined;
	}
}
