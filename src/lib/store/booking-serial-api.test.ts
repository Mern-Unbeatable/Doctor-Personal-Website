import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeEach, describe, expect, test, vi } from 'vitest';
import { createRecord, createWebsiteAppointment, listRecords, slotAvailability, updateRecord } from './admin-api';
import { slotsFor } from '../booking/availability';
import { SAMPLE_CHAMBERS, stubBackendChambers } from '../chambers/test-support';
import { toChamber } from '../chambers/backend';
import { SERVICES_PAGE_CARDS } from '../services-page/sample';
import type { Appointment } from './collections';

/**
 * Booking with serial numbers: every appointment is 10 minutes, a time goes to one patient only, the serial number follows
 * the time, and a full day sends the patient to the compounder or the doctor.
 */

let dir = '';
const dirs: string[] = [];

beforeEach(async () => {
	dir = await mkdtemp(path.join(tmpdir(), 'dr-serial-'));
	dirs.push(dir);
	vi.stubEnv('CONTENT_DATA_DIR', dir);
	vi.stubEnv('VERCEL', '');
	stubBackendChambers();
});

afterAll(async () => {
	vi.unstubAllEnvs();
	await Promise.all(dirs.map((d) => rm(d, { recursive: true, force: true })));
});

const [popular, weekend] = SAMPLE_CHAMBERS.map((record) => toChamber(record, 'en'));
const SERVICE = SERVICES_PAGE_CARDS[0]!.title;

/** The next date (after today) that falls on this weekday: 0 is Sunday. */
function nextWeekday(day: number): string {
	const date = new Date();
	date.setUTCDate(date.getUTCDate() + 1);
	while (date.getUTCDay() !== day) date.setUTCDate(date.getUTCDate() + 1);
	return date.toISOString().slice(0, 10);
}
const MONDAY = nextWeekday(1);
const SUNDAY = nextWeekday(0);

const slots = slotsFor(popular!.schedule);
const book = (over: Record<string, string> = {}) =>
	createWebsiteAppointment({ name: 'Jane Doe', email: 'jane@example.com', phone: '', date: MONDAY, service: SERVICE, message: 'Hello', chamber: popular!.id, time: slots[0]!, ...over });
/** The appointments with a chamber and a time: the sample appointments of the dashboard have none. */
const appointments = async () => ((await listRecords('appointments')) as unknown as Appointment[]).filter((item) => item.chamberId);
const everyAppointment = async () => (await listRecords('appointments')) as unknown as Appointment[];

