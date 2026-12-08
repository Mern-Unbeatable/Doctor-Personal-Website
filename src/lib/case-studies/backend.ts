import { backendEnabled, callBackend } from '../auth/backend-server';
import type { CaseStudyListItem, CaseStudyRecord } from '../api/backend';
import { PATHS, withQuery } from '../api/paths';
import type { Locale } from '../i18n/locale';
import { getCaseStudies as savedCaseStudies } from '../store/collections';
import { hasBanglaBody, toCaseStudy, toCaseStudyCard } from './convert';
import type { CaseStudy } from './content';

export { hasBanglaBody };

/**
 * Server-only. Case studies come from the separate backend (GET /api/case-studies without a token). When that backend
 * is not configured, the built-in studies are used. When it is configured and cannot be reached, the list is empty.
 */

const PAGE_SIZE = 50;
const MAX_PAGES = 10;

const isItem = (value: unknown): value is CaseStudyListItem => {
	const item = value as Partial<CaseStudyListItem> | null;
	return typeof item?.id === 'string' && typeof item.slug === 'string' && typeof item.title === 'object' && item.title !== null;
};

const isRecord = (value: unknown): value is CaseStudyRecord => isItem(value) && Array.isArray((value as Partial<CaseStudyRecord>).sections);

/** Every study, in the backend's order. Empty when the backend is set but cannot be reached. */
export async function fetchCaseStudyItems(): Promise<CaseStudyListItem[] | null> {
	if (!backendEnabled()) return null;
	const items: CaseStudyListItem[] = [];
	for (let page = 1; page <= MAX_PAGES; page += 1) {
		const answer = await callBackend(withQuery(PATHS.backend.caseStudies, { page, limit: PAGE_SIZE }));
		if (answer.status !== 200 || !Array.isArray(answer.data.items)) return [];
		items.push(...answer.data.items.filter(isItem));
		const total = typeof answer.data.total === 'number' ? answer.data.total : 0;
		if (page * PAGE_SIZE >= total) break;
	}
	return items;
}

export async function fetchCaseStudyRecord(slug: string): Promise<CaseStudyRecord | null> {
	if (!backendEnabled() || !slug) return null;
	const answer = await callBackend(PATHS.backend.caseStudy(slug));
	return answer.status === 200 && isRecord(answer.data) ? answer.data : null;
}

/** The cards of the home strip and the Case Study page. */
export async function getCaseStudies(locale: Locale = 'en'): Promise<readonly CaseStudy[]> {
	const items = await fetchCaseStudyItems();
	if (items === null) return savedCaseStudies(locale);
	return items.map((item) => toCaseStudyCard(item, locale));
}

export async function getCaseStudyBySlug(slug: string, locale: Locale = 'en'): Promise<{ study: CaseStudy; record: CaseStudyRecord | null } | null> {
	if (!backendEnabled()) {
		const study = savedCaseStudies(locale).find((item) => item.slug === slug);
		return study ? { study, record: null } : null;
	}
	const record = await fetchCaseStudyRecord(slug);
	return record ? { study: toCaseStudy(record, locale), record } : null;
}
