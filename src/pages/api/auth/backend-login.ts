import type { APIRoute } from 'astro';
import { resolveBackendLogin } from '../../../lib/auth/backend-login';
import { backendEnabled, callBackend, setBackendCookie } from '../../../lib/auth/backend-server';
import { isSecureRequest, loadAuthConfig } from '../../../lib/auth/server';
import { createRateLimiter, SESSION_COOKIE, SESSION_MAX_AGE_SECONDS, signSession } from '../../../lib/auth/session';
import { isDashboardRequest, json, jsonError, MAX_PUBLIC_BODY, readJson } from '../../../lib/store/http';
import { readCompounders } from '../../../lib/staff/server-store';

export const prerender = false;

const MAX_FAILURES = 10;
const WINDOW_MS = 15 * 60 * 1000;
const limiter = (globalThis as { __backendLoginLimiter?: ReturnType<typeof createRateLimiter> }).__backendLoginLimiter ??= createRateLimiter(MAX_FAILURES, WINDOW_MS);

const REFUSALS = {
	code: 'That number or code is not right.',
	unregistered: 'This number is not registered.',
	inactive: 'This account is switched off. Ask the doctor to turn it on.',
} as const;

/**
 * Sign in with the backend. This server asks the backend to check the number and the code, keeps the backend's token in an
 * httpOnly cookie (page scripts never see it), and, for the doctor and a compounder, starts the dashboard's own session
 * cookie from who the backend says the person is. The patient dashboard has no server session of its own.
 */
export const POST: APIRoute = async ({ request, cookies, clientAddress }) => {
	if (!isDashboardRequest(request)) return jsonError(400, 'Bad request.');
	if (!backendEnabled()) return jsonError(503, 'The backend is not set up.');
	const config = loadAuthConfig();
	if (!config) return jsonError(503, 'Login is not set up yet. Ask the site owner to add the doctor email and password.');
	let client = 'unknown';
	try {
		client = clientAddress;
	} catch {
		/* no client address available */
	}
	if (limiter.isBlocked(client)) return jsonError(429, 'Too many attempts. Please wait a few minutes and try again.');

	const body = (await readJson(request, MAX_PUBLIC_BODY)) as { phone?: unknown; otp?: unknown } | undefined;
	const phone = typeof body?.phone === 'string' ? body.phone.trim() : '';
	const otp = typeof body?.otp === 'string' ? body.otp.trim() : '';
	if (!phone || !otp) return jsonError(400, 'Enter the phone number and the code.');

	const answer = await callBackend('/api/auth/login', { method: 'POST', body: { phone, otp } });
	const user = answer.data.user as { role?: unknown; phone?: unknown; name?: unknown } | undefined;
	const token = typeof answer.data.token === 'string' ? answer.data.token : '';
	if (answer.status === 0) return jsonError(502, 'The sign-in service cannot be reached. Please try again.');
	if (answer.status === 429) return jsonError(429, 'Too many attempts. Please wait a few minutes and try again.');
	if (answer.status < 200 || answer.status >= 300 || !token || typeof user?.role !== 'string' || typeof user.phone !== 'string') {
		limiter.fail(client);
		const refused = answer.status >= 400 && answer.status < 500;
		return json({ status: refused ? 401 : 502, body: { error: REFUSALS.code, reason: 'code' } });
	}
	const name = typeof user.name === 'string' ? user.name : '';
	const result = resolveBackendLogin({ role: user.role, phone: user.phone, name }, await readCompounders(), config.email);
	if (!result.ok) {
		// Not let in here (a switched-off compounder, say): the backend is told too, so no token is left behind.
		await callBackend('/api/auth/logout', { method: 'POST', token });
		return json({ status: 403, body: { error: result.reason === 'inactive' ? REFUSALS.inactive : REFUSALS.unregistered, reason: result.reason } });
	}
	limiter.reset(client);
	setBackendCookie(cookies, request, token, typeof answer.data.expiresAt === 'string' ? answer.data.expiresAt : undefined);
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
