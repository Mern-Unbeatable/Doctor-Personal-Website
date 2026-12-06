import { describe, expect, test } from 'vitest';
import type { FaqRecord } from '../api/backend';
import { bodyFromForm, changesFromForm, emptyFaqForm, faqProblemText, formFromFaq, neighbour, validateFaqForm } from './form';

const record = (id: string, sortOrder: number, extra: Partial<FaqRecord> = {}): FaqRecord => ({
	id,
	doctorId: 'd1',
	question: { en: `Question ${id}?`, bn: `প্রশ্ন ${id}?` },
	answer: { en: `Answer ${id}.`, bn: `উত্তর ${id}।` },
	sortOrder,
	onHomePage: true,
	createdAt: '2026-12-06T00:00:00.000Z',
	updatedAt: '2026-12-06T00:00:00.000Z',
	...extra,
});

describe('the FAQ form', () => {
	test('a new question starts empty and on the home page', () => {
		expect(emptyFaqForm()).toEqual({ questionEn: '', questionBn: '', answerEn: '', answerBn: '', onHomePage: true });
	});

	test('all four texts are needed, and each missing one says which', () => {
		expect(Object.keys(validateFaqForm(emptyFaqForm())).sort()).toEqual(['answerBn', 'answerEn', 'questionBn', 'questionEn']);
		expect(validateFaqForm({ ...emptyFaqForm(), questionEn: 'a', questionBn: 'b', answerEn: 'c', answerBn: '  ' })).toEqual({ answerBn: 'Please write the answer in Bangla.' });
		expect(validateFaqForm({ questionEn: 'a', questionBn: 'b', answerEn: 'c', answerBn: 'd', onHomePage: false })).toEqual({});
	});

	test('the body sent to add a question is the backend shape, with the texts trimmed', () => {
		const body = bodyFromForm({ questionEn: ' How? ', questionBn: ' কীভাবে? ', answerEn: ' Like this. ', answerBn: ' এভাবে। ', onHomePage: false });
		expect(body).toEqual({ question: { en: 'How?', bn: 'কীভাবে?' }, answer: { en: 'Like this.', bn: 'এভাবে।' }, onHomePage: false });
	});

	test('editing starts from the saved question', () => {
		expect(formFromFaq(record('a', 0, { onHomePage: false }))).toEqual({ questionEn: 'Question a?', questionBn: 'প্রশ্ন a?', answerEn: 'Answer a.', answerBn: 'উত্তর a।', onHomePage: false });
	});

	test('only what changed is sent, and nothing when nothing changed', () => {
		const saved = record('a', 0);
		const form = formFromFaq(saved);
		expect(changesFromForm(saved, form)).toEqual({});
		expect(changesFromForm(saved, { ...form, answerBn: 'নতুন উত্তর।' })).toEqual({ answer: { en: 'Answer a.', bn: 'নতুন উত্তর।' } });
		expect(changesFromForm(saved, { ...form, onHomePage: false })).toEqual({ onHomePage: false });
		expect(changesFromForm(saved, { ...form, questionEn: ' Question a?  ' })).toEqual({});
	});
});

describe('moving a question', () => {
	const list = [record('a', 0), record('b', 1), record('c', 2)];

	test('the neighbour is the question above or below, and none at the ends', () => {
		expect(neighbour(list, 'b', 'up')?.id).toBe('a');
		expect(neighbour(list, 'b', 'down')?.id).toBe('c');
		expect(neighbour(list, 'a', 'up')).toBeUndefined();
		expect(neighbour(list, 'c', 'down')).toBeUndefined();
		expect(neighbour(list, 'missing', 'up')).toBeUndefined();
	});
});

describe('what is said when something goes wrong', () => {
	test('each kind of problem has its own sentence', () => {
		expect(faqProblemText(401, '')).toMatch(/sign in again/i);
		expect(faqProblemText(403, 'Forbidden')).toMatch(/permission/i);
		expect(faqProblemText(404, '')).toMatch(/no longer exists/i);
		expect(faqProblemText(0, '')).toMatch(/cannot be reached/i);
		expect(faqProblemText(422, 'question.en is required.')).toBe('question.en is required.');
		expect(faqProblemText(500, '')).toMatch(/something went wrong/i);
	});
});
