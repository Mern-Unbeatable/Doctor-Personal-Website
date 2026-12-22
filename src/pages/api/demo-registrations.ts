import type { APIRoute } from 'astro';
import { ADMIN_COOKIE } from './admin-login';

export const prerender = false;

const DEFAULT_BASE_URL = 'https://doccloser-api.maktechgroup.tech';

function getBaseUrl(): string {
	const raw = process.env.BACKEND_API_URL || import.meta.env.BACKEND_API_URL || DEFAULT_BASE_URL;
	return raw.trim().replace(/\/+$/, '');
}

function asString(value: unknown): string {
	return typeof value === 'string' ? value.trim() : '';
}

export const GET: APIRoute = async ({ cookies, url }) => {
	const token = cookies.get(ADMIN_COOKIE)?.value;
	if (!token) {
		return new Response(JSON.stringify({ error: 'Unauthorized' }), {
			status: 401,
			headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
		});
	}

	const page = Math.max(1, Number.parseInt(url.searchParams.get('page') || '1', 10) || 1);
	const limit = Math.min(100, Math.max(1, Number.parseInt(url.searchParams.get('limit') || '10', 10) || 10));

	try {
		const upstream = await fetch(`${getBaseUrl()}/api/v1/leads?page=${page}&limit=${limit}`, {
			headers: {
				Accept: 'application/json',
				Authorization: `Bearer ${token}`,
			},
		});

		if (upstream.status === 401 || upstream.status === 403) {
			cookies.delete(ADMIN_COOKIE, { path: '/' });
			return new Response(JSON.stringify({ error: 'Session expired. Please sign in again.' }), {
				status: 401,
				headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
			});
		}

		const data = (await upstream.json().catch(() => ({}))) as unknown;
		if (!upstream.ok) {
			return new Response(JSON.stringify({ error: 'Could not load demo registrations.' }), {
				status: upstream.status >= 400 && upstream.status < 600 ? upstream.status : 502,
				headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
			});
		}

		const obj = data && typeof data === 'object' ? (data as Record<string, unknown>) : null;
		const rawList = Array.isArray(data)
			? data
			: obj && Array.isArray(obj.data)
				? (obj.data as unknown[])
				: obj && Array.isArray(obj.leads)
					? (obj.leads as unknown[])
					: obj && Array.isArray(obj.items)
						? (obj.items as unknown[])
						: [];

		const items = rawList
			.filter((entry): entry is Record<string, unknown> => Boolean(entry && typeof entry === 'object'))
			.map((entry, index) => ({
				id: asString(entry.id) || asString(entry._id) || String(index + 1),
				name: asString(entry.name),
				phone: asString(entry.phoneNumber) || asString(entry.phone),
				email: asString(entry.email),
				createdAt: asString(entry.createdAt),
			}));

		const metaObj = obj && obj.meta && typeof obj.meta === 'object' ? (obj.meta as Record<string, unknown>) : null;
		const total = typeof metaObj?.total === 'number' ? metaObj.total : items.length;
		const currentPage = typeof metaObj?.page === 'number' ? metaObj.page : page;
		const pageLimit = typeof metaObj?.limit === 'number' ? metaObj.limit : limit;
		const totalPages =
			typeof metaObj?.totalPages === 'number' ? metaObj.totalPages : Math.max(1, Math.ceil(total / pageLimit));

		return new Response(
			JSON.stringify({
				items,
				meta: { page: currentPage, limit: pageLimit, total, totalPages },
			}),
			{
				status: 200,
				headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
			},
		);
	} catch {
		return new Response(JSON.stringify({ error: 'Unable to reach the server right now.' }), {
			status: 502,
			headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
		});
	}
};

export const DELETE: APIRoute = async ({ cookies, url }) => {
	const token = cookies.get(ADMIN_COOKIE)?.value;
	if (!token) {
		return new Response(JSON.stringify({ error: 'Unauthorized' }), {
			status: 401,
			headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
		});
	}

	const id = url.searchParams.get('id')?.trim() ?? '';
	if (!id) {
		return new Response(JSON.stringify({ error: 'Missing lead id.' }), {
			status: 400,
			headers: { 'Content-Type': 'application/json' },
		});
	}

	try {
		const upstream = await fetch(`${getBaseUrl()}/api/v1/leads/${encodeURIComponent(id)}`, {
			method: 'DELETE',
			headers: {
				Accept: 'application/json',
				Authorization: `Bearer ${token}`,
			},
		});

		if (upstream.status === 401 || upstream.status === 403) {
			cookies.delete(ADMIN_COOKIE, { path: '/' });
			return new Response(JSON.stringify({ error: 'Session expired. Please sign in again.' }), {
				status: 401,
				headers: { 'Content-Type': 'application/json' },
			});
		}

		if (!upstream.ok) {
			const data = (await upstream.json().catch(() => ({}))) as Record<string, unknown>;
			const message = typeof data.message === 'string' ? data.message : 'Could not delete lead.';
			return new Response(JSON.stringify({ error: message }), {
				status: upstream.status >= 400 && upstream.status < 600 ? upstream.status : 502,
				headers: { 'Content-Type': 'application/json' },
			});
		}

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
