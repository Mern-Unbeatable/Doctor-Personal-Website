import { describe, expect, test } from 'vitest';
import { localize, localizeObject, localizeRecords, mergeLocalized } from './localize';

describe('mergeLocalized', () => {
	test('a translated string replaces the English one; empty or missing keeps English', () => {
		expect(mergeLocalized({ a: 'one', b: 'two', c: 'three' }, { a: 'এক', b: '' })).toEqual({ a: 'এক', b: 'two', c: 'three' });
	});

	test('merges nested objects key by key and leaves numbers, booleans and images alone', () => {
		const base = { title: 'T', image: { src: '/a.webp', alt: 'Alt', width: 10 }, featured: true, count: 3 };
		const merged = mergeLocalized(base, { title: 'শিরোনাম', image: { alt: 'বিবরণ' } });
		expect(merged).toEqual({ title: 'শিরোনাম', image: { src: '/a.webp', alt: 'বিবরণ', width: 10 }, featured: true, count: 3 });
	});

	test('arrays merge by position, so a half-translated list never loses items', () => {
		expect(mergeLocalized(['a', 'b', 'c'], ['এ', '', 'সি'])).toEqual(['এ', 'b', 'সি']);
		expect(mergeLocalized(['a', 'b', 'c'], ['এ'])).toEqual(['এ', 'b', 'c']);
		expect(mergeLocalized(['a', 'b'], ['এ', 'বি', 'extra'])).toEqual(['এ', 'বি']);
	});

	test('arrays of records merge each record with the translation at the same position', () => {
		const base = [{ id: 'x', label: 'X', icon: 'i' }, { id: 'y', label: 'Y', icon: 'j' }];
		expect(mergeLocalized(base, [{ label: 'এক্স' }])).toEqual([{ id: 'x', label: 'এক্স', icon: 'i' }, { id: 'y', label: 'Y', icon: 'j' }]);
	});

	test('does not change the original, and ignores junk overrides', () => {
		const base = { a: { b: 'c' } };
		mergeLocalized(base, { a: { b: 'ঘ' } });
		expect(base).toEqual({ a: { b: 'c' } });
		expect(mergeLocalized(base, 42)).toEqual(base);
		expect(mergeLocalized(base, null)).toEqual(base);
		expect(mergeLocalized({ a: 'x' }, { a: 5 })).toEqual({ a: 'x' });
	});

	test('keeps functions untouched', () => {
		const fn = () => 1;
		expect(mergeLocalized({ fn }, { fn: 'nope' }).fn).toBe(fn);
	});
});

describe('localize (a whole content module)', () => {
	const base = {
		TITLE: 'Hello',
		CTA: { label: 'Book', href: '/book-appointment' },
		LINKS: [{ label: 'Home', href: '/' }, { label: 'Docs', href: 'https://example.com' }, { label: 'File', href: '/assets/a.pdf' }],
		LAYOUT: { sectionId: 'hero' },
	};

	test('English returns the module exactly as it is', () => {
		expect(localize('en', base, { TITLE: 'x' })).toBe(base);
	});

	test('Bangla merges the translation and prefixes internal links only', () => {
		const result = localize('bn', base, { TITLE: 'নমস্কার', CTA: { label: 'বুক করুন' } });
		expect(result.TITLE).toBe('নমস্কার');
		expect(result.CTA).toEqual({ label: 'বুক করুন', href: '/bn/book-appointment' });
		expect(result.LINKS.map((l) => l.href)).toEqual(['/bn', 'https://example.com', '/assets/a.pdf']);
		expect(result.LAYOUT).toEqual({ sectionId: 'hero' });
	});

	test('Bangla with no translation still gets Bangla links', () => {
		expect(localize('bn', base).CTA.href).toBe('/bn/book-appointment');
	});
});

describe('localizeObject / localizeRecords (items saved in the dashboard)', () => {
	const post = { id: 'p', title: 'Title', href: '/blog/p', sections: [{ heading: 'H', body: 'B' }], bn: { title: 'শিরোনাম', sections: [{ heading: 'শিরো' }] } };

	test('English hides the stored Bangla and keeps the English text and link', () => {
		const result = localizeObject(post, 'en');
		expect(result.title).toBe('Title');
		expect(result.href).toBe('/blog/p');
		expect('bn' in result).toBe(false);
	});

	test('Bangla uses the stored translation, falls back per field, and prefixes the link', () => {
		const result = localizeObject(post, 'bn');
		expect(result.title).toBe('শিরোনাম');
		expect(result.sections).toEqual([{ heading: 'শিরো', body: 'B' }]);
		expect(result.href).toBe('/bn/blog/p');
		expect('bn' in result).toBe(false);
	});

	test('an item that has no Bangla is the very same object in English, and English text in Bangla', () => {
		const plain = { id: 'p', title: 'Title', href: '/blog/p' };
		expect(localizeObject(plain, 'en')).toBe(plain);
		expect(localizeObject(plain, 'bn').title).toBe('Title');
	});

	test('the original is never changed', () => {
		localizeObject(post, 'bn');
		expect(post.title).toBe('Title');
		expect(post.bn.title).toBe('শিরোনাম');
	});

	test('a list is localized item by item, and is the same list when nothing changed', () => {
		expect(localizeRecords([post, { ...post, id: 'q', bn: undefined }], 'bn').map((r) => r.title)).toEqual(['শিরোনাম', 'Title']);
		const plain = [{ id: 'a' }, { id: 'b' }];
		expect(localizeRecords(plain, 'en')).toBe(plain);
	});
});
