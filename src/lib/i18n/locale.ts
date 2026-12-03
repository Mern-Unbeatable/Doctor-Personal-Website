/**
 * Languages. English lives at the normal address (/about); Bangla lives under /bn (/bn/about).
 * Pages are written once: the middleware rewrites /bn/... to the English route and records the language.
 */

export const LOCALES = ['en', 'bn'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'en';

export const LOCALE_INFO: Record<Locale, { short: string; name: string; ogLocale: string }> = {
	en: { short: 'EN', name: 'English', ogLocale: 'en_US' },
	bn: { short: 'বাং', name: 'বাংলা', ogLocale: 'bn_BD' },
};

const BN_PREFIX = '/bn';

/** Private pages, the API and files are the same in every language. */
const NOT_TRANSLATED = /^\/(dashboard|login|signup|logout|api|assets|_astro|healthz|sitemap\.xml|favicon|robots\.txt)(\/|\.|$)/;

export function isLocale(value: unknown): value is Locale {
	return typeof value === 'string' && (LOCALES as readonly string[]).includes(value);
}

/** Splits an incoming address into its language and the English route that serves it. */
export function splitLocale(pathname: string): { locale: Locale; path: string } {
	if (pathname === BN_PREFIX || pathname === `${BN_PREFIX}/`) return { locale: 'bn', path: '/' };
	if (pathname.startsWith(`${BN_PREFIX}/`)) return { locale: 'bn', path: pathname.slice(BN_PREFIX.length) };
	return { locale: 'en', path: pathname };
}

const hasFileExtension = (path: string) => /\.[a-z0-9]{2,5}$/i.test(path.split('/').pop() ?? '');

export function isLocalizable(path: string): boolean {
	return path.startsWith('/') && !path.startsWith('//') && !NOT_TRANSLATED.test(path) && !hasFileExtension(path);
}

/** Turns an internal link into the link for `locale`. External links, files and private pages are returned as they are. */
export function localePath(href: string, locale: Locale): string {
	if (!href.startsWith('/') || href.startsWith('//')) return href;
	const match = /^([^?#]*)(.*)$/.exec(href)!;
	const { path: bare } = splitLocale(match[1] || '/');
	const rest = match[2] ?? '';
	if (!isLocalizable(bare)) return href;
	if (locale === 'bn') return `${bare === '/' ? BN_PREFIX : BN_PREFIX + bare}${rest}`;
	return `${bare}${rest}`;
}

/** The same page in another language, for the language switch and for hreflang links. */
export function alternatePath(pathname: string, to: Locale): string {
	return localePath(splitLocale(pathname).path, to);
}

/** The language of the current request. Falls back to English, which is also what component tests get. */
export function getLocale(astro: { locals?: { locale?: unknown } }): Locale {
	const value = astro.locals?.locale;
	return isLocale(value) ? value : DEFAULT_LOCALE;
}
