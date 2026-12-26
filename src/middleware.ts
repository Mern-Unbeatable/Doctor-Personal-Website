import { defineMiddleware } from 'astro:middleware';
import { loadAuthConfig, PRIVATE_HEADERS } from './lib/auth/server';
import { SESSION_COOKIE, verifySession } from './lib/auth/session';
import { mayOpenDashboardPath, mayUseAdminApi } from './lib/staff/dashboard-access';
import { resolveStaff } from './lib/staff/access';
import { readCompounders } from './lib/staff/server-store';
import { isLocalizable, splitLocale } from './lib/i18n/locale';
import { LANGUAGE_COOKIE, preferredAddress } from './lib/i18n/preference';
import { addResponsiveImages } from './lib/site/responsive-images';
import { loadResponsiveManifest } from './lib/site/responsive-manifest';
import { SECURITY_HEADERS } from './lib/site/security';

const PRIVATE_PATHS = ['/dashboard', '/login', '/logout', '/api/admin'];

function withSecurityHeaders(response: Response): Response {
	for (const [name, value] of Object.entries(SECURITY_HEADERS)) response.headers.set(name, value);
	return response;
}

/** Login redirects and refused admin calls are private too: they must not be cached or indexed. */
function withPrivateHeaders(response: Response): Response {
	withSecurityHeaders(response);
	for (const [name, value] of Object.entries(PRIVATE_HEADERS)) response.headers.set(name, value);
	return response;
}

function isPrivate(pathname: string): boolean {
	return PRIVATE_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

/**
 * Adds the security headers to every page, guards /dashboard and /api/admin, keeps private pages out of caches,
 * and serves Bangla: /bn/about is rendered by the English route /about with the language set to Bangla.
 */
const route = defineMiddleware(async (context, next) => {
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
	const session = verifySession(context.cookies.get(SESSION_COOKIE)?.value, config.secret);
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
		return withPrivateHeaders(
			new Response(JSON.stringify({ error: 'Please sign in again.' }), {
				status: 401,
				headers: { 'Content-Type': 'application/json' },
			}),
		);
	}
	if (pathname.startsWith('/dashboard') && !user) {
		return withPrivateHeaders(context.redirect('/login', 303));
	}

	if (user?.role === 'compounder') {
		if (pathname.startsWith('/api/admin') && !mayUseAdminApi(user.permissions, context.request.method, pathname)) {
			return withPrivateHeaders(
				new Response(JSON.stringify({ error: 'You do not have access to this.' }), {
					status: 403,
					headers: { 'Content-Type': 'application/json' },
				}),
			);
		}
		if (pathname.startsWith('/dashboard') && !mayOpenDashboardPath(user.permissions, pathname)) {
			return withPrivateHeaders(await next('/dashboard/restricted'));
		}
	}

	return withPrivateHeaders(await next());
});

/** The pages anyone can open get smaller copies of their photos for a small screen (see lib/site/responsive-images.ts). */
async function withSmallerPhotos(response: Response, request: Request, pathname: string): Promise<Response> {
	if (request.method !== 'GET' || response.status !== 200 || isPrivate(pathname)) return response;
	if (!response.headers.get('content-type')?.includes('text/html')) return response;
	const manifest = await loadResponsiveManifest();
	if (Object.keys(manifest).length === 0) return response;
	const html = addResponsiveImages(await response.text(), manifest);
	const headers = new Headers(response.headers);
	headers.delete('content-length');
	return new Response(html, { status: response.status, statusText: response.statusText, headers });
}

export const onRequest = defineMiddleware(async (context, next) => {
	// `route` always answers with a response (every way out of it returns one).
	const response = (await route(context, next)) as Response;
	return withSmallerPhotos(response, context.request, context.url.pathname);
});
