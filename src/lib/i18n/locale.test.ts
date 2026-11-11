import { describe, expect, test } from 'vitest';
import { LOCALES, alternatePath, getLocale, isLocalizable, localePath, splitLocale } from './locale';

describe('splitLocale', () => {
	test('English has no prefix, Bangla lives under /bn', () => {
		expect(splitLocale('/')).toEqual({ locale: 'en', path: '/' });
		expect(splitLocale('/about')).toEqual({ locale: 'en', path: '/about' });
		expect(splitLocale('/bn')).toEqual({ locale: 'bn', path: '/' });
		expect(splitLocale('/bn/')).toEqual({ locale: 'bn', path: '/' });
		expect(splitLocale('/bn/blog/my-post')).toEqual({ locale: 'bn', path: '/blog/my-post' });
	});

	test('a path that only starts with the letters "bn" is not Bangla', () => {
		expect(splitLocale('/bnx')).toEqual({ locale: 'en', path: '/bnx' });
		expect(splitLocale('/bn-news')).toEqual({ locale: 'en', path: '/bn-news' });
	});
});

describe('localePath', () => {
	test('English paths are left alone, and a Bangla prefix is removed', () => {
		expect(localePath('/about', 'en')).toBe('/about');
		expect(localePath('/', 'en')).toBe('/');
		expect(localePath('/bn/about', 'en')).toBe('/about');
		expect(localePath('/bn', 'en')).toBe('/');
	});

	test('Bangla paths get the /bn prefix', () => {
		expect(localePath('/', 'bn')).toBe('/bn');
		expect(localePath('/about', 'bn')).toBe('/bn/about');
		expect(localePath('/blog/a-post', 'bn')).toBe('/bn/blog/a-post');
	});

	test('keeps the query string and the #anchor', () => {
		expect(localePath('/#fees', 'bn')).toBe('/bn#fees');
		expect(localePath('/faq#parking', 'bn')).toBe('/bn/faq#parking');
		expect(localePath('/blog?page=2', 'bn')).toBe('/bn/blog?page=2');
	});

	test('never prefixes the dashboard, API, files or external links', () => {
		for (const path of ['/dashboard', '/dashboard/blog', '/login', '/logout', '/api/appointments', '/assets/doctor.webp', '/favicon.svg', '/healthz', '/sitemap.xml', '/robots.txt']) {
			expect(localePath(path, 'bn'), path).toBe(path);
		}
		for (const url of ['https://x.com', 'http://localhost', '//cdn.example/a', 'mailto:a@b.co', 'tel:+123', '#top']) {
			expect(localePath(url, 'bn'), url).toBe(url);
		}
	});

	test('is idempotent: a Bangla path is not prefixed twice', () => {
		expect(localePath('/bn/about', 'bn')).toBe('/bn/about');
		expect(localePath(localePath('/about', 'bn'), 'bn')).toBe('/bn/about');
	});
});

describe('isLocalizable', () => {
	test('is true for public pages only', () => {
		expect(isLocalizable('/')).toBe(true);
		expect(isLocalizable('/blog/some-post')).toBe(true);
		expect(isLocalizable('/dashboard/blog')).toBe(false);
		expect(isLocalizable('/api/appointments')).toBe(false);
		expect(isLocalizable('/assets/x.webp')).toBe(false);
	});
});

describe('alternatePath', () => {
	test('gives the same page in the other language', () => {
		expect(alternatePath('/about', 'bn')).toBe('/bn/about');
		expect(alternatePath('/bn/about', 'en')).toBe('/about');
		expect(alternatePath('/bn', 'en')).toBe('/');
		expect(alternatePath('/', 'bn')).toBe('/bn');
	});
});

describe('getLocale', () => {
	test('reads the language the middleware set, and defaults to English (also in tests)', () => {
		expect(getLocale({ locals: { locale: 'bn' } })).toBe('bn');
		expect(getLocale({ locals: {} })).toBe('en');
		expect(getLocale({ locals: undefined as never })).toBe('en');
		expect(getLocale({ locals: { locale: 'fr' } as never })).toBe('en');
	});

	test('lists exactly English and Bangla', () => {
		expect([...LOCALES]).toEqual(['en', 'bn']);
	});
});
