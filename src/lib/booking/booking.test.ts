import { describe, expect, test } from 'vitest';
import { ONLINE_CONSULTATION_FEE, ONLINE_SCHEDULE } from '../chambers/content';
import { CHAMBERS } from '../chambers/sample';
import { BOOKING_WINDOW_DAYS, datesFor, formatDateLabel, formatTimeLabel, periodOf, slotsByPeriod, slotsFor, weekdayOf } from './availability';
import { bookingProblems, chooseChamber, chooseDate, chooseTime, chooseType, describeBooking, emptySelection, feeFor, scheduleFor } from './selection';

const POPULAR = CHAMBERS[0]!;
const OTHER = CHAMBERS[1]!;

describe('time slots', () => {
	test('start every 10 minutes, with no gap, and stop before closing time', () => {
		const slots = slotsFor(POPULAR.schedule);
		expect(slots[0]).toBe('11:00');
		expect(slots).toContain('13:00');
		expect(slots).toContain('13:10');
		expect(slots).not.toContain('13:05');
		expect(slots.at(-1)).toBe('18:50');
		// 11:00 to 19:00 is 48 appointments of 10 minutes
		expect(slots).toHaveLength(48);
	});

	test('a short day gives every slot', () => {
		const slots = slotsFor({ days: [1], from: '09:00', to: '09:45', slotMinutes: 10 });
		expect(slots).toEqual(['09:00', '09:10', '09:20', '09:30']);
	});

	test('a slot that would run past closing time is not offered', () => {
		expect(slotsFor({ days: [1], from: '09:00', to: '09:25', slotMinutes: 10 })).toEqual(['09:00', '09:10']);
	});

	test('the length is always 10 minutes, even for a schedule that was saved with another one', () => {
		expect(slotsFor({ days: [1], from: '09:00', to: '10:00', slotMinutes: 30 })).toHaveLength(6);
	});
});

describe('available dates', () => {
	// Wednesday 11 November 2026
	const today = new Date(2026, 10, 11);

	test('start tomorrow, cover the booking window and only fall on the chamber days', () => {
		const dates = datesFor(POPULAR.schedule, today);
		expect(dates[0]).toBe('2026-11-12');
		expect(dates).not.toContain('2026-11-11');
		for (const date of dates) expect(POPULAR.schedule.days).toContain(weekdayOf(date));
		expect(dates.at(-1)! <= '2026-12-02').toBe(true);
		// 21 days of Monday to Friday is 15 days
		expect(BOOKING_WINDOW_DAYS).toBe(21);
		expect(dates).toHaveLength(15);
	});

	test('a weekend chamber gives only Saturdays and Sundays', () => {
		const dates = datesFor(OTHER.schedule, today);
		expect(dates.length).toBeGreaterThan(0);
		for (const date of dates) expect([0, 6]).toContain(weekdayOf(date));
	});

	test('weekdayOf reads a plain date (Sunday is 0)', () => {
		expect(weekdayOf('2026-11-15')).toBe(0);
		expect(weekdayOf('2026-11-16')).toBe(1);
	});
});

describe('labels follow the language', () => {
	test('dates and times', () => {
		expect(formatDateLabel('2026-11-12', 'en')).toMatch(/Thu/);
		expect(formatDateLabel('2026-11-12', 'en')).toMatch(/12/);
		expect(formatDateLabel('2026-11-12', 'bn')).toMatch(/[ঀ-৲৴-৿]/);
		expect(formatTimeLabel('13:30', 'en')).toMatch(/1:30\s?PM/i);
		expect(formatTimeLabel('13:30', 'bn')).toMatch(/[ঀ-৲৴-৿]/);
		// Bangla writes the morning and the afternoon in Bangla too, not AM and PM
		expect(formatTimeLabel('13:30', 'bn')).not.toMatch(/[A-Za-z]/);
		expect(formatTimeLabel('13:30', 'bn')).toBe('১:৩০ অপরাহ্ণ');
		expect(formatTimeLabel('09:00', 'bn')).toBe('৯:০০ পূর্বাহ্ণ');
		expect(formatTimeLabel('00:00', 'bn')).toBe('১২:০০ পূর্বাহ্ণ');
		expect(formatTimeLabel('12:00', 'bn')).toBe('১২:০০ অপরাহ্ণ');
	});
});

describe('what the visitor has chosen so far', () => {
	test('offline is the first choice and nothing else is chosen yet', () => {
		expect(emptySelection()).toEqual({ type: 'offline', chamberId: '', date: '', time: '' });
	});

	test('choosing a date clears the time, choosing a chamber clears the date and the time', () => {
		let sel = chooseChamber(emptySelection(), POPULAR.id);
		sel = chooseTime(chooseDate(sel, '2026-11-12'), '11:00');
		expect(sel).toEqual({ type: 'offline', chamberId: POPULAR.id, date: '2026-11-12', time: '11:00' });
		expect(chooseDate(sel, '2026-11-13')).toMatchObject({ date: '2026-11-13', time: '' });
		expect(chooseChamber(sel, OTHER.id)).toEqual({ type: 'offline', chamberId: OTHER.id, date: '', time: '' });
	});

	test('choosing the same chamber again keeps the date and the time', () => {
		const sel = chooseTime(chooseDate(chooseChamber(emptySelection(), POPULAR.id), '2026-11-12'), '11:00');
		expect(chooseChamber(sel, POPULAR.id)).toBe(sel);
	});

	test('switching between offline and online starts the rest again', () => {
		const sel = chooseTime(chooseDate(chooseChamber(emptySelection(), POPULAR.id), '2026-11-12'), '11:00');
		expect(chooseType(sel, 'online')).toEqual({ type: 'online', chamberId: '', date: '', time: '' });
		expect(chooseType(sel, 'offline')).toBe(sel);
	});
});

