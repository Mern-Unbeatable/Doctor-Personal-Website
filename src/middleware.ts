import { defineMiddleware } from 'astro:middleware';
import { SECURITY_HEADERS } from './lib/site/security';

const ALLOWED_PATHS = new Set([
	'/',
	'/login',
	'/api/demo-registration',
	'/api/demo-registrations',
	'/api/admin-login',
	'/api/admin-logout',
	'/healthz',
	'/favicon.png',
	'/apple-touch-icon.png',
	'/drlogo.webp',
	'/robots.txt',
	'/sitemap.xml',
]);

function withSecurityHeaders(response: Response): Response {
	for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
		response.headers.set(name, value);
	}
	return response;
}

function isStaticAsset(pathname: string): boolean {
	return pathname.startsWith('/_astro/') || pathname.startsWith('/assets/');
}

export const onRequest = defineMiddleware(async (context, next) => {
	const { pathname } = context.url;
	if (!ALLOWED_PATHS.has(pathname) && !isStaticAsset(pathname)) {
		return withSecurityHeaders(context.redirect('/', 302));
	}
	return withSecurityHeaders(await next());
});
