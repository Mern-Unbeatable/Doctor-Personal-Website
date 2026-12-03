import { describe, expect, test } from 'vitest';
import type { WeeklySchedule } from '../chambers/content';
import { dayBooking, isOpenOn, serialOf, slotProblem, slotProblemText, timeOfSerial } from './serial';
import { nextFreeTime } from './selection';

// Monday to Friday, 10:00 to 11:00: six appointments of 10 minutes.
const SCHEDULE: WeeklySchedule = { days: [1, 2, 3, 4, 5], from: '10:00', to: '11:00', slotMinutes: 10 };
const MONDAY = '2026-12-07';
const SUNDAY = '2026-12-06';
const ALL = ['10:00', '10:10', '10:20', '10:30', '10:40', '10:50'];

describe('serial numbers follow the times of the day', () => {
	test('the first appointment is serial 1 and each next one is the next number, every 10 minutes', () => {
		expect(serialOf(SCHEDULE, '10:00')).toBe(1);
		expect(serialOf(SCHEDULE, '10:10')).toBe(2);
		expect(serialOf(SCHEDULE, '10:50')).toBe(6);
		expect(timeOfSerial(SCHEDULE, 3)).toBe('10:20');
		expect(timeOfSerial(SCHEDULE, 7)).toBeUndefined();
		expect(timeOfSerial(SCHEDULE, 0)).toBeUndefined();
	});

	test('a time that is not an appointment time has no serial', () => {
		expect(serialOf(SCHEDULE, '10:05')).toBe(0);
		expect(serialOf(SCHEDULE, '11:00')).toBe(0);
		expect(serialOf(SCHEDULE, '09:50')).toBe(0);
		expect(serialOf(SCHEDULE, '')).toBe(0);
	});

	test('serial and time are the same thing seen two ways, for every appointment of the day', () => {
		for (const [index, time] of ALL.entries()) {
			expect(serialOf(SCHEDULE, time)).toBe(index + 1);
			expect(timeOfSerial(SCHEDULE, index + 1)).toBe(time);
		}
	});
});

describe('a day fills up one time at a time', () => {
	test('taken and free times are split in order, and the day is full only when nothing is left', () => {
		const state = dayBooking(SCHEDULE, ['10:20', '10:00']);
		expect(state).toMatchObject({ total: 6, taken: ['10:00', '10:20'], free: ['10:10', '10:30', '10:40', '10:50'], full: false });
		expect(dayBooking(SCHEDULE, ALL).full).toBe(true);
		expect(dayBooking(SCHEDULE, [])).toMatchObject({ taken: [], full: false });
	});

	test('a time given to someone can never be given again, so two bookings never overlap', () => {
		expect(slotProblem(SCHEDULE, MONDAY, '10:10', [])).toBeUndefined();
		expect(slotProblem(SCHEDULE, MONDAY, '10:10', ['10:10'])).toBe('taken');
		expect(slotProblem(SCHEDULE, MONDAY, '10:20', ['10:10'])).toBeUndefined();
	});

	test('a closed day, a time between appointments and a full day are refused', () => {
		expect(isOpenOn(SCHEDULE, SUNDAY)).toBe(false);
		expect(slotProblem(SCHEDULE, SUNDAY, '10:00', [])).toBe('closed');
		expect(slotProblem(SCHEDULE, MONDAY, '10:05', [])).toBe('not-a-time');
		expect(slotProblem(SCHEDULE, MONDAY, '10:00', ALL)).toBe('full');
	});

	test('the refusal says what to do: another time, another date, or contact the clinic', () => {
		const place = { id: 'c', name: 'City Chamber', schedule: SCHEDULE };
		expect(slotProblemText('taken', place, '10:20')).toContain('Serial 3 (10:20) is already booked');
		expect(slotProblemText('full', place, '10:20')).toContain('contact the compounder or the doctor');
		expect(slotProblemText('closed', place, '10:20')).toContain('City Chamber is closed');
		expect(slotProblemText('not-a-time', place, '10:05')).toContain('every 10 minutes from 10:00 to 11:00');
	});
});

describe('the time the system gives on its own', () => {
	const slots = ['11:00', '11:10', '11:20', '11:30'];
	test('is the first free serial in order', () => {
		expect(nextFreeTime(slots, [])).toBe('11:00');
		expect(nextFreeTime(slots, ['11:00', '11:10'])).toBe('11:20');
	});
	test('skips a time that is taken in the middle and is empty when the day is full', () => {
		expect(nextFreeTime(slots, ['11:00', '11:20'])).toBe('11:10');
		expect(nextFreeTime(slots, slots)).toBe('');
		expect(nextFreeTime([], [])).toBe('');
	});
});
