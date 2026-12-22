import type { APIRoute } from 'astro';
import { ADMIN_COOKIE } from './admin-login';

export const prerender = false;

export const POST: APIRoute = async ({ cookies }) => {
	cookies.delete(ADMIN_COOKIE, { path: '/' });
	return new Response(JSON.stringify({ ok: true }), {
		status: 200,
		headers: { 'Content-Type': 'application/json' },
	});
};
