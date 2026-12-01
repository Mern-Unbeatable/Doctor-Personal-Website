import type { APIRoute } from 'astro';
import { loadAuthConfig } from '../../../lib/auth/server';
import { SESSION_COOKIE, verifySession } from '../../../lib/auth/session';
import { resolveStaff } from '../../../lib/staff/access';
import { readCompounders } from '../../../lib/staff/server-store';

export const prerender = false;

/**
 * Who is signed in, for the website's navigation bar: the doctor or a compounder (the server session), or nobody.
 * The pages themselves are the same for everyone (they can be cached), so the bar asks here instead.
 * A compounder counts only while the doctor keeps them in the list and switched on, as on the dashboard.
 */
export const GET: APIRoute = async ({ cookies }) => {
	const config = loadAuthConfig();
	const session = config ? verifySession(cookies.get(SESSION_COOKIE)?.value, config.secret) : null;
	let role: 'admin' | 'compounder' | null = null;
	if (session?.role === 'admin') role = 'admin';
	else if (session?.phone && resolveStaff(await readCompounders(), session.phone).state === 'ok') role = 'compounder';
	return new Response(JSON.stringify({ role }), {
		status: 200,
		headers: { 'Content-Type': 'application/json', 'Cache-Control': 'private, no-store' },
	});
};
