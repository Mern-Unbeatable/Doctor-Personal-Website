import type { APIRoute } from 'astro';

export const prerender = false;

const DEFAULT_BASE_URL = 'https://doccloser-api.maktechgroup.tech';
export const ADMIN_COOKIE = 'doccloser_token';

function getBaseUrl(): string {
	const raw = process.env.BACKEND_API_URL || import.meta.env.BACKEND_API_URL || DEFAULT_BASE_URL;
	return raw.trim().replace(/\/+$/, '');
}

export const POST: APIRoute = async ({ request, cookies }) => {
	let body: Record<string, unknown>;
	try {
		body = (await request.json()) as Record<string, unknown>;
	} catch {
		return new Response(JSON.stringify({ error: 'Invalid request payload.' }), {
			status: 400,
			headers: { 'Content-Type': 'application/json' },
		});
	}

	const phoneNumber = typeof body.phoneNumber === 'string' ? body.phoneNumber.trim() : '';
	const password = typeof body.password === 'string' ? body.password : '';

	if (!phoneNumber || !password) {
		return new Response(JSON.stringify({ error: 'Please enter your phone number and password.' }), {
			status: 400,
			headers: { 'Content-Type': 'application/json' },
		});
	}

	try {
		const upstream = await fetch(`${getBaseUrl()}/api/v1/auth/login`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
			body: JSON.stringify({ phoneNumber, password }),
		});

		const data = (await upstream.json().catch(() => ({}))) as Record<string, unknown>;
		const nested = data.data && typeof data.data === 'object' ? (data.data as Record<string, unknown>) : null;
		const token =
			(typeof data.token === 'string' && data.token) ||
			(typeof data.accessToken === 'string' && data.accessToken) ||
			(nested && typeof nested.token === 'string' && nested.token) ||
			(nested && typeof nested.accessToken === 'string' && nested.accessToken) ||
			'';

		if (!upstream.ok || !token) {
			const message =
				(typeof data.message === 'string' && data.message) ||
				(typeof data.error === 'string' && data.error) ||
				'Invalid credentials. Please try again.';
			return new Response(JSON.stringify({ error: message }), {
				status: upstream.status >= 400 && upstream.status < 600 ? upstream.status : 401,
				headers: { 'Content-Type': 'application/json' },
			});
		}

		cookies.set(ADMIN_COOKIE, token, {
			path: '/',
			httpOnly: true,
			sameSite: 'lax',
			secure: import.meta.env.PROD,
			maxAge: 60 * 60 * 12,
		});

		return new Response(JSON.stringify({ ok: true }), {
			status: 200,
			headers: { 'Content-Type': 'application/json' },
		});
	} catch {
		return new Response(JSON.stringify({ error: 'Unable to reach the server right now.' }), {
			status: 502,
			headers: { 'Content-Type': 'application/json' },
		});
	}
};
