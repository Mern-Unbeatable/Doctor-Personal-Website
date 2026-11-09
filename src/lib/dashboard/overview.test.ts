import { describe, expect, test } from 'vitest';
import type { Appointment, Patient } from '../store/collections';
import { buildOverview } from './overview';

const NOW = new Date('2026-11-09T18:00:00Z'); // Mon Nov 9, 10:00 in Los Angeles

const appointment = (over: Partial<Appointment> & { id: string }): Appointment => ({
	patient: 'Test Patient',
	service: 'General Medicine Consultation',
	date: '2026-11-09',
	time: '09:00',
	status: 'confirmed',
	phone: '',
	email: '',
	note: '',
	source: 'dashboard',
	createdAt: NOW.toISOString(),
	...over,
});

const patient = (over: Partial<Patient> & { id: string; name: string }): Patient => ({
	age: 40,
	gender: 'Female',
	phone: '',
	email: '',
	condition: 'Hypertension',
	notes: 'Takes medicine daily.',
	visits: 3,
	lastVisit: '2026-10-20',
	...over,
});

const posts = [
	{ title: 'Newest post', href: '/blog/newest', image: { src: '/assets/a.webp', alt: 'a', width: 1, height: 1 } },
	{ title: 'Older post', href: '/blog/older', image: { src: '/assets/b.webp', alt: 'b', width: 1, height: 1 } },
];

describe('buildOverview', () => {
	const appointments = [
		appointment({ id: '1', patient: 'Ann Lee', time: '10:30' }),
		appointment({ id: '2', patient: 'Bob Ray', time: '09:00', status: 'pending' }),
		appointment({ id: '3', patient: 'Cy Dunn', time: '11:00', status: 'cancelled' }),
		appointment({ id: '4', patient: 'Di Moss', date: '2026-11-10', time: '14:00', status: 'confirmed' }),
		appointment({ id: '5', patient: 'Ed Poe', date: '2026-11-12', time: '', status: 'pending' }),
		appointment({ id: '6', patient: 'Old Visit', date: '2026-11-02', status: 'completed' }),
	];

	test('counts today without cancelled visits, and pending and confirmed requests', () => {
		const data = buildOverview({ appointments, patients: [], posts, now: NOW });
		expect(data.visitsToday).toBe(2);
		expect(data.pendingTotal).toBe(2);
		expect(data.confirmedToday).toBe(1);
	});

	test("today's list is in time order and skips cancelled; tomorrow and the week fill the other filters", () => {
		const data = buildOverview({ appointments, patients: [], posts, now: NOW });
		expect(data.list.map((row) => row.name)).toEqual(['Bob Ray', 'Ann Lee', 'Di Moss', 'Ed Poe']);
		expect(data.list.map((row) => row.day)).toEqual(['today', 'today', 'tomorrow', 'later']);
		expect(data.list[0]).toMatchObject({ initials: 'BR', time: '9:00 AM' });
		expect(data.list[3]!.time).toBe('To be set');
	});

	test('the consultation card shows the next visit today with the patient record when one matches', () => {
		const data = buildOverview({
			appointments,
			patients: [patient({ id: 'p1', name: 'Bob Ray', age: 52, condition: 'Diabetes' })],
			posts,
			now: NOW,
		});
		expect(data.consultation).toMatchObject({ name: 'Bob Ray', initials: 'BR', service: 'General Medicine Consultation', condition: 'Diabetes', age: 52 });
	});

	test('with no visit today there is no consultation card', () => {
		const data = buildOverview({ appointments: [appointments[3]!], patients: [], posts, now: NOW });
		expect(data.consultation).toBeNull();
		expect(data.visitsToday).toBe(0);
	});

	test('upcoming is the next visit that has not happened yet', () => {
		const data = buildOverview({ appointments, patients: [], posts, now: NOW });
		expect(data.upcoming?.title).toBe('Di Moss');
		expect(data.upcoming?.when).toContain('Tue, Nov 10');
	});

	test('upcoming is empty when nothing is booked ahead', () => {
		const data = buildOverview({ appointments: [appointments[5]!], patients: [], posts, now: NOW });
		expect(data.upcoming).toBeNull();
	});

	test('calendar marks the days of the month that have appointments', () => {
		const data = buildOverview({ appointments, patients: [], posts, now: NOW });
		expect(data.markedDays).toEqual([2, 9, 10, 12]);
	});

	test('the daily read is the newest blog post, and is empty without posts', () => {
		expect(buildOverview({ appointments: [], patients: [], posts, now: NOW }).dailyRead?.title).toBe('Newest post');
		expect(buildOverview({ appointments: [], patients: [], posts: [], now: NOW }).dailyRead).toBeNull();
	});

	test('handles a completely empty clinic', () => {
		const data = buildOverview({ appointments: [], patients: [], posts: [], now: NOW });
		expect(data.visitsToday).toBe(0);
		expect(data.list).toEqual([]);
		expect(data.consultation).toBeNull();
		expect(data.upcoming).toBeNull();
	});
});
