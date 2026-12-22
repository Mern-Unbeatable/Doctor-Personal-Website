import type { APIRoute } from 'astro';

export const prerender = false;

export const GET: APIRoute = ({ site }) => {
	const lines = ['User-agent: *', 'Allow: /', 'Disallow: /login', 'Disallow: /api/'];
	if (site) lines.push('', `Sitemap: ${new URL('/sitemap.xml', site).href}`);
	return new Response(`${lines.join('\n')}\n`, {
		headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
	});
};
