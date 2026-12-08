import { vi } from 'vitest';
import { forgetChambers } from './backend';
import type { ChamberRecord, FeeRecord } from '../api/backend';
import { SAMPLE_ABOUT_RECORD } from '../about/sample';
import { SAMPLE_BLOG_RECORDS } from '../blog/sample';
import { SAMPLE_EXPERTISE_RECORDS } from '../expertise/sample';
import { SAMPLE_VIDEO_RECORDS } from '../videos/sample';
import { SAMPLE_SERVICE_RECORDS } from '../services-page/sample';
import { WEBSITE_SETTINGS_RECORD } from '../settings/sample';
import { SAMPLE_CHAMBERS } from './sample';

export { SAMPLE_CHAMBERS };

/** The one online plan the tests have: its price is the online fee the pages show. */
const ONLINE_FEE: FeeRecord = {
	id: 'fee-online',
	doctorId: 'doctor-1',
	name: { en: 'Online video', bn: '' },
	type: 'ONLINE',
	priceText: '600',
	perLabel: { en: 'per session', bn: '' },
	shortDescription: null,
	duration: null,
	highlighted: false,
	showOnWebsite: true,
	listHeading: null,
	includedItems: [{ en: 'A video call', bn: '' }],
	buttonText: null,
	hasBangla: false,
	sortOrder: 0,
	createdAt: '2026-12-07T00:00:00.000Z',
	updatedAt: '2026-12-07T00:00:00.000Z',
};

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
			const area = /\/api\/expertise\/([^/?]+)/.exec(String(url));
			if (area) {
				const found = SAMPLE_EXPERTISE_RECORDS.find((record) => record.id === area[1] || record.slug === area[1]);
				return found ? new Response(JSON.stringify(found), { status: 200 }) : new Response('{}', { status: 404 });
			}
			if (String(url).includes('/api/expertise')) return new Response(JSON.stringify({ items: SAMPLE_EXPERTISE_RECORDS, page: 1, limit: 50, total: SAMPLE_EXPERTISE_RECORDS.length, showingFrom: 1, showingTo: SAMPLE_EXPERTISE_RECORDS.length }), { status: 200 });
			if (String(url).includes('/api/health-videos')) return new Response(JSON.stringify({ items: SAMPLE_VIDEO_RECORDS, page: 1, limit: 50, total: SAMPLE_VIDEO_RECORDS.length, showingFrom: 1, showingTo: SAMPLE_VIDEO_RECORDS.length }), { status: 200 });
			const post = /\/api\/blog\/([^/?]+)/.exec(String(url));
			if (post) {
				const found = SAMPLE_BLOG_RECORDS.find((record) => record.id === post[1] || record.slug === post[1]);
				return found ? new Response(JSON.stringify(found), { status: 200 }) : new Response('{}', { status: 404 });
			}
			if (String(url).includes('/api/blog')) return new Response(JSON.stringify({ items: SAMPLE_BLOG_RECORDS, page: 1, limit: 50, total: SAMPLE_BLOG_RECORDS.length, showingFrom: 1, showingTo: SAMPLE_BLOG_RECORDS.length }), { status: 200 });
			if (String(url).includes('/api/about')) return new Response(JSON.stringify(SAMPLE_ABOUT_RECORD), { status: 200 });
			const service = /\/api\/services\/([^/?]+)/.exec(String(url));
			if (service) {
				const found = SAMPLE_SERVICE_RECORDS.find((record) => record.id === service[1] || record.slug === service[1]);
				return found ? new Response(JSON.stringify(found), { status: 200 }) : new Response('{}', { status: 404 });
			}
			if (String(url).includes('/api/services')) return new Response(JSON.stringify({ items: SAMPLE_SERVICE_RECORDS, page: 1, limit: 50, total: SAMPLE_SERVICE_RECORDS.length, showingFrom: 1, showingTo: SAMPLE_SERVICE_RECORDS.length }), { status: 200 });
			if (String(url).includes('/api/settings')) return new Response(JSON.stringify(WEBSITE_SETTINGS_RECORD), { status: 200 });
			if (String(url).includes('/api/fees')) return new Response(JSON.stringify({ items: [ONLINE_FEE], page: 1, limit: 50, total: 1, showingFrom: 1, showingTo: 1 }), { status: 200 });
			if (String(url).includes('/api/case-studies')) return new Response(JSON.stringify({ items: [{ id: 'diabetes-management', doctorId: 'doctor-1', slug: 'comprehensive-diabetes-management', title: { en: 'Comprehensive Diabetes Management', bn: '' }, imageUrl: '/assets/case-diabetes-management.webp', imageAlt: 'A clinic visit', hasBangla: false, sortOrder: 0, createdAt: '2026-12-07T00:00:00.000Z', updatedAt: '2026-12-07T00:00:00.000Z' }], page: 1, limit: 50, total: 1, showingFrom: 1, showingTo: 1 }), { status: 200 });
			return new Response('{}', { status: 404 });
		}),
	);
	forgetChambers();
}

/** For tests: only the About page behind `fetch` (everything else is "not found", so the page has no chambers, fees or services). */
export function stubBackendAbout(): void {
	vi.stubEnv('BACKEND_API_URL', 'https://backend.test');
	vi.stubGlobal(
		'fetch',
		vi.fn(async (url: string) => (String(url).includes('/api/about') ? new Response(JSON.stringify(SAMPLE_ABOUT_RECORD), { status: 200 }) : new Response('{}', { status: 404 }))),
	);
}
