import { describe, expect, test } from 'vitest';
import { isDashboardRequest, MAX_PUBLIC_BODY, readJson } from './http';

const post = (body: string, headers: Record<string, string> = {}) =>
	new Request('http://localhost/api', { method: 'POST', body, headers });

describe('readJson', () => {
	test('parses a normal JSON body', async () => {
		expect(await readJson(post('{"a":1}'))).toEqual({ a: 1 });
	});

	test('returns undefined for malformed or empty bodies', async () => {
		expect(await readJson(post('{not json'))).toBeUndefined();
		expect(await readJson(post(''))).toBeUndefined();
	});

	test('rejects a body larger than the limit, whether or not it declares its size', async () => {
		const big = JSON.stringify({ text: 'x'.repeat(MAX_PUBLIC_BODY + 10) });
		expect(await readJson(post(big), MAX_PUBLIC_BODY)).toBeUndefined();
		expect(await readJson(post('{"a":1}', { 'content-length': String(MAX_PUBLIC_BODY * 5) }), MAX_PUBLIC_BODY)).toBeUndefined();
		expect(await readJson(post(big))).toBeTruthy();
	});
});

describe('isDashboardRequest', () => {
	test('only the dashboard header counts', () => {
		expect(isDashboardRequest(post('{}', { 'x-requested-with': 'dashboard' }))).toBe(true);
		expect(isDashboardRequest(post('{}', { 'x-requested-with': 'XMLHttpRequest' }))).toBe(false);
		expect(isDashboardRequest(post('{}'))).toBe(false);
	});
});
