import { describe, expect, test } from 'vitest';
import { appointmentListHref, appointmentPageParam, appointmentPlace, appointmentStatusFilter, quickStatusActions } from './list-filter';

describe('appointment list helpers', () => {
	test('reads a known status from the address and ignores anything else', () => {
		expect(appointmentStatusFilter('')).toBe('');
		expect(appointmentStatusFilter('?status=pending')).toBe('pending');
		expect(appointmentStatusFilter('status=confirmed')).toBe('confirmed');
		expect(appointmentStatusFilter('?status=waiting')).toBe('');
	});

	test('reads positive integer page numbers and defaults anything else to 1', () => {
		expect(appointmentPageParam('')).toBe(1);
		expect(appointmentPageParam('?page=2')).toBe(2);
		expect(appointmentPageParam('?status=pending&page=3')).toBe(3);
		expect(appointmentPageParam('?page=0')).toBe(1);
		expect(appointmentPageParam('?page=abc')).toBe(1);
	});

	test('builds clean appointment list links for status and page', () => {
		expect(appointmentListHref('pending')).toBe('/dashboard/appointments?status=pending');
		expect(appointmentListHref('pending', 2)).toBe('/dashboard/appointments?status=pending&page=2');
		expect(appointmentListHref('', 2)).toBe('/dashboard/appointments?page=2');
		expect(appointmentListHref('', 1)).toBe('/dashboard/appointments');
	});

	test('formats chamber name or falls back to Online video', () => {
		expect(appointmentPlace({ chamberId: 'ch-1', chamberName: { en: 'Square Hospital', bn: 'স্কয়ার হাসপাতাল' } })).toBe('Square Hospital');
		expect(appointmentPlace({ chamberId: 'ch-1', chamberName: { en: '', bn: 'স্কয়ার হাসপাতাল' } })).toBe('স্কয়ার হাসপাতাল');
		expect(appointmentPlace({ chamberId: '', chamberName: null as unknown as { en: string; bn: string } })).toBe('Online video');
		expect(appointmentPlace({ chamberId: null as unknown as string, chamberName: null as unknown as { en: string; bn: string } })).toBe('Online video');
	});

	test('returns valid one-click status transitions only for active appointments', () => {
		expect(quickStatusActions('pending').map((action) => action.next)).toEqual(['confirmed', 'cancelled']);
		expect(quickStatusActions('confirmed').map((action) => action.next)).toEqual(['completed', 'cancelled']);
		expect(quickStatusActions('completed')).toEqual([]);
		expect(quickStatusActions('cancelled')).toEqual([]);
	});
});
