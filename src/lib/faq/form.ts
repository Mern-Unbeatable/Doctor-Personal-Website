import type { FaqBody, FaqChanges, FaqRecord } from '../api/backend';

/** The FAQ form in the dashboard: one question and one answer, each in English and Bangla. */
export interface FaqForm {
	questionEn: string;
	questionBn: string;
	answerEn: string;
	answerBn: string;
	onHomePage: boolean;
}

export type FaqFormErrors = Partial<Record<'questionEn' | 'questionBn' | 'answerEn' | 'answerBn', string>>;

export const emptyFaqForm = (): FaqForm => ({ questionEn: '', questionBn: '', answerEn: '', answerBn: '', onHomePage: true });

export const formFromFaq = (record: FaqRecord): FaqForm => ({
	questionEn: record.question.en ?? '',
	questionBn: record.question.bn ?? '',
	answerEn: record.answer.en ?? '',
	answerBn: record.answer.bn ?? '',
	onHomePage: record.onHomePage,
});

/** Every one of the four texts is needed: the website shows the question in the visitor's language. */
export function validateFaqForm(form: FaqForm): FaqFormErrors {
	const errors: FaqFormErrors = {};
	if (!form.questionEn.trim()) errors.questionEn = 'Please write the question in English.';
	if (!form.questionBn.trim()) errors.questionBn = 'Please write the question in Bangla.';
	if (!form.answerEn.trim()) errors.answerEn = 'Please write the answer in English.';
	if (!form.answerBn.trim()) errors.answerBn = 'Please write the answer in Bangla.';
	return errors;
}

const trimmed = (form: FaqForm): FaqForm => ({ ...form, questionEn: form.questionEn.trim(), questionBn: form.questionBn.trim(), answerEn: form.answerEn.trim(), answerBn: form.answerBn.trim() });

/** What is sent to add a question. */
export function bodyFromForm(form: FaqForm): FaqBody {
	const clean = trimmed(form);
	return { question: { en: clean.questionEn, bn: clean.questionBn }, answer: { en: clean.answerEn, bn: clean.answerBn }, onHomePage: clean.onHomePage };
}

/** What is sent to change a question: only what differs from the saved one (nothing at all when nothing changed). */
export function changesFromForm(record: FaqRecord, form: FaqForm): FaqChanges {
	const clean = trimmed(form);
	const changes: FaqChanges = {};
	if (clean.questionEn !== record.question.en || clean.questionBn !== record.question.bn) changes.question = { en: clean.questionEn, bn: clean.questionBn };
	if (clean.answerEn !== record.answer.en || clean.answerBn !== record.answer.bn) changes.answer = { en: clean.answerEn, bn: clean.answerBn };
	if (clean.onHomePage !== record.onHomePage) changes.onHomePage = clean.onHomePage;
	return changes;
}

/** The question next to this one in the list (above or below), or undefined at the ends. */
export function neighbour(list: readonly FaqRecord[], id: string, direction: 'up' | 'down'): FaqRecord | undefined {
	const index = list.findIndex((item) => item.id === id);
	if (index < 0) return undefined;
	return list[direction === 'up' ? index - 1 : index + 1];
}

/** The words for something that went wrong, in plain language. `status` is the backend's answer (0: it could not be reached). */
export function faqProblemText(status: number, said: string): string {
	if (status === 401) return 'Your sign-in has ended. Please sign in again.';
	if (status === 403) return 'You do not have permission to change the FAQ.';
	if (status === 404) return 'This question no longer exists. The list will be refreshed.';
	if (status === 0) return 'The server cannot be reached. Please check your connection and try again.';
	return said || 'Something went wrong. Please try again.';
}
