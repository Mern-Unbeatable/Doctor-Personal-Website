import type { APIRoute } from 'astro';

export const prerender = false;

const DEFAULT_BASE_URL = 'https://doccloser-api.maktechgroup.tech';

function getBaseUrl(): string {
	const raw = process.env.BACKEND_API_URL || import.meta.env.BACKEND_API_URL || DEFAULT_BASE_URL;
	return raw.trim().replace(/\/+$/, '');
}

function cleanText(value: unknown, max = 160): string {
	return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

export const POST: APIRoute = async ({ request }) => {
	let body: Record<string, unknown>;
	try {
		body = (await request.json()) as Record<string, unknown>;
	} catch {
		return new Response(JSON.stringify({ error: 'Invalid request payload.' }), {
			status: 400,
			headers: { 'Content-Type': 'application/json' },
		});
	}

	const name = cleanText(body.name, 120);
	const phoneNumber = cleanText(body.phoneNumber ?? body.phone, 40);
	const email = cleanText(body.email, 160);

	if (!name) {
		return new Response(JSON.stringify({ error: 'Please enter your name.' }), {
			status: 400,
			headers: { 'Content-Type': 'application/json' },
		});
	}

	if (!phoneNumber || phoneNumber.replace(/\D/g, '').length < 8) {
		return new Response(JSON.stringify({ error: 'Please enter a valid phone number.' }), {
			status: 400,
			headers: { 'Content-Type': 'application/json' },
		});
	}

	if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
		return new Response(JSON.stringify({ error: 'Please enter a valid email address.' }), {
			status: 400,
			headers: { 'Content-Type': 'application/json' },
		});
	}

	const endpoint = `${getBaseUrl()}/api/v1/leads`;
	const payload: Record<string, string> = { name, phoneNumber };
	if (email) payload.email = email;

	try {
		const upstream = await fetch(endpoint, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				Accept: 'application/json',
			},
			body: JSON.stringify(payload),
		});

		const data = (await upstream.json().catch(() => ({}))) as Record<string, unknown>;

		if (!upstream.ok) {
			const message =
				typeof data.message === 'string'
					? data.message
					: typeof data.error === 'string'
						? data.error
						: 'Could not complete your registration right now. Please try again.';
			return new Response(JSON.stringify({ error: message }), {
				status: upstream.status >= 400 && upstream.status < 600 ? upstream.status : 502,
				headers: { 'Content-Type': 'application/json' },
			});
		}

		return new Response(
			JSON.stringify({
				ok: true,
				message:
					typeof data.message === 'string'
						? data.message
						: 'Your 7-day free demo request has been received. Our team will contact you shortly.',
				data,
			}),
			{
				status: 200,
				headers: { 'Content-Type': 'application/json' },
			},
		);
	} catch {
		return new Response(
			JSON.stringify({ error: 'Unable to reach the server right now. Please try again or message us on WhatsApp.' }),
			{
				status: 502,
				headers: { 'Content-Type': 'application/json' },
			},
		);
	}
};
