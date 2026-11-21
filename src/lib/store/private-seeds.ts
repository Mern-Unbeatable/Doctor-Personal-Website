import { CLINIC_TIME_ZONE } from '../dashboard/content';
import { SAMPLE_APPOINTMENTS, SAMPLE_PATIENTS } from '../dashboard/sample';
import type { Appointment, Patient } from './collections';

/** Demo records shown until the doctor adds real ones. Dates are relative to "today". */

/** YYYY-MM-DD for a date in the clinic time zone. */
export function isoDay(date: Date): string {
	return new Intl.DateTimeFormat('en-CA', { timeZone: CLINIC_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
}

const DAY = 86_400_000;

/** "9:15 AM" -> "09:15". */
function to24h(time: string): string {
	const match = /^(\d{1,2}):(\d{2}) (AM|PM)$/.exec(time);
	if (!match) return '';
	let hour = Number(match[1]) % 12;
	if (match[3] === 'PM') hour += 12;
	return `${String(hour).padStart(2, '0')}:${match[2]}`;
}

export function seedAppointments(now: Date): Appointment[] {
	return SAMPLE_APPOINTMENTS.map((sample) => ({
		id: sample.id,
		patient: sample.patient,
		service: sample.service,
		date: isoDay(new Date(now.getTime() + sample.dayOffset * DAY)),
		time: to24h(sample.time),
		status: sample.status,
		phone: sample.phone,
		email: '',
		note: sample.note,
		source: 'dashboard',
		createdAt: now.toISOString(),
	}));
}

export function seedPatients(now: Date): Patient[] {
	return SAMPLE_PATIENTS.map((sample) => ({
		id: sample.id,
		name: sample.name,
		age: sample.age,
		gender: sample.gender,
		phone: sample.phone,
		email: '',
		condition: sample.condition,
		visitType: sample.visitType,
		notes: '',
		visits: sample.visits,
		lastVisit: isoDay(new Date(now.getTime() - sample.lastVisitDaysAgo * DAY)),
	}));
}
