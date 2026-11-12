import { describe, expect, test } from 'vitest';
import { splitPrice } from '../fees/content';
import { CHAMBERS, ONLINE_CONSULTATION_FEE, ONLINE_SCHEDULE, getChamber } from './content';

describe('chambers (sample data)', () => {
	test('there are at least two, each with an id, a name, an address and a fee', () => {
		expect(CHAMBERS.length).toBeGreaterThanOrEqual(2);
		expect(new Set(CHAMBERS.map((chamber) => chamber.id)).size).toBe(CHAMBERS.length);
		for (const chamber of CHAMBERS) {
			expect(chamber.name.trim()).not.toBe('');
			expect(chamber.address.trim()).not.toBe('');
			expect(splitPrice(chamber.offlineFee).amount, chamber.id).toMatch(/^\d+$/);
		}
	});

	test('getChamber finds a chamber by id and gives undefined for an unknown one', () => {
		expect(getChamber(CHAMBERS[0]!.id)).toBe(CHAMBERS[0]);
		expect(getChamber('nowhere')).toBeUndefined();
	});

	test('the online video fee is one price with the same currency sign as the chambers', () => {
		const online = splitPrice(ONLINE_CONSULTATION_FEE);
		expect(online.amount).toMatch(/^\d+$/);
		expect(online.currency).toBe(splitPrice(CHAMBERS[0]!.offlineFee).currency);
	});
});

describe('chamber schedules (sample data)', () => {
	test('every chamber and the online service have days, hours and a slot length', () => {
		for (const schedule of [...CHAMBERS.map((chamber) => chamber.schedule), ONLINE_SCHEDULE]) {
			expect(schedule.days.length).toBeGreaterThan(0);
			for (const day of schedule.days) expect(day).toBeGreaterThanOrEqual(0), expect(day).toBeLessThanOrEqual(6);
			expect(schedule.from < schedule.to).toBe(true);
			expect(schedule.slotMinutes).toBeGreaterThan(0);
			if (schedule.breakFrom && schedule.breakTo) expect(schedule.from <= schedule.breakFrom && schedule.breakTo <= schedule.to).toBe(true);
		}
	});

	test('the chambers are open on different days, so changing the chamber changes the dates', () => {
		const [first, second] = CHAMBERS;
		expect(first!.schedule.days).not.toEqual(second!.schedule.days);
	});
});
