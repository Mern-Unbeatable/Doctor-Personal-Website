import { describe, expect, test } from 'vitest';
import {
	CONTACT_FORM,
	CONTACT_HEADING,
	CONTACT_HOURS,
	CONTACT_LAYOUT,
	CONTACT_PAGE_CARDS,
	CONTACT_PAGE_LAYOUT,
	CONTACT_PAGE_TITLE,
	CONTACT_SERVICE_OPTIONS,
	CONTACT_SOCIALS,
	CONTACT_SUBTITLE,
} from './content';

describe('contact content', () => {
	test('exposes Figma heading and subtitle', () => {
		expect(CONTACT_HEADING).toBe('Contact Info');
		expect(CONTACT_SUBTITLE).toContain('message away');
	});

	test('defines clinic details, services, and socials', () => {
		expect(CONTACT_HOURS.entries).toEqual([]);
		expect(CONTACT_SERVICE_OPTIONS.length).toBeGreaterThan(3);
		expect(CONTACT_SOCIALS.map((s) => s.id)).toEqual(['x', 'facebook', 'instagram', 'youtube']);
		expect(CONTACT_FORM.submitLabel).toBe('Book Appointment');
	});

	test('exposes section landmarks', () => {
		expect(CONTACT_LAYOUT.sectionId).toBe('contact');
		expect(CONTACT_LAYOUT.headingId).toBe('contact-heading');
	});
});

describe('contact page content', () => {
	test('exposes Contact Me title and three info cards', () => {
		expect(CONTACT_PAGE_TITLE).toBe('Contact Me');
		expect(CONTACT_PAGE_CARDS).toHaveLength(3);
		expect(CONTACT_PAGE_CARDS.map((card) => card.id)).toEqual([
			'phone',
			'email',
			'location',
		]);
	});

	test('cards use Figma copy without em dashes', () => {
		for (const card of CONTACT_PAGE_CARDS) {
			expect(card.label).not.toMatch(/\u2014/);
			expect(card.value).toBe('');
		}
	});

	test('exposes layout ids for hero and cards', () => {
		expect(CONTACT_PAGE_LAYOUT.heroSectionId).toBe('contact-hero');
		expect(CONTACT_PAGE_LAYOUT.heroHeadingId).toBe('contact-page-heading');
		expect(CONTACT_PAGE_LAYOUT.cardsSectionId).toBe('contact-cards');
	});
});
