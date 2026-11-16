import { defineMiddleware } from 'astro:middleware';
import { loadAuthConfig, PRIVATE_HEADERS } from './lib/auth/server';
import { SESSION_COOKIE, verifySession } from './lib/auth/session';
import { mayOpenDashboardPath, mayUseAdminApi } from './lib/staff/dashboard-access';
import { resolveStaff } from './lib/staff/access';
import { readCompounders } from './lib/staff/server-store';
import { isLocalizable, splitLocale } from './lib/i18n/locale';
import { LANGUAGE_COOKIE, preferredAddress } from './lib/i18n/preference';
import { SECURITY_HEADERS } from './lib/site/security';

const PRIVATE_PATHS = ['/dashboard', '/login', '/logout', '/api/admin'];

function withSecurityHeaders(response: Response): Response {
	for (const [name, value] of Object.entries(SECURITY_HEADERS)) response.headers.set(name, value);
	return response;
}

function isPrivate(pathname: string): boolean {
	return PRIVATE_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

/**
 * Adds the security headers to every page, guards /dashboard and /api/admin, keeps private pages out of caches,
 * and serves Bangla: /bn/about is rendered by the English route /about with the language set to Bangla.
 */
export const onRequest = defineMiddleware(async (context, next) => {
	const { pathname } = context.url;
	const { locale, path } = splitLocale(pathname);
	// A page that says "not found" is a rewrite to /404, which runs this again: it keeps the language the visitor asked for.
	const rewritten = context.locals.locale !== undefined;

	// A visitor who chose Bangla last time opens the Bangla version of the page.
	const preferred = rewritten ? null : preferredAddress({ method: context.request.method, pathname, search: context.url.search, cookie: context.cookies.get(LANGUAGE_COOKIE)?.value });
	if (preferred) return withSecurityHeaders(context.redirect(preferred, 302));

	// Every page knows its language and its language-free address (used by the language switch and hreflang).
	if (!rewritten) {
		context.locals.locale = locale === 'bn' && isLocalizable(path) ? 'bn' : 'en';
		context.locals.pathname = context.locals.locale === 'bn' ? path : pathname;
	}

	if (context.locals.locale === 'bn') return withSecurityHeaders(await next(path));
	if (!isPrivate(pathname)) return withSecurityHeaders(await next());

	const config = loadAuthConfig();
	const session = config ? verifySession(context.cookies.get(SESSION_COOKIE)?.value, config.secret) : null;
	let user: App.Locals['user'] | null = null;
	if (session?.role === 'admin') {
		user = { role: 'admin', email: session.email, name: '', permissions: {} };
		context.locals.doctor = { email: session.email };
	} else if (session?.phone) {
		// A compounder keeps their access only while the doctor keeps them in the list and switched on.
		const staff = resolveStaff(await readCompounders(), session.phone);
		if (staff.state === 'ok') user = { role: 'compounder', email: session.email, name: staff.compounder.name, phone: session.phone, permissions: staff.compounder.permissions };
	}
	if (user) context.locals.user = user;

	if (!user && pathname.startsWith('/api/admin')) {
		return new Response(JSON.stringify({ error: 'Please sign in again.' }), {
			status: 401,
			headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
		});
	}
	if (pathname.startsWith('/dashboard') && !user) {
		return context.redirect('/login', 303);
	}

	if (user?.role === 'compounder') {
		if (pathname.startsWith('/api/admin') && !mayUseAdminApi(user.permissions, context.request.method, pathname)) {
			return new Response(JSON.stringify({ error: 'You do not have access to this.' }), {
				status: 403,
				headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
			});
		}
		if (pathname.startsWith('/dashboard') && !mayOpenDashboardPath(user.permissions, pathname)) {
			const restricted = withSecurityHeaders(await next('/dashboard/restricted'));
			for (const [name, value] of Object.entries(PRIVATE_HEADERS)) restricted.headers.set(name, value);
			return restricted;
		}
	}

	const response = withSecurityHeaders(await next());
	for (const [name, value] of Object.entries(PRIVATE_HEADERS)) response.headers.set(name, value);
	return response;
});
