import { CLINIC_TIME_ZONE } from './content';

/**
 * SAMPLE data for the dashboard pages that need a database (appointments, patients, messages).
 * Dates are stored as offsets from "today" so the samples never look stale.
 * Replace these exports with database queries when the backend exists.
 */

export function addDays(date: Date, days: number): Date {
	return new Date(date.getTime() + days * 86_400_000);
}

export function formatDay(date: Date): string {
	return new Intl.DateTimeFormat('en-US', {
		weekday: 'short',
		month: 'short',
		day: 'numeric',
		timeZone: CLINIC_TIME_ZONE,
	}).format(date);
}

export function countBy<T>(items: readonly T[], key: (item: T) => string): Record<string, number> {
	const counts: Record<string, number> = {};
	for (const item of items) counts[key(item)] = (counts[key(item)] ?? 0) + 1;
	return counts;
}

export function averageRating(ratings: readonly string[]): string {
	if (ratings.length === 0) return '-';
	const total = ratings.reduce((sum, rating) => sum + Number.parseFloat(rating), 0);
	return (total / ratings.length).toFixed(1);
}

export type AppointmentStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';

export const APPOINTMENT_STATUSES: readonly { value: AppointmentStatus; label: string }[] = [
	{ value: 'pending', label: 'Pending' },
	{ value: 'confirmed', label: 'Confirmed' },
	{ value: 'completed', label: 'Completed' },
	{ value: 'cancelled', label: 'Cancelled' },
];

export interface SampleAppointment {
	id: string;
	patient: string;
	initials: string;
	service: string;
	/** Days from today (negative = past). */
	dayOffset: number;
	time: string;
	status: AppointmentStatus;
	phone: string;
	note: string;
}

export const SAMPLE_APPOINTMENTS: readonly SampleAppointment[] = [
	{ id: 'a1', patient: 'Stacy Mitchell', initials: 'SM', service: 'General Medicine Consultation', dayOffset: 0, time: '9:15 AM', status: 'confirmed', phone: '+1 415 555 0142', note: 'Weekly follow-up' },
	{ id: 'a2', patient: 'Amy Dunham', initials: 'AD', service: 'Preventive Health Checkups', dayOffset: 0, time: '9:30 AM', status: 'confirmed', phone: '+1 415 555 0177', note: 'Annual check-up' },
	{ id: 'a3', patient: 'Robert Hayes', initials: 'RH', service: 'Hypertension Care Plans', dayOffset: 0, time: '10:45 AM', status: 'pending', phone: '+1 628 555 0119', note: 'Blood pressure review' },
	{ id: 'a4', patient: 'Laura Bennett', initials: 'LB', service: 'Chronic Disease Management', dayOffset: 1, time: '9:00 AM', status: 'pending', phone: '+1 510 555 0166', note: 'New patient' },
	{ id: 'a5', patient: 'Daniel Ortiz', initials: 'DO', service: 'Heart & Thyroid Screening', dayOffset: 2, time: '11:30 AM', status: 'pending', phone: '+1 408 555 0108', note: 'Thyroid blood test results' },
	{ id: 'a6', patient: 'Susan Myers', initials: 'SM', service: 'Respiratory Care Support', dayOffset: -2, time: '10:15 AM', status: 'completed', phone: '+1 415 555 0190', note: 'Cough, two weeks' },
	{ id: 'a7', patient: 'Demi Joan', initials: 'DJ', service: 'General Medicine Consultation', dayOffset: -4, time: '9:50 AM', status: 'completed', phone: '+1 650 555 0133', note: 'Report review' },
	{ id: 'a8', patient: 'Kevin Walsh', initials: 'KW', service: 'Preventive Health Checkups', dayOffset: -1, time: '2:00 PM', status: 'cancelled', phone: '+1 925 555 0154', note: 'Asked to reschedule' },
];

export interface SamplePatient {
	id: string;
	name: string;
	initials: string;
	age: number;
	gender: 'Male' | 'Female';
	phone: string;
	condition: string;
	visits: number;
	lastVisitDaysAgo: number;
}

export const SAMPLE_PATIENTS: readonly SamplePatient[] = [
	{ id: 'p1', name: 'Stacy Mitchell', initials: 'SM', age: 34, gender: 'Female', phone: '+1 415 555 0142', condition: 'Type 2 diabetes', visits: 12, lastVisitDaysAgo: 7 },
	{ id: 'p2', name: 'Amy Dunham', initials: 'AD', age: 41, gender: 'Female', phone: '+1 415 555 0177', condition: 'Preventive care', visits: 4, lastVisitDaysAgo: 30 },
	{ id: 'p3', name: 'Robert Hayes', initials: 'RH', age: 58, gender: 'Male', phone: '+1 628 555 0119', condition: 'Hypertension', visits: 19, lastVisitDaysAgo: 14 },
	{ id: 'p4', name: 'Susan Myers', initials: 'SM', age: 47, gender: 'Female', phone: '+1 415 555 0190', condition: 'Asthma', visits: 8, lastVisitDaysAgo: 2 },
	{ id: 'p5', name: 'Demi Joan', initials: 'DJ', age: 29, gender: 'Female', phone: '+1 650 555 0133', condition: 'Thyroid screening', visits: 3, lastVisitDaysAgo: 4 },
	{ id: 'p6', name: 'Denzel White', initials: 'DW', age: 26, gender: 'Male', phone: '+1 510 555 0121', condition: 'Seasonal flu', visits: 2, lastVisitDaysAgo: 1 },
	{ id: 'p7', name: 'Daniel Ortiz', initials: 'DO', age: 52, gender: 'Male', phone: '+1 408 555 0108', condition: 'High cholesterol', visits: 15, lastVisitDaysAgo: 21 },
];

export type MessageSource = 'contact' | 'callback' | 'newsletter';

export const MESSAGE_SOURCES: readonly { value: MessageSource; label: string }[] = [
	{ value: 'contact', label: 'Contact form' },
	{ value: 'callback', label: 'Call-back request' },
	{ value: 'newsletter', label: 'Newsletter' },
];

export interface SampleMessage {
	id: string;
	from: string;
	contact: string;
	source: MessageSource;
	preview: string;
	/** Hours ago. */
	hoursAgo: number;
	unread: boolean;
}

export const SAMPLE_MESSAGES: readonly SampleMessage[] = [
	{ id: 'm1', from: 'Rachel Moore', contact: 'rachel.moore@example.com', source: 'contact', preview: 'Do you accept new patients for hypertension follow-up, and what should I bring to the first visit?', hoursAgo: 2, unread: true },
	{ id: 'm2', from: 'Tom Reilly', contact: '+1 415 555 0183', source: 'callback', preview: 'Please call me after 4 PM about moving my appointment to next week.', hoursAgo: 5, unread: true },
	{ id: 'm3', from: 'Priya Nair', contact: 'priya.nair@example.com', source: 'newsletter', preview: 'Subscribed to health tips and clinic updates.', hoursAgo: 20, unread: false },
	{ id: 'm4', from: 'Carlos Vega', contact: 'carlos.vega@example.com', source: 'contact', preview: 'Thank you for the diabetes plan. Is the thyroid screening included in the basic consultation?', hoursAgo: 30, unread: false },
	{ id: 'm5', from: 'Helen Park', contact: '+1 628 555 0147', source: 'callback', preview: 'Wants to know the clinic hours on Sundays.', hoursAgo: 52, unread: false },
	{ id: 'm6', from: 'Marcus Lee', contact: 'marcus.lee@example.com', source: 'newsletter', preview: 'Subscribed to health tips and clinic updates.', hoursAgo: 71, unread: false },
];