describe('schedule and fee follow the choice', () => {
	test('offline needs a chamber; its own schedule and fee apply', () => {
		expect(scheduleFor(emptySelection(), CHAMBERS)).toBeNull();
		expect(feeFor(emptySelection(), CHAMBERS, ONLINE_CONSULTATION_FEE)).toBeNull();
		const sel = chooseChamber(emptySelection(), OTHER.id);
		expect(scheduleFor(sel, CHAMBERS)).toBe(OTHER.schedule);
		expect(feeFor(sel, CHAMBERS, ONLINE_CONSULTATION_FEE)).toBe(OTHER.offlineFee);
	});

	test('online needs no chamber: one schedule and one fee', () => {
		const sel = emptySelection('online');
		expect(scheduleFor(sel, CHAMBERS)).toBe(ONLINE_SCHEDULE);
		expect(feeFor(sel, CHAMBERS, ONLINE_CONSULTATION_FEE)).toBe(ONLINE_CONSULTATION_FEE);
	});

	test('the online hours can be the ones the doctor saved', () => {
		const custom = { days: [2], from: '08:00', to: '09:00', slotMinutes: 30 };
		expect(scheduleFor(emptySelection('online'), CHAMBERS, custom)).toBe(custom);
	});

	test('an unknown chamber id gives nothing', () => {
		expect(scheduleFor(chooseChamber(emptySelection(), 'nowhere'), CHAMBERS)).toBeNull();
	});
});

describe('what is still missing', () => {
	test('offline needs a chamber, a date and a time', () => {
		expect(bookingProblems(emptySelection(), CHAMBERS)).toEqual({ chamber: true, date: true, time: true });
		const sel = chooseChamber(emptySelection(), POPULAR.id);
		expect(bookingProblems(sel, CHAMBERS)).toEqual({ date: true, time: true });
		expect(bookingProblems(chooseDate(sel, '2026-11-12'), CHAMBERS)).toEqual({ time: true });
		expect(bookingProblems(chooseTime(chooseDate(sel, '2026-11-12'), '11:00'), CHAMBERS)).toEqual({});
	});

	test('online needs only a date and a time', () => {
		expect(bookingProblems(emptySelection('online'), CHAMBERS)).toEqual({ date: true, time: true });
	});

	test('a chamber that does not exist counts as no chamber', () => {
		expect(bookingProblems(chooseChamber(emptySelection(), 'nowhere'), CHAMBERS)).toMatchObject({ chamber: true });
	});
});

describe('the details sent with the request', () => {
	test('offline: type, chamber with address, time, fee and phone, in plain English for the doctor', () => {
		const sel = chooseTime(chooseDate(chooseChamber(emptySelection(), POPULAR.id), '2026-11-12'), '11:00');
		const text = describeBooking(sel, CHAMBERS, ONLINE_CONSULTATION_FEE, '+8801712345678');
		expect(text).toContain('Consultation: Offline');
		expect(text).toContain(POPULAR.name);
		expect(text).toContain(POPULAR.address);
		expect(text).toContain('11:00');
		expect(text).toContain(POPULAR.offlineFee);
		expect(text).toContain('+8801712345678');
	});

	test('online: no chamber line; the phone line is left out when empty', () => {
		const sel = chooseTime(chooseDate(emptySelection('online'), '2026-11-12'), '09:30');
		const text = describeBooking(sel, CHAMBERS, ONLINE_CONSULTATION_FEE, '');
		expect(text).toContain('Consultation: Online video');
		expect(text).not.toContain('Chamber');
		expect(text).not.toContain('Phone');
		expect(text).toContain(ONLINE_CONSULTATION_FEE);
	});
});

describe('parts of the day', () => {
	test('before noon is morning, until five is afternoon, then evening', () => {
		expect(periodOf('09:00')).toBe('morning');
		expect(periodOf('11:30')).toBe('morning');
		expect(periodOf('12:00')).toBe('afternoon');
		expect(periodOf('16:30')).toBe('afternoon');
		expect(periodOf('17:00')).toBe('evening');
		expect(periodOf('18:30')).toBe('evening');
	});

	test('the times are split in order, and a part with no time is left out', () => {
		expect(slotsByPeriod(slotsFor(POPULAR.schedule)).map((part) => part.period)).toEqual(['morning', 'afternoon', 'evening']);
		expect(slotsByPeriod(['10:00', '10:30', '13:00']).map((part) => part.times)).toEqual([['10:00', '10:30'], ['13:00']]);
		expect(slotsByPeriod([])).toEqual([]);
		const all = slotsFor(POPULAR.schedule);
		expect(slotsByPeriod(all).flatMap((part) => part.times)).toEqual(all);
	});
});
