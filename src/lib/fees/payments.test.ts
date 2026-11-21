import { existsSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { uiFor } from '../i18n/ui';
import { PAYMENT_GROUPS, PAYMENT_METHODS, methodsIn } from './payments';

describe('payment methods', () => {
	test('the five ways to pay are there, mobile banking first and the card gateway after', () => {
		expect(PAYMENT_METHODS.map((method) => method.id)).toEqual(['bkash', 'nagad', 'rocket', 'upay', 'stripe']);
		expect(methodsIn('mobile').map((method) => method.id)).toEqual(['bkash', 'nagad', 'rocket', 'upay']);
		expect(methodsIn('card').map((method) => method.id)).toEqual(['stripe']);
		expect(PAYMENT_GROUPS.flatMap((group) => methodsIn(group))).toHaveLength(PAYMENT_METHODS.length);
	});

	test('every method has a picture on disk and a name in English and in Bangla', () => {
		for (const method of PAYMENT_METHODS) {
			expect(existsSync(`public${method.image}`), method.image).toBe(true);
			expect(method.name.en).not.toBe('');
			expect(method.name.bn).toMatch(/[ঀ-৿]/);
		}
	});

	test('the section words are Bangla in the Bangla site', () => {
		for (const word of ['heading', 'subtitle', 'mobile', 'card'] as const) {
			expect(uiFor('bn').sections.payments[word]).toMatch(/[ঀ-৿]/);
			expect(uiFor('en').sections.payments[word]).not.toMatch(/[ঀ-৿]/);
		}
	});
});
