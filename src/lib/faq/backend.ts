import { backendEnabled, callBackend } from '../auth/backend-server';
import type { Locale } from '../i18n/locale';
import type { FaqRecord } from '../api/backend';
import type { FaqItem } from './content';

/**
 * Server-only. The FAQ the public pages show comes from the separate backend (GET /api/faq, open to everyone), read here on the
 * server while the page is built, so the page arrives with its questions in it (search engines see them too).
 */

/** The most the backend gives in one page. */
const PAGE_SIZE = 50;
/** More than this many questions is not a FAQ page; it stops the loop if the backend ever misreports the total. */
const MAX_PAGES = 10;

const isRecord = (value: unknown): value is FaqRecord => {
	const item = value as Partial<FaqRecord> | null;
	return typeof item?.id === 'string' && typeof item.question === 'object' && item.question !== null && typeof item.answer === 'object' && item.answer !== null;
};

/** A question in the visitor's language; a language with no text falls back to English. */
export function localizeFaq(record: FaqRecord, locale: Locale): FaqItem {
	const pick = (text: { en?: string; bn?: string }) => (locale === 'bn' ? text.bn?.trim() || text.en || '' : text.en?.trim() || text.bn || '');
	return { id: record.id, question: pick(record.question), answer: pick(record.answer) };
}

/**
 * The questions for a page, in the doctor's order. `homeOnly` gives the ones marked for the home page, at most `max`.
 * When the backend cannot be reached the list is empty (the page then says so): nothing local stands in for it.
 */
export async function getFaqItems(locale: Locale, options: { homeOnly?: boolean; max?: number } = {}): Promise<FaqItem[]> {
	if (!backendEnabled()) return [];
	const records: FaqRecord[] = [];
	const limit = Math.min(options.max ?? PAGE_SIZE, PAGE_SIZE);
	for (let page = 1; page <= MAX_PAGES; page += 1) {
		const query = new URLSearchParams({ page: String(page), limit: String(limit) });
		if (options.homeOnly) query.set('onHomePage', 'true');
		const answer = await callBackend(`/api/faq?${query.toString()}`);
		if (answer.status !== 200 || !Array.isArray(answer.data.items)) break;
		records.push(...answer.data.items.filter(isRecord));
		const total = typeof answer.data.total === 'number' ? answer.data.total : 0;
		if (options.max !== undefined || page * limit >= total) break;
	}
	records.sort((a, b) => a.sortOrder - b.sortOrder || a.createdAt.localeCompare(b.createdAt));
	return records.map((record) => localizeFaq(record, locale)).filter((item) => item.question !== '');
}
