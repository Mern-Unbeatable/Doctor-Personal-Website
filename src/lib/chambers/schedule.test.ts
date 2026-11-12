import { describe, expect, test } from 'vitest';
import { CHAMBERS, ONLINE_SCHEDULE } from './content';
import { MAX_SLOT_MINUTES, MIN_SLOT_MINUTES, WEEKDAY_KEYS, scheduleFromForm, scheduleToForm, validateSchedule } from './schedule';

describe('schedule as the dashboard form holds it', () => {
	test('there are seven weekday switches, Sunday first', () => {
		expect([...WEEKDAY_KEYS]).toEqual(['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']);
	});

	test('every built-in schedule survives the trip through the form unchanged', () => {
		for (const schedule of [...CHAMBERS.map((chamber) => chamber.schedule), ONLINE_SCHEDULE]) {
			expect(scheduleFromForm(scheduleToForm(schedule))).toEqual(schedule);
		}
	});

	test('the form shows the days as switches and an empty break as empty boxes', () => {
		const form = scheduleToForm({ days: [1, 6], from: '09:00', to: '17:00', slotMinutes: 20 });
		expect(form.days).toMatchObject({ monday: true, saturday: true, sunday: false, friday: false });
		expect(form).toMatchObject({ from: '09:00', to: '17:00', slotMinutes: 20, breakFrom: '', breakTo: '' });
	});

	test('a break counts only when both ends are filled in', () => {
		const base = { days: { monday: true }, from: '09:00', to: '17:00', slotMinutes: 30 };
		expect(scheduleFromForm({ ...base, breakFrom: '12:00', breakTo: '' })).not.toHaveProperty('breakFrom');
		expect(scheduleFromForm({ ...base, breakFrom: '12:00', breakTo: '13:00' })).toMatchObject({ breakFrom: '12:00', breakTo: '13:00' });
	});

	test('days come out as numbers in week order', () => {
		const schedule = scheduleFromForm({ days: { saturday: true, monday: true, sunday: false }, from: '09:00', to: '10:00', slotMinutes: 30 });
		expect(schedule.days).toEqual([1, 6]);
	});
});

describe('validateSchedule', () => {
	const good = { days: [1], from: '09:00', to: '17:00', slotMinutes: 30 };

	test('a sensible schedule has no problems', () => {
		expect(validateSchedule(good)).toEqual({});
		expect(validateSchedule({ ...good, breakFrom: '12:00', breakTo: '13:00' })).toEqual({});
	});

	test('at least one day is needed', () => {
		expect(validateSchedule({ ...good, days: [] })).toHaveProperty('days');
	});

	test('closing time must be after opening time, and there must be room for one slot', () => {
		expect(validateSchedule({ ...good, to: '09:00' })).toHaveProperty('to');
		expect(validateSchedule({ ...good, to: '08:00' })).toHaveProperty('to');
		expect(validateSchedule({ ...good, to: '09:15' })).toHaveProperty('to');
	});

	test('a time must be a real time', () => {
		expect(validateSchedule({ ...good, from: '25:00' })).toHaveProperty('from');
		expect(validateSchedule({ ...good, to: 'late' })).toHaveProperty('to');
	});

	test('the slot length stays between the smallest and largest allowed', () => {
		expect(validateSchedule({ ...good, slotMinutes: MIN_SLOT_MINUTES - 1 })).toHaveProperty('slotMinutes');
		expect(validateSchedule({ ...good, slotMinutes: MAX_SLOT_MINUTES + 1 })).toHaveProperty('slotMinutes');
		expect(validateSchedule({ ...good, slotMinutes: Number.NaN })).toHaveProperty('slotMinutes');
		expect(validateSchedule({ ...good, slotMinutes: MIN_SLOT_MINUTES })).toEqual({});
	});

	test('a break must be inside the working hours and end after it starts', () => {
		expect(validateSchedule({ ...good, breakFrom: '08:00', breakTo: '09:00' })).toHaveProperty('breakTo');
		expect(validateSchedule({ ...good, breakFrom: '13:00', breakTo: '12:00' })).toHaveProperty('breakTo');
		expect(validateSchedule({ ...good, breakFrom: '16:00', breakTo: '18:00' })).toHaveProperty('breakTo');
	});
});
