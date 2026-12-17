import { describe, expect, test } from 'vitest';
import type { CaseStudyRecord } from '../api/backend';
import { joinBody, splitBody, toCaseStudy } from './convert';
import { bodyFromForm, formFromCaseStudy } from './form';

const record = (): CaseStudyRecord => ({
	id: '1',
	doctorId: 'd',
	slug: 'diabetes-recovery',
	title: { en: 'Diabetes recovery', bn: '' },
	imageUrl: 'https://example.test/photo.jpg',
	imageAlt: 'A visit',
	hasBangla: false,
	sortOrder: 0,
	createdAt: '',
	updatedAt: '',
	sections: [{ id: 's', heading: { en: 'The visit', bn: '' }, body: { en: 'First paragraph.\n\nSecond paragraph.', bn: '' }, sortOrder: 0 }],
	treatmentHeading: { en: 'The plan', bn: '' },
	treatmentLead: { en: 'These steps came next.', bn: '' },
	treatmentItems: [{ en: 'Daily walk', bn: '' }],
	treatmentImageUrl: 'https://example.test/plan.png',
	treatmentImageAlt: null,
	closingSections: [{ id: 'c', heading: { en: 'After six months', bn: '' }, body: { en: 'The readings stayed steady.', bn: '' }, sortOrder: 0 }],
});

describe('case study text', () => {
	test('a blank line splits the first paragraph from the rest, and joins them back', () => {
		expect(splitBody('First paragraph.\n\nSecond paragraph.')).toEqual({ body: 'First paragraph.', more: 'Second paragraph.' });
		expect(joinBody('First paragraph.', 'Second paragraph.')).toBe('First paragraph.\n\nSecond paragraph.');
	});

	test('a backend study becomes the page fields, without inventing any', () => {
		const study = toCaseStudy(record());
		expect(study.href).toBe('/case-study/diabetes-recovery');
		expect(study.sections[0]).toMatchObject({ heading: 'The visit', body: 'First paragraph.', more: 'Second paragraph.' });
		expect(study.plan.heading).toBe('The plan');
		expect(study.plan.items).toEqual(['Daily walk']);
		expect(study.closing[0]?.heading).toBe('After six months');
		expect(study.image.alt).toBe('A visit');
	});

	test('the form keeps both paragraphs in the one text box and sends them back whole', () => {
		const form = formFromCaseStudy(record());
		expect(form.sections[0]?.bodyEn).toBe('First paragraph.\n\nSecond paragraph.');
		expect(bodyFromForm(form).sections[0]?.body.en).toBe('First paragraph.\n\nSecond paragraph.');
	});
});
