import { isLocale, isLocalizable, localePath, splitLocale, type Locale } from './locale';

/**
 * The language a visitor chose last. It is a cookie set by the language switch, so the next visit opens in that
 * language. Nothing is remembered until the visitor uses the switch, and search engines (which have no cookie) always
 * see the normal address.
 */

export const LANGUAGE_COOKIE = 'site-lang';
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

/** The text of the cookie to set when a visitor picks a language. */
export const languageCookie = (locale: Locale): string => `${LANGUAGE_COOKIE}=${locale}; path=/; max-age=${ONE_YEAR_SECONDS}; samesite=lax`;

/** Called from the language switch in the browser. Where cookies are blocked, the page still switches: it is just not remembered. */
export function rememberLanguage(locale: Locale): void {
	try {
		document.cookie = languageCookie(locale);
	} catch {
		/* not remembered */
	}
}

/**
 * Where to send a visitor who chose Bangla but opened the English address (for example the home page), or null when
 * they should stay. Only a plain page visit is moved; the visitor who chose English is never moved.
 */
export function preferredAddress(request: { method: string; pathname: string; search: string; cookie: string | undefined }): string | null {
	if (request.method !== 'GET' && request.method !== 'HEAD') return null;
	if (request.cookie !== 'bn' || !isLocale(request.cookie)) return null;
	const { locale, path } = splitLocale(request.pathname);
	if (locale === 'bn' || !isLocalizable(path)) return null;
	return `${localePath(path, 'bn')}${request.search}`;
}
