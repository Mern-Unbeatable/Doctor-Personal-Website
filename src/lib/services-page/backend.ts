import { PATHS, withQuery } from '../api/paths';
import { backendEnabled, callBackend } from '../auth/backend-server';
import type { ServiceListItem, ServiceRecord } from '../api/backend';
import type { Locale } from '../i18n/locale';
import { pick } from '../fees/convert';
import type { ServicesPageCard } from './content';
import { toServiceCard, toServiceSummary, type ServiceSummary } from './convert';

export { hasBanglaBody } from './convert';

/**
 * Server-only. The services come from the separate backend (GET /api/services without a token), read on the server so the page
 * arrives with them in it. The list gives the name, address and picture; a service's whole text comes with that one service.
 */

const PAGE_SIZE = 50;
const MAX_PAGES = 10;

const isItem = (value: unknown): value is ServiceListItem => {
	const item = value as Partial<ServiceListItem> | null;
	return typeof item?.id === 'string' && typeof item.slug === 'string' && typeof item.name === 'object' && item.name !== null;
};

/** Every service, in the backend's order. Empty when the backend cannot be reached. */
export async function fetchServiceItems(): Promise<ServiceListItem[]> {
	if (!backendEnabled()) return [];
	const items: ServiceListItem[] = [];
	for (let page = 1; page <= MAX_PAGES; page += 1) {
		const answer = await callBackend(withQuery(PATHS.backend.services, { page, limit: PAGE_SIZE }));
		if (answer.status !== 200 || !Array.isArray(answer.data.items)) break;
		items.push(...answer.data.items.filter(isItem));
		const total = typeof answer.data.total === 'number' ? answer.data.total : 0;
		if (page * PAGE_SIZE >= total) break;
	}
	return items;
}

/** One service with its whole text (by slug or id), or null when there is none. */
export async function fetchServiceRecord(slug: string): Promise<ServiceRecord | null> {
	if (!backendEnabled() || !slug) return null;
	const answer = await callBackend(PATHS.backend.service(slug));
	return answer.status === 200 && isItem(answer.data) && Array.isArray((answer.data as Partial<ServiceRecord>).includedItems) ? (answer.data as unknown as ServiceRecord) : null;
}

/** The cards of the home carousel and the Services page. */
export async function getServices(locale: Locale = 'en'): Promise<ServiceSummary[]> {
	return (await fetchServiceItems()).map((item) => toServiceSummary(item, locale));
}

export async function getServiceBySlug(slug: string, locale: Locale = 'en'): Promise<{ service: ServicesPageCard; record: ServiceRecord } | null> {
	const record = await fetchServiceRecord(slug);
	return record ? { service: toServiceCard(record, locale), record } : null;
}

/** The booking form's service dropdown: the English name is the value, the visitor's language the label. */
export async function getServiceChoices(locale: Locale = 'en'): Promise<{ value: string; label: string }[]> {
	return (await fetchServiceItems()).map((item) => ({ value: pick(item.name, 'en'), label: pick(item.name, locale) })).filter((choice) => choice.value !== '');
}

/** The English names, for checking a booking request. */
export async function getServiceNames(): Promise<string[]> {
	return (await getServiceChoices('en')).map((choice) => choice.value);
}

/** Every service with its whole text (for the assistant). */
export async function getServiceDetails(locale: Locale = 'en'): Promise<ServicesPageCard[]> {
	const records = await Promise.all((await fetchServiceItems()).map((item) => fetchServiceRecord(item.id)));
	return records.filter((record): record is ServiceRecord => record !== null).map((record) => toServiceCard(record, locale));
}