describe('a visitor books a time', () => {
	test('the time is saved with its serial number: the first time of the day is serial 1, then 2, in steps of 10 minutes', async () => {
		const first = await book({ time: '11:00' });
		expect(first.status, JSON.stringify(first.body)).toBe(201);
		expect(first.body).toMatchObject({ serial: 1, time: '11:00', date: MONDAY });
		const third = await book({ name: 'Amy', time: '11:20' });
		expect(third.body).toMatchObject({ serial: 3, time: '11:20' });
		const saved = (await appointments()).find((item) => item.id === third.body.id)!;
		expect(saved).toMatchObject({ chamberId: popular!.id, time: '11:20', serial: 3, date: MONDAY, status: 'pending', source: 'website' });
	});

	test('a time already given is refused, so two bookings never overlap, and another time still works', async () => {
		await book({ time: '11:10' });
		const again = await book({ name: 'Someone else', time: '11:10' });
		expect(again.status).toBe(409);
		expect(again.body).toMatchObject({ code: 'taken' });
		expect(String(again.body.error)).toContain('Serial 2 (11:10) is already booked');
		expect((await book({ name: 'Someone else', time: '11:20' })).status).toBe(201);
		expect(await appointments()).toHaveLength(2);
	});

	test('the same time on another day, or in another chamber, is free', async () => {
		await book({ time: '11:10' });
		expect((await book({ date: nextWeekday(2), time: '11:10' })).status).toBe(201);
		expect((await book({ chamber: weekend!.id, date: SUNDAY, time: weekend!.schedule.from })).status).toBe(201);
	});

	test('two visitors sending the same time at once: one gets it, the other is told', async () => {
		const results = await Promise.all([book({ name: 'First', time: '12:00' }), book({ name: 'Second', time: '12:00' })]);
		expect(results.map((result) => result.status).sort()).toEqual([201, 409]);
		expect((await appointments()).filter((item) => item.time === '12:00')).toHaveLength(1);
	});

	test('a time that is not one of the appointment times, or on a closed day, is refused', async () => {
		const between = await book({ time: '11:05' });
		expect(between.status).toBe(409);
		expect(between.body).toMatchObject({ code: 'not-a-time' });
		const closed = await book({ date: SUNDAY, time: '11:00' });
		expect(closed.status).toBe(409);
		expect(closed.body).toMatchObject({ code: 'closed' });
		expect(await appointments()).toEqual([]);
	});

	test('the home contact form sends its fields and does not invent a time', async () => {
		const posts: unknown[] = [];
		const earlier = globalThis.fetch;
		vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
			if (String(url).includes('/api/appointments') && init?.method === 'POST') {
				posts.push(JSON.parse(String(init.body)));
				return new Response(JSON.stringify({ id: 'apt-home' }), { status: 201 });
			}
			return earlier(url, init);
		});
		const result = await createWebsiteAppointment({ name: 'Jane Doe', email: 'jane@example.com', phone: '+880 1712345678', date: MONDAY, service: SERVICE, message: 'Hello', chamber: popular!.id });
		expect(result.status, JSON.stringify(result.body)).toBe(201);
		expect(posts).toEqual([
			{
				patientName: 'Jane Doe',
				phone: '+880 1712345678',
				email: 'jane@example.com',
				serviceId: 'general-medicine',
				chamberId: popular!.id,
				appointmentDate: MONDAY,
				notes: 'Hello',
			},
		]);
	});

	test('online video is sent with every field except the chamber', async () => {
		const posts: unknown[] = [];
		const earlier = globalThis.fetch;
		vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
			if (String(url).includes('/api/appointments') && init?.method === 'POST') {
				posts.push(JSON.parse(String(init.body)));
				return new Response(JSON.stringify({ id: 'apt-online', serial: 4 }), { status: 201 });
			}
			return earlier(url, init);
		});
		const result = await createWebsiteAppointment({ name: 'Jane Doe', email: 'jane@example.com', phone: '+880 1712345678', date: MONDAY, service: SERVICE, message: 'Hello', chamber: 'online', time: '09:30' });
		expect(result.status, JSON.stringify(result.body)).toBe(201);
		expect(posts).toEqual([
			{
				patientName: 'Jane Doe',
				phone: '+880 1712345678',
				email: 'jane@example.com',
				serviceId: 'general-medicine',
				appointmentDate: MONDAY,
				appointmentTime: '9:30 AM',
				notes: 'Hello',
			},
		]);
	});

	test('a time chosen on the contact form is sent as the API clock', async () => {
		const posts: unknown[] = [];
		const earlier = globalThis.fetch;
		vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
			if (String(url).includes('/api/appointments') && init?.method === 'POST') {
				posts.push(JSON.parse(String(init.body)));
				return new Response(JSON.stringify({ id: 'apt-time', serial: 1 }), { status: 201 });
			}
			return earlier(url, init);
		});
		const result = await createWebsiteAppointment({ name: 'Jane Doe', email: 'jane@example.com', phone: '+880 1712345678', date: MONDAY, service: SERVICE, message: 'Hello', chamber: popular!.id, time: '10:00' });
		expect(result.status, JSON.stringify(result.body)).toBe(201);
		expect(posts[0]).toMatchObject({ appointmentTime: '10:00 AM', appointmentDate: MONDAY, chamberId: popular!.id });
	});

	test('an unknown chamber is refused, and a request with no time is still saved as before (the short contact form)', async () => {
		expect((await book({ chamber: 'nowhere' })).status).toBe(422);
		const contact = await createWebsiteAppointment({ name: 'Jane Doe', email: 'jane@example.com', phone: '', date: '', service: SERVICE, message: 'Hi' });
		expect(contact.status).toBe(201);
		const saved = (await everyAppointment()).find((item) => item.id === contact.body.id)!;
		expect(saved.time).toBe('');
		expect(saved.serial).toBeUndefined();
	});

	test('the online clinic has serial numbers too', async () => {
		const result = await book({ chamber: 'online', date: MONDAY, time: '09:30' });
		expect(result.status, JSON.stringify(result.body)).toBe(201);
		expect(result.body).toMatchObject({ serial: 4, time: '09:30' });
	});
});

