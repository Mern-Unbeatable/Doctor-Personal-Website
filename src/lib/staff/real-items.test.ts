import { describe, expect, test } from 'vitest';
import { realWorkspaceItems, type SiteContent } from './real-items';

const CONTENT: SiteContent = {
	blog: [{ id: 'b1', title: 'Understanding diabetes' }],
	faq: [{ id: 'f1', question: 'How do I book?' }],
	services: [{ id: 's1', title: 'Diabetes care' }],
	expertise: [{ id: 'x1', title: 'Thyroid' }],
	caseStudies: [{ id: 'c1', title: 'Type 2 case' }],
	plans: [{ id: 'p1', name: 'Basic' }],
	chambers: [{ id: 'ch1', name: 'Popular Clinic', offlineFee: '৳1,000' }],
	onlineFee: '৳800',
	reviews: [{ id: 'r1', name: 'Sarah L.', quote: 'x'.repeat(100) }],
};

describe('what a compounder works on comes from the real website', () => {
	const items = realWorkspaceItems(CONTENT);

	test('blog, FAQ, packages and chambers list what is on the site', () => {
		expect(items.blog?.map((i) => i.title)).toEqual(['Understanding diabetes']);
		expect(items.faq?.map((i) => i.title)).toEqual(['How do I book?']);
		expect(items.packages?.map((i) => i.title)).toEqual(['Basic']);
		expect(items.chambers?.map((i) => i.title)).toEqual(['Popular Clinic']);
	});

	test('website content joins services, expertise and case studies', () => {
		expect(items.website?.map((i) => i.title)).toEqual(['Diabetes care', 'Thyroid', 'Type 2 case']);
	});

	test('fees show each chamber fee and the online fee', () => {
		expect(items.fees?.map((i) => i.title)).toEqual(['Popular Clinic: ৳1,000', 'Online video: ৳800']);
	});

	test('a long review is shortened', () => {
		expect(items.reviews?.[0]?.title.length).toBeLessThan(80);
	});

	test('private areas are never filled from the site', () => {
		expect(items.appointments).toBeUndefined();
		expect(items.patients).toBeUndefined();
		expect(items.documents).toBeUndefined();
		expect(items.about).toBeUndefined();
	});

	test('ids are unique and an empty list leaves the area out', () => {
		const ids = Object.values(items).flatMap((list) => list!.map((i) => i.id));
		expect(new Set(ids).size).toBe(ids.length);
		expect(realWorkspaceItems({ ...CONTENT, blog: [] }).blog).toBeUndefined();
	});
});
