import { PATHS, withQuery } from '../api/paths';
import { backendEnabled, callBackend } from '../auth/backend-server';
import type { ReviewRecord } from '../api/backend';
import type { Locale } from '../i18n/locale';
import type { PatientReview } from './content';
import { toReview } from './convert';

export { toReview };

/**
 * Server-only. The patient reviews come from the separate backend (GET /api/reviews, open to everyone), read on the server so the
 * home page arrives with them in it. The backend gives the newest first; that order is kept.
 */

const PAGE_SIZE = 50;
const MAX_PAGES = 10;

const isRecord = (value: unknown): value is ReviewRecord => {
	const item = value as Partial<ReviewRecord> | null;
	return typeof item?.id === 'string' && typeof item.body === 'object' && item.body !== null && typeof item.patientName === 'string' && typeof item.rating === 'number';
};

/** Every review. Empty when the backend cannot be reached (the page then shows no review cards). */
export async function fetchReviewRecords(): Promise<ReviewRecord[]> {
	if (!backendEnabled()) return [];
	const records: ReviewRecord[] = [];
	for (let page = 1; page <= MAX_PAGES; page += 1) {
		const answer = await callBackend(withQuery(PATHS.backend.reviews, { page, limit: PAGE_SIZE }));
		if (answer.status !== 200 || !Array.isArray(answer.data.items)) break;
		records.push(...answer.data.items.filter(isRecord));
		const total = typeof answer.data.total === 'number' ? answer.data.total : 0;
		if (page * PAGE_SIZE >= total) break;
	}
	return records;
}

export async function getReviews(locale: Locale = 'en'): Promise<PatientReview[]> {
	return (await fetchReviewRecords()).map((record) => toReview(record, locale)).filter((review) => review.quote !== '');
}
