import { PATHS, withQuery } from '../api/paths';
import { backendEnabled, callBackend } from '../auth/backend-server';
import { COLLECTION_LIMIT, collectionList, financeParams, financeSnapshot, type FinanceQuery, type FinanceSnapshot, type PaymentRecord } from './finance';
import { doctorToken } from '../patients/server';

/** GET /api/finance for the signed-in doctor, or null when the backend did not answer. */
export async function loadFinance(cookie: string | null, query: FinanceQuery = {}): Promise<FinanceSnapshot | null> {
	if (!backendEnabled()) return null;
	const token = doctorToken(cookie);
	if (!token) return null;
	const params = financeParams(query);
	const answer = await callBackend(withQuery(PATHS.backend.finance, { period: params.period, chamberId: params.chamberId }), { token });
	if (answer.status !== 200) return null;
	return financeSnapshot(answer.data);
}

/** Every collection, page by page. Null when the list did not come back. The backend does not filter this list. */
export async function loadCollections(cookie: string | null): Promise<PaymentRecord[] | null> {
	if (!backendEnabled()) return null;
	const token = doctorToken(cookie);
	if (!token) return null;
	const first = await callBackend(withQuery(PATHS.backend.collections, { page: 1, limit: COLLECTION_LIMIT }), { token });
	if (first.status !== 200) return null;
	const page = collectionList(first.data);
	if (!page) return null;
	const items = [...page.items];
	for (let number = 2; number <= 20 && items.length < page.total; number += 1) {
		const next = await callBackend(withQuery(PATHS.backend.collections, { page: number, limit: COLLECTION_LIMIT }), { token });
		if (next.status !== 200) break;
		const more = collectionList(next.data);
		if (!more || more.items.length === 0) break;
		items.push(...more.items);
	}
	return items;
}
