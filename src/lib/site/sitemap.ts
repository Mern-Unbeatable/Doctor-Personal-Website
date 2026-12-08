import { LOCALES, localePath } from '../i18n/locale';
import { getServices } from '../services-page/backend';
import { getBlogPosts } from '../blog/backend';
import { getExpertise } from '../expertise/backend';
import { getCaseStudies } from '../case-studies/backend';

const STATIC_PATHS = ['/', '/about', '/services', '/blog', '/case-study', '/areas-of-expertise', '/faq', '/contact', '/book-appointment', '/privacy', '/terms'];

/** Every public address: the fixed pages plus a page for each saved post, study, service and area. */
export async function getSitemapPaths(): Promise<string[]> {
	const detail = [...(await getBlogPosts()), ...(await getCaseStudies()), ...(await getServices()), ...(await getExpertise())].map((item) => item.href);
	return [...new Set([...STATIC_PATHS, ...detail])];
}

const escapeXml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Every page is listed in English and in Bangla, and each entry points at both, so search engines show the right one. */
export function buildSitemap(origin: string, paths: readonly string[]): string {
	const base = origin.replace(/\/+$/, '');
	const entries = paths.flatMap((path) => {
		const addresses = LOCALES.map((locale) => ({ locale, url: escapeXml(base + localePath(path, locale)) }));
		const links = addresses.map(({ locale, url }) => `<xhtml:link rel="alternate" hreflang="${locale}" href="${url}"/>`).join('');
		return addresses.map(({ url }) => `\t<url><loc>${url}</loc>${links}</url>`);
	});
	const lines = [
		'<?xml version="1.0" encoding="UTF-8"?>',
		'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
		...entries,
		'</urlset>',
	];
	return `${lines.join('\n')}\n`;
}
