import type { APIRoute } from 'astro';
import { isSecureRequest, loadAuthConfig } from '../../../lib/auth/server';
import { SESSION_COOKIE, SESSION_MAX_AGE_SECONDS, signSession } from '../../../lib/auth/session';
import { phoneLoginAllowed } from '../../../lib/auth-ui/doctor-login';
import { isDashboardRequest, json, jsonError, MAX_PUBLIC_BODY, readJson } from '../../../lib/store/http';

export const prerender = false;

/**
 * Doctor sign-in by phone number, for your own computer only (see lib/auth-ui/doctor-login.ts). On a live site this
 * always answers 403 and the doctor uses the email and password page.
 */
export const POST: APIRoute = async ({ request, cookies }) => {
	if (!isDashboardRequest(request)) return jsonError(400, 'Bad request.');
	const body = (await readJson(request, MAX_PUBLIC_BODY)) as { phone?: unknown } | undefined;
	const phone = typeof body?.phone === 'string' ? body.phone : '';
	const config = loadAuthConfig();
	if (!config || !phoneLoginAllowed({ dev: import.meta.env.DEV, doctorPhone: process.env.DOCTOR_PHONE }, phone)) {
		return jsonError(403, 'Phone sign-in is not available here. Use the email and password page.');
	}
	cookies.set(SESSION_COOKIE, signSession(config.email, config.secret), {
		httpOnly: true,
		secure: isSecureRequest(request),
		sameSite: 'lax',
		path: '/',
		maxAge: SESSION_MAX_AGE_SECONDS,
	});
	return json({ status: 200, body: { ok: true } });
};
