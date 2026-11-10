import { defineMiddleware } from 'astro:middleware';
import { loadAuthConfig, PRIVATE_HEADERS } from './lib/auth/server';
import { SESSION_COOKIE, verifySession } from './lib/auth/session';
import { SECURITY_HEADERS } from './lib/site/security';

const PRIVATE_PATHS = ['/dashboard', '/login', '/logout', '/api/admin'];

function withSecurityHeaders(response: Response): Response {
	for (const [name, value] of Object.entries(SECURITY_HEADERS)) response.headers.set(name, value);
	return response;
}

function isPrivate(pathname: string): boolean {
	return PRIVATE_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

/** Adds the security headers to every page, guards /dashboard and /api/admin, and keeps private pages out of caches. */
export const onRequest = defineMiddleware(async (context, next) => {
	const { pathname } = context.url;
	if (!isPrivate(pathname)) return withSecurityHeaders(await next());

	const config = loadAuthConfig();
	const session = config ? verifySession(context.cookies.get(SESSION_COOKIE)?.value, config.secret) : null;
	if (session) context.locals.doctor = session;

	if (!session && pathname.startsWith('/api/admin')) {
		return new Response(JSON.stringify({ error: 'Please sign in again.' }), {
			status: 401,
			headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
		});
	}
	if (pathname.startsWith('/dashboard') && !session) {
		return context.redirect('/login', 303);
	}

	const response = withSecurityHeaders(await next());
	for (const [name, value] of Object.entries(PRIVATE_HEADERS)) response.headers.set(name, value);
	return response;
});
