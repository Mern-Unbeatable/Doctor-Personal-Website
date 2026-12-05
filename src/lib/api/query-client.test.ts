import { describe, expect, test } from 'vitest';
import { ApiError } from './client';
import { createQueryClient, getQueryClient, shouldRetry } from './query-client';

describe('shouldRetry', () => {
	test('a refused request (4xx) is not tried again', () => {
		for (const status of [400, 401, 404, 409, 429]) expect(shouldRetry(0, new ApiError(status, {}, 'x'))).toBe(false);
	});

	test('a server fault or a dropped connection is tried again, twice', () => {
		for (const status of [0, 500, 503]) {
			expect(shouldRetry(0, new ApiError(status, {}, 'x'))).toBe(true);
			expect(shouldRetry(1, new ApiError(status, {}, 'x'))).toBe(true);
			expect(shouldRetry(2, new ApiError(status, {}, 'x'))).toBe(false);
		}
	});
});

describe('the query client', () => {
	test('a write is never repeated on its own', () => {
		expect(createQueryClient().getDefaultOptions().mutations?.retry).toBe(false);
	});

	test('on the server every call gets its own client, so one visitor never sees another visitor\'s data', () => {
		expect(typeof window).toBe('undefined');
		expect(getQueryClient()).not.toBe(getQueryClient());
	});
});
