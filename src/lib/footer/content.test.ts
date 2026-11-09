import { existsSync, statSync } from 'node:fs';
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
		expect(FOOTER_CONNECT.line1).toBe('Let’s Connect');
		expect(FOOTER_CONNECT.line2).toBe('With Me');
		expect(FOOTER_EMAIL.placeholder).toBe('Enter Your Email');
	});

	test('defines profile, socials, and link columns', () => {
		expect(FOOTER_PROFILE.name).toBe('Dr. Thomas');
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
			'/services',
			'/contact',
			'/book-appointment',
			'/#fees',
		]);
		expect(FOOTER_COLUMNS[2].links.map((l) => l.href)).toEqual(['/terms', '/privacy']);
	});

	test('exposes section landmarks', () => {
		expect(FOOTER_LAYOUT.sectionId).toBe('site-footer');
		expect(FOOTER_LAYOUT.headingId).toBe('footer-connect-heading');
	});

	test('footer avatar is the dedicated square WebP portrait', () => {
		expect(FOOTER_PROFILE.image.src).toBe('/assets/footerImage.webp');
		expect(FOOTER_PROFILE.image.width).toBe(FOOTER_PROFILE.image.height);
		expect(FOOTER_PROFILE.image.alt).toContain('Dr. Thomas');
	});

	test('the served file exists, is small, and the raw PNG is not shipped', () => {
		const file = `public${FOOTER_PROFILE.image.src}`;
		expect(existsSync(file), file).toBe(true);
		expect(statSync(file).size).toBeLessThan(20_000);
		expect(existsSync('public/assets/footerImage.png')).toBe(false);
	});
});
