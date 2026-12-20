import { PATHS, withQuery } from '../api/paths';
import { backendEnabled, callBackend } from '../auth/backend-server';
import type { ChamberRecord } from '../api/backend';
import { toChamber } from './convert';
import type { Locale } from '../i18n/locale';
import { chargeFromApi } from './form';
import type { Chamber } from './content';

export { toChamber };

/**
 * Server-only. The chambers come from the separate backend (GET /api/chambers, open to everyone), read on the server so a page
 * arrives with them in it. A signed-in read includes the hospital charge: "FIXED" or "PERCENT" (0 to 100) with
 * `hospitalChargeAmount`, or "NONE". A public list leaves those fields off. The charge is only put back on for the
 * dashboard, the finance pages and the payments. The public pages never receive it.
 */

const PAGE_SIZE = 50;
const MAX_PAGES = 10;
/** Only long enough that the parts of one page do not each ask: a change made in the dashboard shows at once. */
const CACHE_MS = 300;

const isRecord = (value: unknown): value is ChamberRecord => {
	const item = value as Partial<ChamberRecord> | null;
	return typeof item?.id === 'string' && typeof item.name === 'object' && item.name !== null && Array.isArray(item.openDays);
};

let cached: { at: number; records: ChamberRecord[] } | null = null;

/** Every page of the list, in the doctor's order. Null when the backend cannot be reached. */
async function readPages(token: string): Promise<ChamberRecord[] | null> {
	const records: ChamberRecord[] = [];
	for (let page = 1; page <= MAX_PAGES; page += 1) {
		const answer = await callBackend(withQuery(PATHS.backend.chambers, { page, limit: PAGE_SIZE }), { token });
		if (answer.status !== 200 || !Array.isArray(answer.data.items)) return null;
		records.push(...answer.data.items.filter(isRecord));
		const total = typeof answer.data.total === 'number' ? answer.data.total : 0;
		if (page * PAGE_SIZE >= total) break;
	}
	return records.sort((a, b) => a.sortOrder - b.sortOrder || a.createdAt.localeCompare(b.createdAt));
}

/** Every chamber, in the doctor's order. Asked again at most every fraction of a second. Empty when the backend cannot be reached. */
export async function fetchChamberRecords(): Promise<ChamberRecord[]> {
	if (!backendEnabled()) return [];
	if (cached && Date.now() - cached.at < CACHE_MS) return cached.records;
	const records = await readPages('');
	if (!records) return cached?.records ?? [];
	cached = { at: Date.now(), records };
	return records;
}

/** Forgets what was read (tests; and after a change made by this server). */
export const forgetChambers = (): void => {
	cached = null;
};

/** The chambers for the public website: no hospital charge. */
export async function getChambers(locale: Locale = 'en'): Promise<readonly Chamber[]> {
	return (await fetchChamberRecords()).map((record) => toChamber(record, locale));
}

/**
 * The chambers with the hospital charge: only for the dashboard, the finance pages and the payments. The charge needs the
 * signed-in person's token; without one the chambers come without a charge.
 */
export async function readChambers(locale: Locale = 'en', token = ''): Promise<Chamber[]> {
	const records = token && backendEnabled() ? ((await readPages(token)) ?? []) : await fetchChamberRecords();
	return records.map((record) => ({ ...toChamber(record, locale), ...(chargeFromApi(record) ?? {}) }));
}
