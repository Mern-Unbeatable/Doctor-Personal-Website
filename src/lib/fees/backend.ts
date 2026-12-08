import { PATHS, withQuery } from '../api/paths';
import { backendEnabled, callBackend } from '../auth/backend-server';
import type { FeeRecord } from '../api/backend';
import type { Locale } from '../i18n/locale';
import type { FeePlan } from './content';
import { toFeePlan } from './convert';

export { toFeePlan };

/**
 * Server-only. The consultation fees come from the separate backend (GET /api/fees without a token: only the plans the doctor
 * shows on the website), read on the server so the page arrives with them in it. The backend's order is kept.
 */

const PAGE_SIZE = 50;
const MAX_PAGES = 10;

const isRecord = (value: unknown): value is FeeRecord => {
	const item = value as Partial<FeeRecord> | null;
	return typeof item?.id === 'string' && typeof item.name === 'object' && item.name !== null && typeof item.priceText === 'string' && Array.isArray(item.includedItems);
};

/** Every plan shown on the website. Empty when the backend cannot be reached. */
export async function fetchFeeRecords(): Promise<FeeRecord[]> {
	if (!backendEnabled()) return [];
	const records: FeeRecord[] = [];
	for (let page = 1; page <= MAX_PAGES; page += 1) {
		const answer = await callBackend(withQuery(PATHS.backend.fees, { page, limit: PAGE_SIZE }));
		if (answer.status !== 200 || !Array.isArray(answer.data.items)) break;
		records.push(...answer.data.items.filter(isRecord));
		const total = typeof answer.data.total === 'number' ? answer.data.total : 0;
		if (page * PAGE_SIZE >= total) break;
	}
	return records;
}

export async function getFeePlans(locale: Locale = 'en'): Promise<FeePlan[]> {
	return (await fetchFeeRecords()).map((record) => toFeePlan(record, locale)).filter((plan) => plan.name !== '' && plan.price !== '');
}
