import type { APIRoute } from 'astro';
import { allowedBackendPath, BACKEND_COOKIE, backendEnabled, callBackend, clearBackendCookie } from '../../../lib/auth/backend-server';
import { isDashboardRequest, json, jsonError, readJson } from '../../../lib/store/http';

export const prerender = false;

const MAX_BODY = 200_000;

/**
 * The browser's way to the backend for a signed-in person: it calls this site, and this site adds the token from the httpOnly
 * cookie and passes the call on. Only the listed calls go through (see allowedBackendPath), so this is not an open proxy.
 */
const pass: APIRoute = async ({ request, params, cookies }) => {
	if (!backendEnabled()) return jsonError(503, 'The backend is not set up.');
	const method = request.method.toUpperCase();
	if (method !== 'GET' && !isDashboardRequest(request)) return jsonError(400, 'Bad request.');
	const path = allowedBackendPath(method, params.path ?? '');
	if (!path) return jsonError(404, 'Not found.');
	const token = cookies.get(BACKEND_COOKIE)?.value;
	if (!token) return jsonError(401, 'Not signed in.');

	let body: unknown;
	if (method === 'PATCH') {
		body = await readJson(request, MAX_BODY);
		if (body === undefined) return jsonError(400, 'Bad request.');
	}
	const answer = await callBackend(path, { method, token, body });
	// Signing out, or a token the backend no longer accepts: the cookie goes.
	if (path === '/api/auth/logout' || answer.status === 401) clearBackendCookie(cookies);
	if (answer.status === 0) return jsonError(502, 'The service cannot be reached. Please try again.');
	return json({ status: answer.status, body: answer.data });
};

export const GET = pass;
export const PATCH = pass;
export const POST = pass;
