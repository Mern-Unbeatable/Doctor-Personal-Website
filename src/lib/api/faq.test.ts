import { AxiosError, type AxiosAdapter, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { createFaq, deleteFaq, getFaq, listFaqs, swapFaqOrder, updateFaq } from './api';
import { backend, setBackendUrl, type FaqRecord } from './backend';
import { authStore } from '../state/auth';

const seen: InternalAxiosRequestConfig[] = [];
let answer: (config: InternalAxiosRequestConfig) => { status: number; data: unknown } = () => ({ status: 200, data: {} });
const adapter: AxiosAdapter = async (config) => {
	seen.push(config);
	const { status, data } = answer(config);
	const response = { data, status, statusText: '', headers: {}, config } as AxiosResponse;
	if (status >= 200 && status < 300) return response;
	throw new AxiosError('failed', 'ERR_BAD_REQUEST', config, null, response);
};

const faq = (id: string, sortOrder: number): FaqRecord => ({ id, doctorId: 'd', question: { en: 'Q?', bn: 'প্র?' }, answer: { en: 'A.', bn: 'উ।' }, sortOrder, onHomePage: true, createdAt: '', updatedAt: '' });
const original = backend.defaults.adapter;

beforeEach(() => {
	seen.length = 0;
	setBackendUrl('https://doctor-api.maktechgroup.tech');
	authStore.getState().signIn({ token: 'tok', expiresAt: '2999-01-01T00:00:00.000Z', user: { id: 'u', role: 'DOCTOR', name: 'Dr', phone: '+8801712345678', countryCode: '+880' } });
	backend.defaults.adapter = adapter;
});
afterEach(() => {
	backend.defaults.adapter = original;
	authStore.getState().signOut();
});

describe('the FAQ calls (axios, to the backend)', () => {
	test('the list is asked for by page and size', async () => {
		answer = () => ({ status: 200, data: { items: [], page: 2, limit: 50, total: 0, showingFrom: 0, showingTo: 0 } });
		await listFaqs(2);
		expect(seen[0]!.method).toBe('get');
		expect(seen[0]!.url).toBe('/api/faq');
		expect(seen[0]!.params).toEqual({ page: 2, limit: 50 });
		expect(seen[0]!.baseURL).toBe('https://doctor-api.maktechgroup.tech');
	});

	test('one question is read by its id', async () => {
		answer = () => ({ status: 200, data: faq('a b', 0) });
		await getFaq('a b');
		expect(seen[0]!.url).toBe('/api/faq/a%20b');
	});

	test('adding sends both languages and the signed-in token', async () => {
		answer = () => ({ status: 201, data: faq('new', 1) });
		await createFaq({ question: { en: 'Q?', bn: 'প্র?' }, answer: { en: 'A.', bn: 'উ।' }, onHomePage: true });
		expect(seen[0]!.method).toBe('post');
		expect(seen[0]!.url).toBe('/api/faq');
		expect(JSON.parse(seen[0]!.data)).toEqual({ question: { en: 'Q?', bn: 'প্র?' }, answer: { en: 'A.', bn: 'উ।' }, onHomePage: true });
		expect(seen[0]!.headers.get('Authorization')).toBe('Bearer tok');
	});

	test('changing sends only the given fields, and deleting is a DELETE', async () => {
		answer = () => ({ status: 200, data: faq('a', 0) });
		await updateFaq('a', { sortOrder: 3 });
		expect(seen[0]!.method).toBe('patch');
		expect(JSON.parse(seen[0]!.data)).toEqual({ sortOrder: 3 });
		await deleteFaq('a');
		expect(seen[1]!.method).toBe('delete');
		expect(seen[1]!.url).toBe('/api/faq/a');
	});

	test('moving swaps the order of two questions', async () => {
		answer = () => ({ status: 200, data: faq('a', 0) });
		await swapFaqOrder(faq('a', 0), faq('b', 1));
		expect(seen.map((config) => [config.url, JSON.parse(config.data)])).toEqual([
			['/api/faq/a', { sortOrder: 1 }],
			['/api/faq/b', { sortOrder: 0 }],
		]);
	});

	test('a refusal arrives as an error with the status and the backend\'s words', async () => {
		answer = () => ({ status: 403, data: { message: 'Only the doctor can change the FAQ.' } });
		await expect(updateFaq('a', {})).rejects.toMatchObject({ status: 403, message: 'Only the doctor can change the FAQ.' });
	});
});
