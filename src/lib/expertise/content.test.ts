import { describe, expect, test } from 'vitest';
import {
	EXPERTISE_CTA,
	EXPERTISE_HEADING,
	EXPERTISE_LAYOUT,
	EXPERTISE_PAGE_PATH,
} from './content';
import { EXPERTISE_CARDS, EXPERTISE_PAGE_CARDS } from './sample';

describe('expertise content', () => {
	test('exposes Figma heading and See More CTA', () => {
		expect(EXPERTISE_HEADING).toBe('Areas of Expertise');
		expect(EXPERTISE_CTA.label).toBe('See More');
		expect(EXPERTISE_CTA.href).toBe(EXPERTISE_PAGE_PATH);
		expect(EXPERTISE_PAGE_PATH).toBe('/areas-of-expertise');
	});

	test('defines three home cards and six page cards', () => {
		expect(EXPERTISE_CARDS).toHaveLength(3);
		expect(EXPERTISE_CARDS.map((c) => c.title)).toEqual([
			'Hypertension Management',
			'Heart & Thyroid Care',
			'Respiratory Conditions',
		]);
		expect(EXPERTISE_PAGE_CARDS).toHaveLength(6);
		expect(EXPERTISE_PAGE_CARDS.map((c) => c.title)).toEqual([
			'Hypertension Management',
			'Heart & Thyroid Care',
			'Respiratory Conditions',
			'Diabetes & Hypertension',
			'Preventive Health Screenings',
			'Gastrointestinal Health Care',
		]);
		for (const item of EXPERTISE_PAGE_CARDS) {
			expect(item.href).toBe(`${EXPERTISE_PAGE_PATH}/${item.slug}`);
			expect(item.intro.length).toBeGreaterThan(180);
			expect(item.sections[0]?.heading).toBe('Symptoms & Risks');
			expect(item.sections[1]?.heading.length).toBeGreaterThan(0);
			expect(item.sections[0]?.body.length).toBeGreaterThan(180);
			expect(item.splits).toHaveLength(2);
			expect(item.splits[0]?.heading.length).toBeGreaterThan(0);
			expect(item.splits[1]?.heading.length).toBeGreaterThan(0);
			expect(item.splits[0]?.imageSide).toBe('left');
			expect(item.splits[1]?.imageSide).toBe('right');
			expect(item.splits[0]?.items.length).toBeGreaterThanOrEqual(6);
			expect(item.splits[0]?.lead.length).toBeGreaterThan(20);
			expect(item.splits[1]?.closing.length).toBeGreaterThan(20);
			expect(item.note?.heading).toBe('When to Seek Care');
			expect(item.note?.body.length).toBeGreaterThan(80);
		}
		expect(new Set(EXPERTISE_PAGE_CARDS.map((item) => item.sections[1]?.heading)).size).toBe(6);
		expect(new Set(EXPERTISE_PAGE_CARDS.flatMap((item) => item.splits.map((split) => split.heading))).size).toBe(12);
		expect(EXPERTISE_PAGE_CARDS[0]?.slug).toBe('hypertension-management');
	});

	test('exposes section landmarks', () => {
		expect(EXPERTISE_LAYOUT.sectionId).toBe('expertise');
		expect(EXPERTISE_LAYOUT.headingId).toBe('expertise-heading');
	});
});
