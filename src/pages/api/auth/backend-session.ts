import type { APIRoute } from 'astro';
<<<<<<< HEAD
<<<<<<< HEAD
import { PATHS } from '../../../lib/api/paths';
=======
>>>>>>> 70fc930255e815e5dea15f10811a3fbae0e75b83
=======
>>>>>>> 33a6d5853229356aa7f5ce646781cd81db80e00b
import { resolveBackendLogin } from '../../../lib/auth/backend-login';
import { backendEnabled, callBackend } from '../../../lib/auth/backend-server';
import { isSecureRequest, loadAuthConfig } from '../../../lib/auth/server';
import { createRateLimiter, SESSION_COOKIE, SESSION_MAX_AGE_SECONDS, signSession } from '../../../lib/auth/session';
import { isDashboardRequest, json, jsonError, MAX_PUBLIC_BODY, readJson } from '../../../lib/store/http';
import { readCompounders } from '../../../lib/staff/server-store';

export const prerender = false;

const MAX_FAILURES = 10;
const WINDOW_MS = 15 * 60 * 1000;
const limiter = (globalThis as { __backendSessionLimiter?: ReturnType<typeof createRateLimiter> }).__backendSessionLimiter ??= createRateLimiter(MAX_FAILURES, WINDOW_MS);

const REFUSALS = {
	unregistered: 'This number is not registered.',
	inactive: 'This account is switched off. Ask the doctor to turn it on.',
} as const;

/**
 * After the browser signed in to the backend: opens the dashboard's own session for it. The browser sends the token the backend
 * gave it; this server asks the backend who that is (a token the backend does not know opens nothing) and starts the cookie
 * the dashboard pages use. The patient dashboard has no server session.
 */
export const POST: APIRoute = async ({ request, cookies, clientAddress }) => {
	if (!isDashboardRequest(request)) return jsonError(400, 'Bad request.');
	if (!backendEnabled()) return jsonError(503, 'The backend is not set up.');
	const config = loadAuthConfig();
<<<<<<< HEAD
<<<<<<< HEAD
=======
	if (!config) return jsonError(503, 'Login is not set up yet. Ask the site owner to add the doctor email and password.');
>>>>>>> 70fc930255e815e5dea15f10811a3fbae0e75b83
=======
	if (!config) return jsonError(503, 'Login is not set up yet. Ask the site owner to add the doctor email and password.');
>>>>>>> 33a6d5853229356aa7f5ce646781cd81db80e00b
	let client = 'unknown';
	try {
		client = clientAddress;
	} catch {
		/* no client address available */
	}
	if (limiter.isBlocked(client)) return jsonError(429, 'Too many attempts. Please wait a few minutes and try again.');

	const body = (await readJson(request, MAX_PUBLIC_BODY)) as { token?: unknown } | undefined;
	const token = typeof body?.token === 'string' ? body.token.trim() : '';
<<<<<<< HEAD
<<<<<<< HEAD
	const answer = token ? await callBackend(PATHS.backend.profile, { token }) : { status: 0, data: {} };
=======
	const answer = token ? await callBackend('/api/auth/profile', { token }) : { status: 0, data: {} };
>>>>>>> 70fc930255e815e5dea15f10811a3fbae0e75b83
=======
	const answer = token ? await callBackend('/api/auth/profile', { token }) : { status: 0, data: {} };
>>>>>>> 33a6d5853229356aa7f5ce646781cd81db80e00b
	const profile = answer.data as { role?: unknown; phone?: unknown; profile?: { fullName?: unknown } };
	if (answer.status !== 200 || typeof profile.role !== 'string' || typeof profile.phone !== 'string') {
		limiter.fail(client);
		return jsonError(401, 'Sign in again.');
	}
	const name = typeof profile.profile?.fullName === 'string' ? profile.profile.fullName : '';
<<<<<<< HEAD
<<<<<<< HEAD
	const result = resolveBackendLogin({ role: profile.role, phone: profile.phone, name }, await readCompounders());
=======
	const result = resolveBackendLogin({ role: profile.role, phone: profile.phone, name }, await readCompounders(), config.email);
>>>>>>> 70fc930255e815e5dea15f10811a3fbae0e75b83
=======
	const result = resolveBackendLogin({ role: profile.role, phone: profile.phone, name }, await readCompounders(), config.email);
>>>>>>> 33a6d5853229356aa7f5ce646781cd81db80e00b
	if (!result.ok) return json({ status: 403, body: { error: result.reason === 'inactive' ? REFUSALS.inactive : REFUSALS.unregistered, reason: result.reason } });
	limiter.reset(client);
	if (result.role !== 'patient') {
		cookies.set(SESSION_COOKIE, signSession(result.email, config.secret, Date.now(), SESSION_MAX_AGE_SECONDS, { role: result.role, phone: result.phone }), {
			httpOnly: true,
			secure: isSecureRequest(request),
			sameSite: 'lax',
			path: '/',
			maxAge: SESSION_MAX_AGE_SECONDS,
		});
	}
	return json({ status: 200, body: { ok: true, role: result.role, phone: result.phone, name } });
};
