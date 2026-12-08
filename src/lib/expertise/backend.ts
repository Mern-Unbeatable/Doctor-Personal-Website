import { PATHS, withQuery } from '../api/paths';
import { backendEnabled, callBackend } from '../auth/backend-server';
import type { ExpertiseListItem, ExpertiseRecord } from '../api/backend';
import type { Locale } from '../i18n/locale';
import type { ExpertiseCard } from './content';
import { toExpertiseCard, toExpertiseSummary, type ExpertiseSummary } from './convert';

export { hasBanglaBody } from './convert';

/**
 * Server-only. The areas of expertise come from the separate backend (GET /api/expertise without a token), read on the server so
 * the page arrives with them in it. The list gives the title and picture; the sections come with that one area.
 */

const PAGE_SIZE = 50;
const MAX_PAGES = 10;

const isItem = (value: unknown): value is ExpertiseListItem => {
	const item = value as Partial<ExpertiseListItem> | null;
	return typeof item?.id === 'string' && typeof item.slug === 'string' && typeof item.title === 'object' && item.title !== null;
};

/** Every area in the backend's order. Empty when the backend cannot be reached. */
export async function fetchExpertiseItems(): Promise<ExpertiseListItem[]> {
	if (!backendEnabled()) return [];
	const items: ExpertiseListItem[] = [];
	for (let page = 1; page <= MAX_PAGES; page += 1) {
		const answer = await callBackend(withQuery(PATHS.backend.expertise, { page, limit: PAGE_SIZE }));
		if (answer.status !== 200 || !Array.isArray(answer.data.items)) break;
		items.push(...answer.data.items.filter(isItem));
		const total = typeof answer.data.total === 'number' ? answer.data.total : 0;
		if (page * PAGE_SIZE >= total) break;
	}
	return items;
}

/** One area with its sections (by slug or id), or null when there is none. */
export async function fetchExpertiseRecord(slug: string): Promise<ExpertiseRecord | null> {
	if (!backendEnabled() || !slug) return null;
	const answer = await callBackend(PATHS.backend.expertiseItem(slug));
	return answer.status === 200 && isItem(answer.data) && Array.isArray((answer.data as Partial<ExpertiseRecord>).sections) ? (answer.data as unknown as ExpertiseRecord) : null;
}

/** The cards of the home page and the Areas of Expertise page. */
export async function getExpertise(locale: Locale = 'en'): Promise<ExpertiseSummary[]> {
	return (await fetchExpertiseItems()).map((item) => toExpertiseSummary(item, locale));
}

export async function getExpertiseBySlug(slug: string, locale: Locale = 'en'): Promise<{ item: ExpertiseCard; record: ExpertiseRecord } | null> {
	const record = await fetchExpertiseRecord(slug);
	return record ? { item: toExpertiseCard(record, locale), record } : null;
}
