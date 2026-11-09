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

export async function readJson(request: Request): Promise<unknown | undefined> {
	try {
		return await request.json();
	} catch {
		return undefined;
	}
}
