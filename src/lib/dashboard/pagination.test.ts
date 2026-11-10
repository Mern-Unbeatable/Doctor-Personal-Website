import { describe, expect, test } from 'vitest';
import { PAGE_SIZE, clampPage, pageCount, pageItems, pageRange } from './pagination';

describe('pageCount and clampPage', () => {
	test('always at least one page, rounding up', () => {
		expect(pageCount(0)).toBe(1);
		expect(pageCount(1)).toBe(1);
		expect(pageCount(PAGE_SIZE)).toBe(1);
		expect(pageCount(PAGE_SIZE + 1)).toBe(2);
		expect(pageCount(25, 10)).toBe(3);
	});

	test('keeps the current page inside the available pages', () => {
		expect(clampPage(0, 3)).toBe(1);
		expect(clampPage(2, 3)).toBe(2);
		expect(clampPage(9, 3)).toBe(3);
		expect(clampPage(Number.NaN, 3)).toBe(1);
	});
});

describe('pageRange (the "Showing 1-6 of 8" numbers)', () => {
	test('first, middle and last pages', () => {
		expect(pageRange(1, 8, 6)).toEqual({ from: 1, to: 6, total: 8 });
		expect(pageRange(2, 8, 6)).toEqual({ from: 7, to: 8, total: 8 });
		expect(pageRange(2, 12, 6)).toEqual({ from: 7, to: 12, total: 12 });
	});

	test('a short list and an empty list', () => {
		expect(pageRange(1, 3, 6)).toEqual({ from: 1, to: 3, total: 3 });
		expect(pageRange(1, 0, 6)).toEqual({ from: 0, to: 0, total: 0 });
	});
});

describe('pageItems (which page buttons to draw)', () => {
	test('shows every page when there are few', () => {
		expect(pageItems(1, 1)).toEqual([1]);
		expect(pageItems(2, 5)).toEqual([1, 2, 3, 4, 5]);
		expect(pageItems(4, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
	});

	test('collapses the far pages into gaps for long lists, always keeping first, last and neighbours', () => {
		expect(pageItems(1, 10)).toEqual([1, 2, 'gap', 10]);
		expect(pageItems(2, 10)).toEqual([1, 2, 3, 'gap', 10]);
		expect(pageItems(5, 10)).toEqual([1, 'gap', 4, 5, 6, 'gap', 10]);
		expect(pageItems(9, 10)).toEqual([1, 'gap', 8, 9, 10]);
		expect(pageItems(10, 10)).toEqual([1, 'gap', 9, 10]);
	});

	test('never repeats a number and always includes the current page', () => {
		for (let pages = 1; pages <= 40; pages++) {
			for (let current = 1; current <= pages; current++) {
				const items = pageItems(current, pages);
				const numbers = items.filter((item): item is number => item !== 'gap');
				expect(new Set(numbers).size, `${current}/${pages}`).toBe(numbers.length);
				expect(numbers, `${current}/${pages}`).toContain(current);
				expect(numbers[0]).toBe(1);
				expect(numbers.at(-1)).toBe(pages);
				expect([...numbers].sort((a, b) => a - b)).toEqual(numbers);
			}
		}
	});
});
