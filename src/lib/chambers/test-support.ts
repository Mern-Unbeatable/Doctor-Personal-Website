import { vi } from 'vitest';
import { forgetChambers } from './backend';
import type { ChamberRecord } from '../api/backend';
import { SAMPLE_CHAMBERS } from './sample';

export { SAMPLE_CHAMBERS };

/**
 * For tests: the backend's chambers, without a backend. Puts two chambers behind `fetch` (the same ones the website used to
 * ship with, so the tests keep their names, fees and hours) and points the server at a made-up backend address.
 */
/** Call in a test (or beforeEach). `undo` is vi.unstubAllGlobals / vi.unstubAllEnvs, which the test's afterEach already does. */
export function stubBackendChambers(records: ChamberRecord[] = SAMPLE_CHAMBERS): void {
	vi.stubEnv('BACKEND_API_URL', 'https://backend.test');
	vi.stubGlobal(
		'fetch',
		vi.fn(async (url: string) => {
			if (String(url).includes('/api/chambers')) return new Response(JSON.stringify({ items: records, page: 1, limit: 50, total: records.length, showingFrom: 1, showingTo: records.length }), { status: 200 });
			return new Response('{}', { status: 404 });
		}),
	);
	forgetChambers();
}
