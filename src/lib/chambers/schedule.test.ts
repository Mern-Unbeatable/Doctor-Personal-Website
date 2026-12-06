import { describe, expect, test } from 'vitest';
import { ONLINE_SCHEDULE, SLOT_MINUTES } from './content';
import { CHAMBERS } from './sample';
import { WEEKDAY_KEYS, scheduleFromForm, scheduleToForm, validateSchedule } from './schedule';

describe('schedule as the dashboard form holds it', () => {
	test('there are seven weekday switches, Sunday first', () => {
		expect([...WEEKDAY_KEYS]).toEqual(['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']);
	});

	test('every built-in schedule survives the trip through the form unchanged', () => {
		for (const schedule of [...CHAMBERS.map((chamber) => chamber.schedule), ONLINE_SCHEDULE]) {
			expect(scheduleFromForm(scheduleToForm(schedule))).toEqual(schedule);
		}
	});

	test('the form shows the days as switches and the opening and closing time', () => {
		const form = scheduleToForm({ days: [1, 6], from: '09:00', to: '17:00', slotMinutes: 30 });
		expect(form.days).toMatchObject({ monday: true, saturday: true, sunday: false, friday: false });
		expect(form).toEqual(expect.objectContaining({ from: '09:00', to: '17:00' }));
		expect(form).not.toHaveProperty('breakFrom');
		expect(form).not.toHaveProperty('slotMinutes');
	});

	test('the appointment length is the same for every chamber', () => {
		expect(scheduleFromForm({ days: { monday: true }, from: '09:00', to: '17:00', slotMinutes: 5 }).slotMinutes).toBe(SLOT_MINUTES);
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
	});

	test('at least one day is needed', () => {
		expect(validateSchedule({ ...good, days: [] })).toHaveProperty('days');
	});

	test('closing time must be after opening time, and there must be room for one slot', () => {
		expect(validateSchedule({ ...good, to: '09:00' })).toHaveProperty('to');
		expect(validateSchedule({ ...good, to: '08:00' })).toHaveProperty('to');
		expect(validateSchedule({ ...good, to: '09:05' })).toHaveProperty('to');
		expect(validateSchedule({ ...good, to: '09:10' })).not.toHaveProperty('to');
	});

	test('a time must be a real time', () => {
		expect(validateSchedule({ ...good, from: '25:00' })).toHaveProperty('from');
		expect(validateSchedule({ ...good, to: 'late' })).toHaveProperty('to');
	});
});
