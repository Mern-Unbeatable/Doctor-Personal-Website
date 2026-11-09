import type { Appointment, Patient } from '../store/collections';
import { isoDay } from '../store/private-seeds';
import { formatDate, formatTime } from './admin-config';

/** Turns the saved appointments, patients and blog posts into what the overview page shows. */

export type RowDay = 'today' | 'tomorrow' | 'later';

export interface OverviewRow {
	id: string;
	name: string;
	initials: string;
	visit: string;
	time: string;
	tone: 'mint' | 'steel' | 'sand';
	day: RowDay;
}

export interface OverviewData {
	visitsToday: number;
	pendingTotal: number;
	confirmedToday: number;
	/** Visits from today to a week ahead, in date and time order. Cancelled ones are left out. */
	list: OverviewRow[];
	consultation: {
		id: string;
		name: string;
		initials: string;
		service: string;
		status: Appointment['status'];
		time: string;
		contact: string;
		note: string;
		age: number | null;
		condition: string;
		lastVisit: string;
	} | null;
	upcoming: { title: string; service: string; when: string } | null;
	/** Days of the current month that have an appointment. */
	markedDays: number[];
	dailyRead: { title: string; href: string; image: { src: string; alt: string; width: number; height: number } } | null;
}

interface Input {
	appointments: readonly Appointment[];
	patients: readonly Patient[];
	posts: readonly { title: string; href: string; image: OverviewData['dailyRead'] extends infer R ? (R extends { image: infer I } ? I : never) : never }[];
	now: Date;
}

const DAY = 86_400_000;
const TONES = ['mint', 'steel', 'sand'] as const;

export function initialsOf(name: string): string {
	const parts = name.trim().split(/\s+/).filter(Boolean);
	const letters = parts.length > 1 ? parts[0]![0]! + parts.at(-1)![0]! : (parts[0] ?? '?').slice(0, 2);
	return letters.toUpperCase();
}

const byDateTime = (a: Appointment, b: Appointment) => `${a.date} ${a.time || '99:99'}`.localeCompare(`${b.date} ${b.time || '99:99'}`);

export function buildOverview({ appointments, patients, posts, now }: Input): OverviewData {
	const today = isoDay(now);
	const tomorrow = isoDay(new Date(now.getTime() + DAY));
	const weekEnd = isoDay(new Date(now.getTime() + 7 * DAY));
	const active = appointments.filter((a) => a.status !== 'cancelled');

	const todays = active.filter((a) => a.date === today).sort(byDateTime);
	const list: OverviewRow[] = active
		.filter((a) => a.date >= today && a.date <= weekEnd)
		.sort(byDateTime)
		.map((a, index) => ({
			id: a.id,
			name: a.patient,
			initials: initialsOf(a.patient),
			visit: a.service,
			time: formatTime(a.time),
			tone: TONES[index % TONES.length]!,
			day: a.date === today ? 'today' : a.date === tomorrow ? 'tomorrow' : 'later',
		}));

	const next = todays[0];
	const record = next ? patients.find((p) => p.name.trim().toLowerCase() === next.patient.trim().toLowerCase()) : undefined;
	const consultation: OverviewData['consultation'] = next
		? {
				id: next.id,
				name: next.patient,
				initials: initialsOf(next.patient),
				service: next.service,
				status: next.status,
				time: formatTime(next.time),
				contact: [next.phone, next.email].filter(Boolean).join(' | '),
				note: next.note || record?.notes || '',
				age: record?.age ?? null,
				condition: record?.condition ?? '',
				lastVisit: record?.lastVisit ? formatDate(record.lastVisit) : '',
			}
		: null;

	const future = active.filter((a) => a.date > today).sort(byDateTime)[0];
	const upcoming: OverviewData['upcoming'] = future
		? {
				title: future.patient,
				service: future.service,
				when: `${formatDate(future.date)} | ${formatTime(future.time)}`,
			}
		: null;

	const monthPrefix = today.slice(0, 8);
	const markedDays = [
		...new Set(appointments.filter((a) => a.date.startsWith(monthPrefix)).map((a) => Number(a.date.slice(8, 10)))),
	].sort((a, b) => a - b);

	const newest = posts[0];
	return {
		visitsToday: todays.length,
		pendingTotal: appointments.filter((a) => a.status === 'pending').length,
		confirmedToday: todays.filter((a) => a.status === 'confirmed').length,
		list,
		consultation,
		upcoming,
		markedDays,
		dailyRead: newest ? { title: newest.title, href: newest.href, image: newest.image } : null,
	};
}
