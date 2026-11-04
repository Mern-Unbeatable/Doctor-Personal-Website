import { describe, expect, test } from 'vitest';
import { SITE_BRAND, SITE_CONTACT_CTA, SITE_NAV_LINKS } from './nav';

describe('site nav content', () => {
	test('exposes brand and contact CTA', () => {
		expect(SITE_BRAND).toBe('Dr. Kamrul');
		expect(SITE_CONTACT_CTA.label).toBe('Contact Me');
		expect(SITE_CONTACT_CTA.href).toBe('/contact');
	});

	test('lists primary navigation labels', () => {
		expect(SITE_NAV_LINKS.map((link) => link.label)).toEqual([
			'Home',
			'About',
			'Blog',
			'Services',
		]);
	});

	test('About navigates to the dedicated about page', () => {
		expect(SITE_NAV_LINKS.find((link) => link.label === 'About')?.href).toBe('/about');
	});

	test('Blog navigates to the dedicated blog page', () => {
		expect(SITE_NAV_LINKS.find((link) => link.label === 'Blog')?.href).toBe('/blog');
	});

	test('Services navigates to the dedicated services page', () => {
		expect(SITE_NAV_LINKS.find((link) => link.label === 'Services')?.href).toBe('/services');
	});

	test('Contact Me CTA opens the dedicated contact page', () => {
		expect(SITE_CONTACT_CTA.href).toBe('/contact');
	});
});

