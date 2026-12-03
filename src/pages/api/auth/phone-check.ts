import type { APIRoute } from 'astro';
import { loadLoginSettings } from '../../../lib/auth/login-settings';
import { isKnownNumber } from '../../../lib/auth/phone-login';
import { createRateLimiter } from '../../../lib/auth/session';
import { isDashboardRequest, json, jsonError, MAX_PUBLIC_BODY, readJson } from '../../../lib/store/http';

export const prerender = false;

const MAX_ASKS = 60;
const WINDOW_MS = 15 * 60 * 1000;
const limiter = (globalThis as { __phoneCheckLimiter?: ReturnType<typeof createRateLimiter> }).__phoneCheckLimiter ??= createRateLimiter(MAX_ASKS, WINDOW_MS);

/**
 * The sign-up page asks, before it sends the code: is this number already registered? If it is, the visitor is sent to
 * the login instead. It tells nothing else about the number, and it is limited so it cannot be used to list numbers.
 */
export const POST: APIRoute = async ({ request, clientAddress }) => {
	if (!isDashboardRequest(request)) return jsonError(400, 'Bad request.');
	const body = (await readJson(request, MAX_PUBLIC_BODY)) as { phone?: unknown } | undefined;
	const phone = typeof body?.phone === 'string' ? body.phone : '';
	if (phone.replace(/\D/g, '').length < 6) return jsonError(400, 'Enter a mobile number.');
	let client = 'unknown';
	try {
		client = clientAddress;
	} catch {
		/* no client address available */
	}
	// Every question counts, so asking again and again is stopped.
	if (limiter.isBlocked(client)) return jsonError(429, 'Too many attempts. Please wait a few minutes and try again.');
	limiter.fail(client);
	return json({ status: 200, body: { exists: isKnownNumber(await loadLoginSettings(), phone) } });
};
