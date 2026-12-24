import { describe, expect, test } from 'vitest';
import { nextCategory } from './toggle';

describe('nextCategory (keys on the Offline | Online toggle)', () => {
	test('right and down go to the next option, left and up to the one before', () => {
		expect(nextCategory('offline', 'ArrowRight')).toBe('online');
		expect(nextCategory('offline', 'ArrowDown')).toBe('online');
		expect(nextCategory('online', 'ArrowLeft')).toBe('offline');
		expect(nextCategory('online', 'ArrowUp')).toBe('offline');
	});

	test('it stops at the ends instead of wrapping', () => {
		expect(nextCategory('online', 'ArrowRight')).toBe('online');
		expect(nextCategory('offline', 'ArrowLeft')).toBe('offline');
	});

	test('Home and End jump to the first and last option', () => {
		expect(nextCategory('online', 'Home')).toBe('offline');
		expect(nextCategory('offline', 'End')).toBe('online');
	});

	test('follows the order it is given (Online first on the pricing section)', () => {
		const onlineFirst = ['online', 'offline'] as const;
		expect(nextCategory('online', 'ArrowRight', onlineFirst)).toBe('offline');
		expect(nextCategory('offline', 'ArrowLeft', onlineFirst)).toBe('online');
		expect(nextCategory('offline', 'Home', onlineFirst)).toBe('online');
		expect(nextCategory('online', 'End', onlineFirst)).toBe('offline');
	});

	test('other keys do nothing', () => {
		expect(nextCategory('offline', 'a')).toBeNull();
		expect(nextCategory('offline', 'Enter')).toBeNull();
	});
});
