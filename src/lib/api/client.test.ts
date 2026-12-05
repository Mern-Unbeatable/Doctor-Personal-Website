import type { AxiosAdapter, AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { AxiosError } from 'axios';
import { describe, expect, test } from 'vitest';
import { ApiError, REQUEST_SOURCE_HEADER, createHttp, isApiError, toApiError } from './client';

/** An adapter that answers like a server would, and remembers what it was asked. */
function fakeServer(status: number, data: unknown) {
	const seen: InternalAxiosRequestConfig[] = [];
	const adapter: AxiosAdapter = async (config) => {
		seen.push(config);
		const response = { data, status, statusText: '', headers: {}, config } as AxiosResponse;
		if (config.validateStatus?.(status) ?? (status >= 200 && status < 300)) return response;
		throw new AxiosError('Request failed', 'ERR_BAD_REQUEST', config, null, response);
	};
	return { adapter, seen };
}

const unreachable: AxiosAdapter = async (config) => {
	throw new AxiosError('Network Error', 'ERR_NETWORK', config);
};

describe('the shared axios instance', () => {
	test('a write carries the request-source header, a read does not', async () => {
		const { adapter, seen } = fakeServer(200, { ok: true });
		const http = createHttp({ adapter });
		await http.get('/api/x');
		await http.post('/api/x', { a: 1 });
		expect(seen[0]!.headers.has(REQUEST_SOURCE_HEADER)).toBe(false);
		expect(seen[1]!.headers.get(REQUEST_SOURCE_HEADER)).toBe('dashboard');
	});

	test('a header set on the request itself is kept', async () => {
		const { adapter, seen } = fakeServer(200, {});
		await createHttp({ adapter }).post('/api/chat', {}, { headers: { [REQUEST_SOURCE_HEADER]: 'site-chat' } });
		expect(seen[0]!.headers.get(REQUEST_SOURCE_HEADER)).toBe('site-chat');
	});

	test('a refused request throws an ApiError with the status and the server body', async () => {
		const { adapter } = fakeServer(409, { error: 'That time is taken.' });
		const failure = await createHttp({ adapter }).post('/api/appointments', {}).catch((error: unknown) => error);
		expect(isApiError(failure)).toBe(true);
		const error = failure as ApiError;
		expect(error.status).toBe(409);
		expect(error.code).toBe('That time is taken.');
		expect(error.message).toBe('That time is taken.');
		expect(error.isNetworkError).toBe(false);
	});

	test('the sign-in refusal reason is read from the body', async () => {
		const { adapter } = fakeServer(401, { reason: 'unregistered' });
		const error = (await createHttp({ adapter }).post('/api/auth/phone-login', {}).catch((e: unknown) => e)) as ApiError;
		expect(error.reason).toBe('unregistered');
		expect(error.code).toBeUndefined();
	});

	test('an unreachable server is an ApiError with status 0', async () => {
		const error = (await createHttp({ adapter: unreachable }).get('/api/x').catch((e: unknown) => e)) as ApiError;
		expect(error).toBeInstanceOf(ApiError);
		expect(error.status).toBe(0);
		expect(error.isNetworkError).toBe(true);
	});
});

describe('toApiError', () => {
	test('keeps an ApiError as it is', () => {
		const original = new ApiError(500, {}, 'x');
		expect(toApiError(original)).toBe(original);
	});

	test('wraps anything else', () => {
		expect(toApiError(new Error('boom')).message).toBe('boom');
		expect(toApiError('weird').status).toBe(0);
	});

	test('ignores a body that is not an object', () => {
		const config = { headers: {} } as InternalAxiosRequestConfig;
		const response = { data: '<html>', status: 502, statusText: '', headers: {}, config } as AxiosResponse;
		const error = toApiError(new AxiosError('Bad Gateway', 'ERR_BAD_RESPONSE', config, null, response));
		expect(error.status).toBe(502);
		expect(error.data).toEqual({});
	});
});
