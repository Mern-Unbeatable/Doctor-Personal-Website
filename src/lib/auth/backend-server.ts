/**
 * Server-only. The browser signs in to the separate backend itself; this server only asks the backend who a token belongs to
 * (so the dashboard pages, which are built on the server, can open for that person).
 */

const BACKEND_TIMEOUT_MS = 10_000;

/** BACKEND_API_URL from the environment, without a trailing slash. Empty: no backend, the website's own login is used. */
export function backendUrl(): string {
	const raw = process.env.BACKEND_API_URL ?? import.meta.env.BACKEND_API_URL ?? '';
	return String(raw).trim().replace(/\/+$/, '');
}

export const backendEnabled = (): boolean => backendUrl() !== '';

/** The address the BROWSER uses for the backend. In development it is this dev server (which passes the call on, see astro.config.mjs). */
export const browserBackendUrl = (): string => (backendEnabled() && import.meta.env.DEV ? '/__backend' : backendUrl());

/** One call to the backend. Never throws: a backend that cannot be reached comes back as status 0. */
export async function callBackend(path: string, init: { method?: string; token?: string; body?: unknown; unwrapList?: boolean } = {}): Promise<{ status: number; data: Record<string, unknown> }> {
	try {
		const response = await fetch(`${backendUrl()}${path}`, {
			method: init.method ?? 'GET',
			headers: {
				Accept: 'application/json',
				...(init.body === undefined ? {} : { 'Content-Type': 'application/json' }),
				...(init.token ? { Authorization: `Bearer ${init.token}` } : {}),
			},
			body: init.body === undefined ? undefined : JSON.stringify(init.body),
			signal: AbortSignal.timeout(BACKEND_TIMEOUT_MS),
		});
		const data = (await response.json().catch(() => ({}))) as unknown;
		const record = init.unwrapList && Array.isArray(data) ? data[0] : data;
		return { status: response.status, data: typeof record === 'object' && record !== null && !Array.isArray(record) ? (record as Record<string, unknown>) : {} };
	} catch {
		return { status: 0, data: {} };
	}
}

/** A file from the backend (the patient list PDF). Never throws. */
export async function callBackendFile(path: string, token: string): Promise<{ status: number; type: string; bytes: Uint8Array | null }> {
	try {
		const response = await fetch(`${backendUrl()}${path}`, {
			headers: { Accept: 'application/pdf', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
			signal: AbortSignal.timeout(20_000),
		});
		const bytes = new Uint8Array(await response.arrayBuffer());
		return { status: response.status, type: response.headers.get('content-type') ?? '', bytes };
	} catch {
		return { status: 0, type: '', bytes: null };
	}
}
