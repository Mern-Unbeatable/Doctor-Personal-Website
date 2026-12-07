import type { APIRoute } from 'astro';
import { buildSitemap, getSitemapPaths } from '../lib/site/sitemap';

export const prerender = false;

export const GET: APIRoute = async ({ site, url }) =>
	new Response(buildSitemap((site ?? url).origin, await getSitemapPaths()), {
		headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
	});
