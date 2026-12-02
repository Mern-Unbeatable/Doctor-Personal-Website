import type { APIRoute } from 'astro';
import { createRateLimiter } from '../../lib/auth/session';
import { createWebsiteAppointment } from '../../lib/store/admin-api';
import { json, jsonError, MAX_PUBLIC_BODY, readJson } from '../../lib/store/http';

export const prerender = false;

// Per server instance: 10 booking requests per visitor per hour (a clinic waiting room can share one address).
// Applied on the live site only, so repeated local testing is never locked out.
const limiter = (globalThis as { __bookingLimiter?: ReturnType<typeof createRateLimiter> }).__bookingLimiter ??=
	createRateLimiter(10, 60 * 60 * 1000);

/** Public booking form. Saves a pending appointment the doctor sees in the dashboard. */
export const POST: APIRoute = async ({ request, clientAddress }) => {
	let client = 'unknown';
	try {
		client = clientAddress;
	} catch {
		/* no client address available */
	}
	if (import.meta.env.PROD) {
		if (limiter.isBlocked(client)) return jsonError(429, 'Too many requests. Please try again later.');
		limiter.fail(client);
	}

	const body = (await readJson(request, MAX_PUBLIC_BODY)) as Record<string, unknown> | undefined;
	if (!body || typeof body !== 'object') return jsonError(400, 'Invalid request.');
	const text = (key: string) => (typeof body[key] === 'string' ? (body[key] as string) : '');

	return json(
		await createWebsiteAppointment({
			name: text('name'),
			email: text('email'),
			phone: text('phone'),
			date: text('date'),
			service: text('service'),
			message: text('message'),
			chamber: text('chamber'),
			time: text('time'),
			website: text('website'),
		}),
	);
};
