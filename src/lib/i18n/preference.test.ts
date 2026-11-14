import { describe, expect, test } from 'vitest';
import { languageCookie, LANGUAGE_COOKIE, preferredAddress } from './preference';

const visit = (pathname: string, cookie: string | undefined, method = 'GET', search = '') => preferredAddress({ method, pathname, search, cookie });

describe('opening the site in the language the visitor chose', () => {
	test('a visitor who chose Bangla is sent from an English page to the same Bangla page', () => {
		expect(visit('/', 'bn')).toBe('/bn');
		expect(visit('/about', 'bn')).toBe('/bn/about');
		expect(visit('/blog', 'bn', 'GET', '?page=2')).toBe('/bn/blog?page=2');
	});

	test('a visitor who chose English, or nothing yet, stays', () => {
		expect(visit('/', 'en')).toBeNull();
		expect(visit('/', undefined)).toBeNull();
		expect(visit('/', 'fr')).toBeNull();
	});

	test('a Bangla address stays as it is', () => {
		expect(visit('/bn', 'bn')).toBeNull();
		expect(visit('/bn/about', 'bn')).toBeNull();
	});

	test('private pages, the API and files are never moved', () => {
		for (const path of ['/dashboard', '/login', '/api/appointments', '/assets/a.webp', '/sitemap.xml', '/healthz']) expect(visit(path, 'bn'), path).toBeNull();
	});

	test('only a page visit is moved, not a form or an API call', () => {
		expect(visit('/about', 'bn', 'POST')).toBeNull();
		expect(visit('/about', 'bn', 'HEAD')).toBe('/bn/about');
	});
});

describe('the cookie', () => {
	test('lasts a year and works on every page', () => {
		expect(languageCookie('bn')).toBe(`${LANGUAGE_COOKIE}=bn; path=/; max-age=31536000; samesite=lax`);
	});
});
