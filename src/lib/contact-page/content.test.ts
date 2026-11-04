import { describe, expect, test } from 'vitest';
import {
	CONTACT_PAGE_CARDS,
	CONTACT_PAGE_LAYOUT,
	CONTACT_PAGE_TITLE,
} from './content';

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
			expect(card.value.length).toBeGreaterThan(0);
		}
		expect(CONTACT_PAGE_CARDS[0]?.value).toBe('+6232 1151 2211');
		expect(CONTACT_PAGE_CARDS[1]?.value).toBe('hello@drkamrul.com');
		expect(CONTACT_PAGE_CARDS[2]?.value).toBe('California, US');
	});

	test('exposes layout ids for hero and cards', () => {
		expect(CONTACT_PAGE_LAYOUT.heroSectionId).toBe('contact-hero');
		expect(CONTACT_PAGE_LAYOUT.heroHeadingId).toBe('contact-page-heading');
		expect(CONTACT_PAGE_LAYOUT.cardsSectionId).toBe('contact-cards');
	});
});
