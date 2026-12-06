import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type { FaqRecord } from '../api/backend';
import { getFaqItems, localizeFaq } from './backend';

const record = (id: string, sortOrder: number, extra: Partial<FaqRecord> = {}): FaqRecord => ({
	id,
	doctorId: 'd1',
	question: { en: `Question ${id}?`, bn: `প্রশ্ন ${id}?` },
	answer: { en: `Answer ${id}.`, bn: `উত্তর ${id}।` },
	sortOrder,
	onHomePage: true,
	createdAt: `2026-12-0${sortOrder + 1}T00:00:00.000Z`,
	updatedAt: '2026-12-06T00:00:00.000Z',
	...extra,
});

const page = (items: FaqRecord[], total = items.length) => new Response(JSON.stringify({ items, page: 1, limit: 50, total, showingFrom: 1, showingTo: items.length }), { status: 200 });

beforeEach(() => {
	vi.stubEnv('BACKEND_API_URL', 'https://backend.test');
});
afterEach(() => {
	vi.unstubAllEnvs();
	vi.unstubAllGlobals();
});

describe('a question in the visitor\'s language', () => {
	test('English and Bangla come from the same record', () => {
		expect(localizeFaq(record('a', 0), 'en')).toEqual({ id: 'a', question: 'Question a?', answer: 'Answer a.' });
		expect(localizeFaq(record('a', 0), 'bn')).toEqual({ id: 'a', question: 'প্রশ্ন a?', answer: 'উত্তর a।' });
	});

	test('a language with no text falls back to English', () => {
		const half = record('a', 0, { question: { en: 'English only?', bn: '' }, answer: { en: 'Yes.', bn: ' ' } });
		expect(localizeFaq(half, 'bn')).toEqual({ id: 'a', question: 'English only?', answer: 'Yes.' });
	});
});

describe('reading the questions from the backend on the server', () => {
	test('asks the backend for the list, in the doctor\'s order', async () => {
		const fetchMock = vi.fn(async () => page([record('b', 1), record('a', 0)]));
		vi.stubGlobal('fetch', fetchMock);
		const items = await getFaqItems('en');
		expect(items.map((item) => item.id)).toEqual(['a', 'b']);
		const url = String((fetchMock.mock.calls[0] as unknown[])[0]);
		expect(url).toBe('https://backend.test/api/faq?page=1&limit=50');
	});

	test('the home page asks for the home questions only, at most four', async () => {
		const fetchMock = vi.fn(async () => page([record('a', 0)]));
		vi.stubGlobal('fetch', fetchMock);
		await getFaqItems('en', { homeOnly: true, max: 4 });
		expect(String((fetchMock.mock.calls[0] as unknown[])[0])).toBe('https://backend.test/api/faq?page=1&limit=4&onHomePage=true');
		expect(fetchMock).toHaveBeenCalledTimes(1);
	});

	test('more than one page of questions is read until all are in', async () => {
		const first = Array.from({ length: 50 }, (_, i) => record(`q${i}`, i));
		const fetchMock = vi.fn().mockResolvedValueOnce(page(first, 51)).mockResolvedValueOnce(page([record('last', 50)], 51));
		vi.stubGlobal('fetch', fetchMock);
		expect(await getFaqItems('en')).toHaveLength(51);
		expect(fetchMock).toHaveBeenCalledTimes(2);
	});

	test('a backend that cannot be reached, or refuses, gives an empty list instead of an error', async () => {
		vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 500 })));
		expect(await getFaqItems('en')).toEqual([]);
		vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('down'); }));
		expect(await getFaqItems('en')).toEqual([]);
	});

	test('with no backend address nothing is asked', async () => {
		vi.stubEnv('BACKEND_API_URL', '');
		const fetchMock = vi.fn();
		vi.stubGlobal('fetch', fetchMock);
		expect(await getFaqItems('en')).toEqual([]);
		expect(fetchMock).not.toHaveBeenCalled();
	});

	test('a malformed item is left out', async () => {
		vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ items: [{ nonsense: true }, record('a', 0)], total: 2 }), { status: 200 })));
		expect((await getFaqItems('en')).map((item) => item.id)).toEqual(['a']);
	});
});
