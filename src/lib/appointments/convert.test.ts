import { describe, expect, test } from 'vitest';
import { apiStatus, clockToApiTime, formStatus } from './convert';

describe('appointment clocks and status', () => {
	test('the form clock is the same time the booking request sends', () => {
		expect(clockToApiTime('16:00')).toBe('4:00 PM');
		expect(clockToApiTime('10:10')).toBe('10:10 AM');
		expect(clockToApiTime('4:00 PM')).toBe('4:00 PM');
	});

	test('status stays the four words the dashboard already shows', () => {
		expect(formStatus('CONFIRMED')).toBe('confirmed');
		expect(apiStatus('pending')).toBe('PENDING');
	});
});
