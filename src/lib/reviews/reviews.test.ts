import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type { ReviewRecord } from '../api/backend';
import { getReviews } from './backend';
import { toReview } from './convert';
import { banglaDigits, bodyFromForm, changesFromForm, emptyReviewForm, formFromReview, latinDigits, ratingOf, validateReviewForm } from './form';

const record = (over: Partial<ReviewRecord> = {}): ReviewRecord => ({
	id: 'r1',
	doctorId: 'd',
	body: { en: 'He listened carefully.', bn: 'তিনি মন দিয়ে শুনলেন।' },
	patientName: 'Michael R.',
	label: { en: 'Patient', bn: 'রোগী' },
	rating: 5,
	ratingText: '5.0',
	hasBangla: true,
	sortOrder: 0,
	createdAt: '',
	updatedAt: '',
	...over,
});

describe('a backend review on the home page', () => {
	test('has the language, the name, the label and the rating text', () => {
		expect(toReview(record(), 'en')).toEqual({ id: 'r1', quote: 'He listened carefully.', name: 'Michael R.', role: 'Patient', rating: '5.0' });
		expect(toReview(record(), 'bn')).toMatchObject({ quote: 'তিনি মন দিয়ে শুনলেন।', role: 'রোগী' });
	});

	test('a missing Bangla text falls back to English, and no label says "Patient"', () => {
		const half = record({ body: { en: 'Only English.', bn: '' }, label: null });
		expect(toReview(half, 'bn')).toMatchObject({ quote: 'Only English.', role: 'রোগী' });
		expect(toReview(half, 'en').role).toBe('Patient');
	});
});

describe('reading the reviews on the server', () => {
	beforeEach(() => vi.stubEnv('BACKEND_API_URL', 'https://backend.test'));
	afterEach(() => {
		vi.unstubAllEnvs();
		vi.unstubAllGlobals();
	});

	test('keeps the backend\'s order and drops a malformed item', async () => {
		vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ items: [record({ id: 'new' }), { nonsense: true }, record({ id: 'old' })], total: 3 }), { status: 200 })));
		expect((await getReviews('en')).map((review) => review.id)).toEqual(['new', 'old']);
	});

	test('an unreachable backend or none at all gives an empty list', async () => {
		vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 500 })));
		expect(await getReviews('en')).toEqual([]);
		vi.stubEnv('BACKEND_API_URL', '');
		expect(await getReviews('en')).toEqual([]);
	});
});

describe('the review form', () => {
	test('a new review starts with 5 stars; the text in both languages, the name and a whole rating are needed', () => {
		expect(emptyReviewForm().rating).toBe('5');
		expect(Object.keys(validateReviewForm(emptyReviewForm())).sort()).toEqual(['bodyBn', 'bodyEn', 'patientName']);
		const full = { ...emptyReviewForm(), bodyEn: 'a', bodyBn: 'b', patientName: 'c' };
		expect(validateReviewForm(full)).toEqual({});
		for (const bad of ['0', '6', '4.8', '', 'x']) expect(Object.keys(validateReviewForm({ ...full, rating: bad })), bad).toEqual(['rating']);
	});

	test('the rating can be typed in Bangla digits', () => {
		expect(ratingOf('৪')).toBe(4);
		expect(latinDigits('৫')).toBe('5');
		expect(banglaDigits('4')).toBe('৪');
	});

	test('what is sent is the backend shape; an empty label becomes "Patient"', () => {
		const form = { ...emptyReviewForm(), bodyEn: ' Good. ', bodyBn: ' ভালো। ', patientName: ' Rahim ', rating: '4' };
		expect(bodyFromForm(form)).toEqual({ body: { en: 'Good.', bn: 'ভালো।' }, patientName: 'Rahim', label: { en: 'Patient', bn: 'রোগী' }, rating: 4 });
		expect(bodyFromForm({ ...form, labelEn: 'Parent', labelBn: 'অভিভাবক' }).label).toEqual({ en: 'Parent', bn: 'অভিভাবক' });
	});

	test('an edit sends only what changed', () => {
		const saved = record();
		const form = formFromReview(saved);
		expect(changesFromForm(saved, form)).toEqual({});
		expect(changesFromForm(saved, { ...form, rating: '3' })).toEqual({ rating: 3 });
		expect(changesFromForm(saved, { ...form, bodyBn: 'নতুন।', patientName: 'Karim' })).toEqual({ body: { en: 'He listened carefully.', bn: 'নতুন।' }, patientName: 'Karim' });
		expect(changesFromForm(record({ label: null }), formFromReview(record({ label: null })))).toEqual({ label: { en: 'Patient', bn: 'রোগী' } });
	});
});
