import { existsSync, readdirSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { uiFor } from '../i18n/ui';
import { PAYMENT_LOGOS } from './payments';

describe('payment logos', () => {
	test('the one picture is on disk, and it is the only file in the payments folder', () => {
		expect(PAYMENT_LOGOS.src).toBe('/assets/payments/SSLCommerz-Payment.png');
		expect(existsSync(`public${PAYMENT_LOGOS.src}`)).toBe(true);
		expect(readdirSync('public/assets/payments')).toEqual(['SSLCommerz-Payment.png']);
		expect(PAYMENT_LOGOS.width / PAYMENT_LOGOS.height).toBeGreaterThan(4);
	});

	test('the words are Bangla in the Bangla site and English in the English one', () => {
		for (const word of ['heading', 'subtitle', 'alt', 'payWith'] as const) {
			expect(uiFor('bn').sections.payments[word]).toMatch(/[ঀ-৿]/);
			expect(uiFor('en').sections.payments[word]).not.toMatch(/[ঀ-৿]/);
		}
	});
});
