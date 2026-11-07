import { describe, expect, test } from 'vitest';
import {
	FOOTER_COLUMNS,
	FOOTER_CONNECT,
	FOOTER_EMAIL,
	FOOTER_LAYOUT,
	FOOTER_PROFILE,
	FOOTER_SOCIALS,
} from './content';

describe('footer content', () => {
	test('exposes connect heading and email field', () => {
		expect(FOOTER_CONNECT.line1).toBe("Let's Connect");
		expect(FOOTER_CONNECT.line2).toBe('With Me');
		expect(FOOTER_EMAIL.placeholder).toBe('Enter Your Email');
	});

	test('defines profile, socials, and link columns', () => {
		expect(FOOTER_PROFILE.name).toBe('Dr. Kamrul');
		expect(FOOTER_SOCIALS).toHaveLength(4);
		expect(FOOTER_COLUMNS.map((c) => c.title)).toEqual([
			'Explore',
			'Quick Links',
			'Legal Links',
		]);
		expect(FOOTER_COLUMNS[0].links.map((l) => l.href)).toEqual([
			'/case-study',
			'/blog',
			'/areas-of-expertise',
			'/faq',
		]);
		expect(FOOTER_COLUMNS[1].links.map((l) => l.href)).toEqual([
			'/',
			'/about',
			'/services',
			'/contact',
			'/book-appointment',
			'/#reviews',
			'/#fees',
		]);
		expect(FOOTER_COLUMNS[2].links.map((l) => l.href)).toEqual(['/terms', '/privacy']);
	});

	test('exposes section landmarks', () => {
		expect(FOOTER_LAYOUT.sectionId).toBe('site-footer');
		expect(FOOTER_LAYOUT.headingId).toBe('footer-connect-heading');
	});
});
