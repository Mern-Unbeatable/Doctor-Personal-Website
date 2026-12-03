import type { APIRoute } from 'astro';
import { loadLoginSettings } from '../../../lib/auth/login-settings';
import { checkName } from '../../../lib/auth/patient-accounts';
import { isKnownNumber } from '../../../lib/auth/phone-login';
import { registerPatient } from '../../../lib/auth/register-patient';
import { createRateLimiter } from '../../../lib/auth/session';
import { MOCK_OTP } from '../../../lib/auth-ui/otp';
import { isDashboardRequest, json, jsonError, MAX_PUBLIC_BODY, readJson } from '../../../lib/store/http';

export const prerender = false;

const MAX_FAILURES = 10;
const WINDOW_MS = 15 * 60 * 1000;
const limiter = (globalThis as { __signupLimiter?: ReturnType<typeof createRateLimiter> }).__signupLimiter ??= createRateLimiter(MAX_FAILURES, WINDOW_MS);

/**
 * A new patient signs up with a name, a mobile number and the code. A number that is already registered is not signed up
 * again (the answer says so, and the page sends the person to the login). Only patients sign up here: the doctor comes
 * from the server settings and a compounder is added by the doctor.
 */
export const POST: APIRoute = async ({ request, clientAddress }) => {
	if (!isDashboardRequest(request)) return jsonError(400, 'Bad request.');
	const body = (await readJson(request, MAX_PUBLIC_BODY)) as { phone?: unknown; name?: unknown; code?: unknown } | undefined;
	const phone = typeof body?.phone === 'string' ? body.phone : '';
	const code = typeof body?.code === 'string' ? body.code : '';
	let client = 'unknown';
	try {
		client = clientAddress;
	} catch {
		/* no client address available */
	}
	if (limiter.isBlocked(client)) return jsonError(429, 'Too many attempts. Please wait a few minutes and try again.');

	const name = checkName(body?.name);
	if (!name.ok) return json({ status: 400, body: { error: 'Enter your full name.', reason: 'name' } });
	if (phone.replace(/\D/g, '').length < 6) return json({ status: 400, body: { error: 'Enter a mobile number.', reason: 'phone' } });
	if (code !== MOCK_OTP) {
		limiter.fail(client);
		return json({ status: 400, body: { error: 'That code is not right.', reason: 'code' } });
	}
	if (isKnownNumber(await loadLoginSettings(), phone)) return json({ status: 409, body: { error: 'This number is already registered. Please log in.', reason: 'exists' } });

	const result = await registerPatient(name.name, phone);
	if (!result.created) return json({ status: 409, body: { error: 'This number is already registered. Please log in.', reason: 'exists' } });
	limiter.reset(client);
	return json({ status: 200, body: { ok: true, role: 'patient', phone: result.phone } });
};
