import type { ReviewBody, ReviewChanges, ReviewRecord } from '../api/backend';
import { DEFAULT_LABEL } from './convert';

/** The review form in the dashboard: the text and the label in both languages, the patient's name, and the stars. */
export interface ReviewForm {
	bodyEn: string;
	bodyBn: string;
	patientName: string;
	labelEn: string;
	labelBn: string;
	/** Typed, so it can be checked: a whole number from 1 to 5. */
	rating: string;
}

export type ReviewFormErrors = Partial<Record<'bodyEn' | 'bodyBn' | 'patientName' | 'rating', string>>;

export const emptyReviewForm = (): ReviewForm => ({ bodyEn: '', bodyBn: '', patientName: '', labelEn: '', labelBn: '', rating: '5' });

export const formFromReview = (record: ReviewRecord): ReviewForm => ({
	bodyEn: record.body.en ?? '',
	bodyBn: record.body.bn ?? '',
	patientName: record.patientName,
	labelEn: record.label?.en ?? '',
	labelBn: record.label?.bn ?? '',
	rating: String(record.rating),
});

const BANGLA_DIGITS = '০১২৩৪৫৬৭৮৯';
/** "৪" -> "4": the rating may be typed in Bangla digits on the Bangla tab. */
export const latinDigits = (text: string): string => text.replace(/[০-৯]/g, (digit) => String(BANGLA_DIGITS.indexOf(digit)));
export const banglaDigits = (text: string): string => text.replace(/\d/g, (digit) => BANGLA_DIGITS[Number(digit)]!);

/** The rating as a number, or NaN when it is not a whole number from 1 to 5. */
export function ratingOf(text: string): number {
	const value = latinDigits(text.trim());
	return /^[1-5]$/.test(value) ? Number(value) : Number.NaN;
}

/** What is wrong with the form, by field. The review is needed in both languages: the backend refuses one with no Bangla text. */
export function validateReviewForm(form: ReviewForm): ReviewFormErrors {
	const errors: ReviewFormErrors = {};
	if (!form.bodyEn.trim()) errors.bodyEn = 'Please write the review in English.';
	if (!form.bodyBn.trim()) errors.bodyBn = 'Please write the review in Bangla.';
	if (!form.patientName.trim()) errors.patientName = 'Please write the patient\'s name.';
	if (Number.isNaN(ratingOf(form.rating))) errors.rating = 'The rating is a whole number from 1 to 5.';
	return errors;
}

/** The label is optional; left empty it is "Patient" (as the website always did). */
function labelOf(form: ReviewForm): { en: string; bn: string } {
	const en = form.labelEn.trim();
	const bn = form.labelBn.trim();
	if (!en && !bn) return { ...DEFAULT_LABEL };
	return { en: en || DEFAULT_LABEL.en, bn: bn || (en ? '' : DEFAULT_LABEL.bn) };
}

export function bodyFromForm(form: ReviewForm): ReviewBody {
	return { body: { en: form.bodyEn.trim(), bn: form.bodyBn.trim() }, patientName: form.patientName.trim(), label: labelOf(form), rating: ratingOf(form.rating) };
}

/** Only what differs from the saved review (nothing when nothing changed). */
export function changesFromForm(record: ReviewRecord, form: ReviewForm): ReviewChanges {
	const next = bodyFromForm(form);
	const changes: ReviewChanges = {};
	if (next.body.en !== record.body.en || next.body.bn !== record.body.bn) changes.body = next.body;
	if (next.patientName !== record.patientName) changes.patientName = next.patientName;
	if (next.label && (next.label.en !== (record.label?.en ?? '') || next.label.bn !== (record.label?.bn ?? ''))) changes.label = next.label;
	if (next.rating !== record.rating) changes.rating = next.rating;
	return changes;
}

/** The words for something that went wrong with a review, in plain language. `status` is the backend's answer (0: it could not be reached). */
export function reviewProblemText(status: number, said: string): string {
	if (status === 401) return 'Your sign-in has ended. Please sign in again.';
	if (status === 403) return 'You do not have permission to change the reviews.';
	if (status === 404) return 'This review no longer exists. The list will be refreshed.';
	if (status === 0) return 'The server cannot be reached. Please check your connection and try again.';
	return said || 'Something went wrong. Please try again.';
}
