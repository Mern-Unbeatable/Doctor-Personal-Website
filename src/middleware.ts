import { defineMiddleware } from 'astro:middleware';

const IMMUTABLE_ASSET = /^\/_astro\//;
const API_PATH = /^\/api\//;

export const onRequest = defineMiddleware(async (context, next) => {
	const response = await next();
	const { pathname } = context.url;

	response.headers.set('X-Content-Type-Options', 'nosniff');
	response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
	response.headers.set('X-Frame-Options', 'DENY');
	response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

	if (IMMUTABLE_ASSET.test(pathname)) {
		response.headers.set('Cache-Control', 'public, max-age=31536000, immutable');
	} else if (pathname.startsWith('/assets/')) {
		// Fingerprinted photos are rare; long CDN cache + SWR keeps TTFB tiny at scale.
		response.headers.set('Cache-Control', 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400');
	} else if (!API_PATH.test(pathname) && response.status === 200) {
		response.headers.set(
			'Cache-Control',
			'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400',
		);
	}

	return response;
});
