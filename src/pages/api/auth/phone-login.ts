import type { APIRoute } from 'astro';
import { FIXED_NUMBERS, orFixed } from '../../../lib/auth/fixed-numbers';
import { resolvePhoneLogin } from '../../../lib/auth/phone-login';
import { isSecureRequest, loadAuthConfig } from '../../../lib/auth/server';
import { createRateLimiter, SESSION_COOKIE, SESSION_MAX_AGE_SECONDS, signSession } from '../../../lib/auth/session';
import { readCompounders } from '../../../lib/staff/server-store';
import { isDashboardRequest, json, jsonError, MAX_PUBLIC_BODY, readJson } from '../../../lib/store/http';

export const prerender = false;

const MAX_FAILURES = 10;
const WINDOW_MS = 15 * 60 * 1000;
const limiter = (globalThis as { __phoneLimiter?: ReturnType<typeof createRateLimiter> }).__phoneLimiter ??= createRateLimiter(MAX_FAILURES, WINDOW_MS);

const REFUSALS = {
	code: 'That code is not right.',
	unregistered: 'This number is not registered.',
	inactive: 'This account is switched off. Ask the doctor to turn it on.',
} as const;

/**
 * Sign in with a phone number and the code. The doctor's number (DOCTOR_PHONE) opens the doctor dashboard and an active
 * compounder's number opens the compounder dashboard, and the patient number (PATIENT_PHONE) is let in as the patient.
 * Anyone else is refused. The patient dashboard is still a demonstration kept in the browser, so it gets no cookie.
 */
export const POST: APIRoute = async ({ request, cookies, clientAddress }) => {
	if (!isDashboardRequest(request)) return jsonError(400, 'Bad request.');
	const body = (await readJson(request, MAX_PUBLIC_BODY)) as { phone?: unknown; code?: unknown } | undefined;
	const phone = typeof body?.phone === 'string' ? body.phone : '';
	const code = typeof body?.code === 'string' ? body.code : '';
	const config = loadAuthConfig();
	if (!config) return jsonError(503, 'Login is not set up yet. Ask the site owner to add the doctor email and password.');
	let client = 'unknown';
	try {
		client = clientAddress;
	} catch {
		/* no client address available */
	}
	if (limiter.isBlocked(client)) return jsonError(429, 'Too many attempts. Please wait a few minutes and try again.');

	const result = resolvePhoneLogin({ doctorPhone: orFixed(process.env.DOCTOR_PHONE ?? import.meta.env.DOCTOR_PHONE, FIXED_NUMBERS.doctor), patientPhone: orFixed(process.env.PATIENT_PHONE ?? import.meta.env.PATIENT_PHONE, FIXED_NUMBERS.patient), compounderPhone: orFixed(process.env.COMPOUNDER_PHONE ?? import.meta.env.COMPOUNDER_PHONE, FIXED_NUMBERS.compounder), compounders: await readCompounders() }, phone, code, config.email);
	if (!result.ok) {
		limiter.fail(client);
		return json({ status: result.reason === 'code' ? 400 : 403, body: { error: REFUSALS[result.reason], reason: result.reason } });
	}
	limiter.reset(client);
	// The patient dashboard is still a demonstration kept in the browser: there is no server session to start.
	if (result.role === 'patient') return json({ status: 200, body: { ok: true, role: 'patient', phone: result.phone } });
	cookies.set(SESSION_COOKIE, signSession(result.email, config.secret, Date.now(), SESSION_MAX_AGE_SECONDS, { role: result.role, phone: result.phone }), {
		httpOnly: true,
		secure: isSecureRequest(request),
		sameSite: 'lax',
		path: '/',
		maxAge: SESSION_MAX_AGE_SECONDS,
	});
	return json({ status: 200, body: { ok: true, role: result.role } });
};
