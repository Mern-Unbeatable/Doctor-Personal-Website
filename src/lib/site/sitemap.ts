import { getBlogPosts, getCaseStudies, getExpertise, getServices } from '../store/collections';

const STATIC_PATHS = ['/', '/about', '/services', '/blog', '/case-study', '/areas-of-expertise', '/faq', '/contact', '/book-appointment', '/privacy', '/terms'];

/** Every public address: the fixed pages plus a page for each saved post, study, service and area. */
export function getSitemapPaths(): string[] {
	const detail = [...getBlogPosts(), ...getCaseStudies(), ...getServices(), ...getExpertise()].map((item) => item.href);
	return [...new Set([...STATIC_PATHS, ...detail])];
}

const escapeXml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function buildSitemap(origin: string, paths: readonly string[]): string {
	const base = origin.replace(/\/+$/, '');
	const urls = paths.map((p) => `\t<url><loc>${escapeXml(base + p)}</loc></url>`).join('\n');
	return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}
