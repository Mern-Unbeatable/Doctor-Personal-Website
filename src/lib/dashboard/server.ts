import { PATHS, withQuery } from '../api/paths';
import { backendEnabled, callBackend } from '../auth/backend-server';
import { doctorToken } from '../patients/server';
import type { Appointment } from '../store/collections';
import type { OverviewData, OverviewRow } from './overview';

const TONES = ['mint', 'steel', 'sand'] as const;
const STATUSES = new Set<Appointment['status']>(['pending', 'confirmed', 'completed', 'cancelled']);

function asString(value: unknown): string {
	return typeof value === 'string' ? value : '';
}

function asNumber(value: unknown): number {
	return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function asStatus(value: unknown): Appointment['status'] {
	const lower = asString(value).toLowerCase() as Appointment['status'];
	return STATUSES.has(lower) ? lower : 'pending';
}

function nextDay(iso: string): string {
	const date = new Date(`${iso}T00:00:00Z`);
	date.setUTCDate(date.getUTCDate() + 1);
	return date.toISOString().slice(0, 10);
}

/** A row without a date belongs to the day that was asked for. */
function mapPatientRow(item: unknown, index: number, today: string): OverviewRow | null {
	if (!item || typeof item !== 'object') return null;
	const row = item as Record<string, unknown>;
	const id = asString(row.appointmentId) || asString(row.id);
	const name = asString(row.patientName) || asString(row.name);
	if (!id && !name) return null;
	const date = asString(row.date);
	return {
		id,
		name,
		initials: asString(row.initials) || name.slice(0, 2).toUpperCase() || '?',
		visit: asString(row.service),
		time: asString(row.timeText) || asString(row.time),
		tone: TONES[index % TONES.length]!,
		day: !date || !today || date === today ? 'today' : date === nextDay(today) ? 'tomorrow' : 'later',
	};
}

function mapPatientList(value: unknown, today: string): OverviewRow[] {
	const raw = Array.isArray(value) ? value : [];
	return raw.map((item, index) => mapPatientRow(item, index, today)).filter((row): row is OverviewRow => row !== null);
}

function mapConsultation(value: unknown): OverviewData['consultation'] {
	if (!value || typeof value !== 'object') return null;
	const c = value as Record<string, unknown>;
	const id = asString(c.appointmentId) || asString(c.id);
	const name = asString(c.patientName) || asString(c.name);
	if (!id && !name) return null;
	const rawTime = asString(c.nextVisitText) || asString(c.timeText) || asString(c.time);
	return {
		id,
		name,
		initials: asString(c.initials) || name.slice(0, 2).toUpperCase() || '?',
		service: asString(c.service),
		status: asStatus(c.status),
		time: rawTime.replace(/^Next visit\s+/i, ''),
		contact: asString(c.phoneText) || asString(c.phone),
		note: asString(c.notes) || asString(c.note),
		age: typeof c.age === 'number' && Number.isFinite(c.age) ? c.age : null,
		condition: asString(c.condition),
		lastVisit: asString(c.lastVisitText) || asString(c.lastVisit),
	};
}

function mapUpcoming(value: unknown): OverviewData['upcoming'] {
	if (!value || typeof value !== 'object') return null;
	const u = value as Record<string, unknown>;
	const title = asString(u.title) || asString(u.patientName) || asString(u.name);
	if (!title) return null;
	const when =
		asString(u.whenText) ||
		asString(u.when) ||
		[asString(u.dateText) || asString(u.date), asString(u.timeText) || asString(u.time)].filter(Boolean).join(' | ');
	return {
		title,
		service: asString(u.service),
		when,
	};
}

function mapMarkedDays(calendar: unknown): number[] {
	if (!calendar || typeof calendar !== 'object') return [];
	const cal = calendar as Record<string, unknown>;
	if (!Array.isArray(cal.dates)) return [];
	const days = new Set<number>();
	for (const entry of cal.dates) {
		if (typeof entry !== 'string') continue;
		const day = Number(entry.slice(8, 10));
		if (Number.isInteger(day) && day >= 1 && day <= 31) days.add(day);
	}
	return [...days].sort((a, b) => a - b);
}

function mapLatestPost(value: unknown): OverviewData['dailyRead'] {
	if (!value || typeof value !== 'object') return null;
	const post = value as Record<string, unknown>;
	const title = asString(post.title);
	const slug = asString(post.slug);
	const src = asString(post.imageUrl);
	if (!title || !slug || !src) return null;
	return {
		title,
		href: `/blog/${encodeURIComponent(slug)}`,
		image: { src, alt: title, width: 1200, height: 675 },
	};
}

/** Maps the live GET /api/dashboard response to the fields the overview page renders. */
export function fromBackendOverview(data: Record<string, unknown>, weekList?: unknown): OverviewData {
	// A day picked on the calendar is shown as that day's list, under the "Today" filter.
	const asked = asString(data.date) || asString(data.today);
	return {
		visitsToday: asNumber(data.visitsToday),
		pendingTotal: asNumber(data.pendingRequests),
		confirmedToday: asNumber(data.confirmedToday),
		list: mapPatientList(weekList ?? data.patientList, weekList ? asString(data.today) : asked),
		consultation: mapConsultation(data.consultation),
		upcoming: mapUpcoming(data.upcoming),
		markedDays: mapMarkedDays(data.calendar),
		dailyRead: mapLatestPost(data.latestPost),
	};
}

/**
 * Loads the dashboard overview from the live backend, or null when unavailable. Without a picked day the patient list
 * comes from ?range=week (today to six days ahead), so the Today, Tomorrow and This week filters all have their rows.
 */
export async function loadDoctorOverview(cookie: string | null, date?: string): Promise<OverviewData | null> {
	if (!backendEnabled()) return null;
	const token = doctorToken(cookie);
	if (!token) return null;
	if (date) {
		const answer = await callBackend(withQuery(PATHS.backend.dashboard, { date }), { token });
		if (answer.status !== 200 || typeof answer.data.visitsToday !== 'number') return null;
		return fromBackendOverview(answer.data);
	}
	const [today, week] = await Promise.all([
		callBackend(withQuery(PATHS.backend.dashboard, { range: 'today' }), { token }),
		callBackend(withQuery(PATHS.backend.dashboard, { range: 'week' }), { token }),
	]);
	if (today.status !== 200 || typeof today.data.visitsToday !== 'number') return null;
	const weekList = week.status === 200 && Array.isArray(week.data.patientList) ? week.data.patientList : undefined;
	return fromBackendOverview(today.data, weekList);
}
