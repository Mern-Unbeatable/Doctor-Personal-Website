import { describe, expect, test } from 'vitest';
import {
	SERVICES_DETAIL_INCLUDES_HEADING,
	SERVICES_PAGE_CARDS,
	SERVICES_PAGE_INTRO,
	SERVICES_PAGE_LAYOUT,
	SERVICES_PAGE_TITLE,
	getServiceBySlug,
} from './content';

describe('services page content', () => {
	test('exposes Figma page title and intro', () => {
		expect(SERVICES_PAGE_TITLE).toBe('My Services');
		expect(SERVICES_PAGE_INTRO.length).toBeGreaterThan(40);
		expect(SERVICES_DETAIL_INCLUDES_HEADING).toBe('What This Service Includes');
	});

	test('lists six service cards matching Figma', () => {
		expect(SERVICES_PAGE_CARDS).toHaveLength(6);
		expect(SERVICES_PAGE_CARDS.map((card) => card.title)).toEqual([
			'General Medicine Consultation',
			'Chronic Disease Management',
			'Preventive Healthcare',
			'Lifestyle & Wellness Guidance',
			'Diabetes Screening & Management',
			'Preventive Health Checkups',
		]);
	});

	test('each card links to its detail slug with shared detail shape', () => {
		for (const card of SERVICES_PAGE_CARDS) {
			expect(card.href).toBe(`/services/${card.slug}`);
			expect(card.paragraphs.length).toBeGreaterThanOrEqual(3);
			expect(card.includes.length).toBeGreaterThanOrEqual(6);
			expect(card.audience.items.length).toBeGreaterThanOrEqual(5);
			expect(card.approach.length).toBeGreaterThan(40);
			expect(card.approachMore.length).toBeGreaterThan(100);
			expect(card.approachMore).not.toBe(card.approach);
			expect(card.whyChoose.items.length).toBeGreaterThanOrEqual(5);
			expect(card.whyChoose.heading).toContain('Why Choose');
		}
	});

	test('resolves services by slug', () => {
		const service = getServiceBySlug('general-medicine-consultation');
		expect(service?.title).toBe('General Medicine Consultation');
		expect(service?.includes[0]).toContain('Comprehensive health assessments');
		expect(service?.audience.items[0]).toContain('primary care');
		expect(service?.whyChoose.heading).toBe('Why Choose General Medicine Consultation');
		expect(getServiceBySlug('missing')).toBeUndefined();
	});


	test('exposes landmark ids', () => {
		expect(SERVICES_PAGE_LAYOUT.heroSectionId).toBe('services-hero');
		expect(SERVICES_PAGE_LAYOUT.gridSectionId).toBe('services-grid');
		expect(SERVICES_PAGE_LAYOUT.detailSectionId).toBe('service-detail');
	});

	test('added lines are unique within each list and do not repeat the originals', () => {
		for (const card of SERVICES_PAGE_CARDS) {
			for (const list of [card.paragraphs, card.includes, card.audience.items, card.whyChoose.items]) {
				expect(new Set(list).size, card.slug).toBe(list.length);
			}
		}
	});
});
