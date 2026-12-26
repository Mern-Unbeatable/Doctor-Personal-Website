import { describe, expect, test } from 'vitest';
import { appointmentListHref, appointmentStatusFilter } from './list-filter';

describe('appointment list status filter', () => {
	test('reads a known status from the address and ignores anything else', () => {
		expect(appointmentStatusFilter('')).toBe('');
		expect(appointmentStatusFilter('?status=pending')).toBe('pending');
		expect(appointmentStatusFilter('status=confirmed')).toBe('confirmed');
		expect(appointmentStatusFilter('?status=waiting')).toBe('');
	});

	test('the pending chip opens the list already filtered', () => {
		expect(appointmentListHref('pending')).toBe('/dashboard/appointments?status=pending');
		expect(appointmentListHref('')).toBe('/dashboard/appointments');
	});
});