describe('a full day, and a cancelled booking', () => {
	test('when every serial of the day is taken the visitor is told to contact the compounder or the doctor', async () => {
		for (const time of slots) expect((await book({ name: `P ${time}`, time })).status).toBe(201);
		const extra = await book({ name: 'Too late', time: slots[0]! });
		expect(extra.status).toBe(409);
		expect(extra.body).toMatchObject({ code: 'full' });
		expect(String(extra.body.error)).toContain('contact the compounder or the doctor');
		const day = await slotAvailability(popular!.id, MONDAY);
		expect(day.body).toMatchObject({ open: true, total: slots.length, full: true });
		expect((day.body.taken as string[]).length).toBe(slots.length);
	});

	test('a cancelled appointment keeps its serial: nobody else is given that time', async () => {
		const first = await book({ time: '11:30' });
		const cancel = await updateRecord('appointments', String(first.body.id), {
			patient: 'Jane Doe',
			phone: '',
			email: 'jane@example.com',
			service: SERVICE,
			date: MONDAY,
			chamber: popular!.id,
			time: '11:30',
			status: 'cancelled',
			note: '',
		});
		expect(cancel.status, JSON.stringify(cancel.body)).toBe(200);
		const again = await book({ name: 'Next', time: '11:30' });
		expect(again.status).toBe(409);
		expect(again.body).toMatchObject({ code: 'taken' });
		const day = await slotAvailability(popular!.id, MONDAY);
		expect(day.body.taken).toEqual(['11:30']);
	});

	test('what the booking page may ask: only times, never names, and a bad request is refused', async () => {
		await book({ name: 'Private Person', time: '11:00' });
		const day = await slotAvailability(popular!.id, MONDAY);
		expect(JSON.stringify(day.body)).not.toContain('Private Person');
		expect(day.body).toMatchObject({ taken: ['11:00'], full: false });
		expect((await slotAvailability(popular!.id, 'tomorrow')).status).toBe(400);
		expect((await slotAvailability('nowhere', MONDAY)).status).toBe(404);
		expect((await slotAvailability(popular!.id, SUNDAY)).body).toMatchObject({ open: false });
	});
});

describe('the compounder or the doctor gives a time in the dashboard', () => {
	const form = (over: Record<string, unknown> = {}) => ({
		patient: 'Walk In',
		phone: '',
		email: '',
		service: SERVICE,
		date: MONDAY,
		chamber: popular!.id,
		time: '14:00',
		status: 'confirmed',
		note: '',
		...over,
	});

	test('the serial number is worked out from the chamber and the time', async () => {
		const result = await createRecord('appointments', form());
		expect(result.status, JSON.stringify(result.body)).toBe(201);
		expect((await appointments())[0]).toMatchObject({ chamberId: popular!.id, time: '14:00', serial: slots.indexOf('14:00') + 1 });
	});

	test('a time a patient already has is refused, and the message says whose it is', async () => {
		await book({ name: 'Website Patient', time: '14:00' });
		const clash = await createRecord('appointments', form());
		expect(clash.status).toBe(422);
		expect(String((clash.body.errors as Record<string, string>).time)).toContain("Website Patient's");
		expect(await appointments()).toHaveLength(1);
	});

	test('a chamber needs a time that fits, and no chamber means no rules (as before)', async () => {
		expect((await createRecord('appointments', form({ time: '' }))).status).toBe(422);
		expect((await createRecord('appointments', form({ time: '14:05' }))).status).toBe(422);
		expect((await createRecord('appointments', form({ date: SUNDAY }))).status).toBe(422);
		expect((await createRecord('appointments', form({ chamber: '', time: '' }))).status).toBe(201);
	});

	test('changing an appointment keeps its own time free for itself, and moving it to a taken time is refused', async () => {
		const mine = await createRecord('appointments', form({ time: '15:00' }));
		await createRecord('appointments', form({ patient: 'Other', time: '15:10' }));
		const id = String(mine.body.id);
		expect((await updateRecord('appointments', id, form({ time: '15:00', status: 'completed' }))).status).toBe(200);
		expect((await updateRecord('appointments', id, form({ time: '15:10' }))).status).toBe(422);
		expect((await updateRecord('appointments', id, form({ time: '15:20' }))).status).toBe(200);
		expect((await appointments()).find((item) => item.id === id)).toMatchObject({ time: '15:20', serial: slots.indexOf('15:20') + 1 });
	});
});
