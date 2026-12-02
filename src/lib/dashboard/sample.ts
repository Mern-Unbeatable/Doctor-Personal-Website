/**
 * Demo records for a brand-new dashboard (appointments and patients). They are shown until the doctor
 * adds real ones, and can be deleted like any other record. Dates are offsets from "today" so the demo
 * never looks stale; see src/lib/store/private-seeds.ts for how they become real dates.
 */

type SampleStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';

interface SampleAppointment {
	id: string;
	patient: string;
	initials: string;
	service: string;
	/** Days from today (negative = past). */
	dayOffset: number;
	time: string;
	status: SampleStatus;
	phone: string;
	note: string;
}

export const SAMPLE_APPOINTMENTS: readonly SampleAppointment[] = [
	{ id: 'a1', patient: 'Stacy Mitchell', initials: 'SM', service: 'General Medicine Consultation', dayOffset: 0, time: '9:15 AM', status: 'confirmed', phone: '+1 415 555 0142', note: 'Weekly follow-up' },
	{ id: 'a2', patient: 'Amy Dunham', initials: 'AD', service: 'Preventive Health Checkups', dayOffset: 0, time: '9:30 AM', status: 'confirmed', phone: '+1 415 555 0177', note: 'Annual check-up' },
	{ id: 'a3', patient: 'Robert Hayes', initials: 'RH', service: 'Chronic Disease Management', dayOffset: 0, time: '10:45 AM', status: 'pending', phone: '+1 628 555 0119', note: 'Blood pressure review' },
	{ id: 'a4', patient: 'Laura Bennett', initials: 'LB', service: 'Chronic Disease Management', dayOffset: 1, time: '9:00 AM', status: 'pending', phone: '+1 510 555 0166', note: 'New patient' },
	{ id: 'a5', patient: 'Daniel Ortiz', initials: 'DO', service: 'Diabetes Screening & Management', dayOffset: 2, time: '11:30 AM', status: 'pending', phone: '+1 408 555 0108', note: 'Thyroid blood test results' },
	{ id: 'a6', patient: 'Susan Myers', initials: 'SM', service: 'General Medicine Consultation', dayOffset: -2, time: '10:15 AM', status: 'completed', phone: '+1 415 555 0190', note: 'Cough, two weeks' },
	{ id: 'a7', patient: 'Demi Joan', initials: 'DJ', service: 'General Medicine Consultation', dayOffset: -4, time: '9:50 AM', status: 'completed', phone: '+1 650 555 0133', note: 'Report review' },
	{ id: 'a8', patient: 'Kevin Walsh', initials: 'KW', service: 'Preventive Health Checkups', dayOffset: -1, time: '2:00 PM', status: 'cancelled', phone: '+1 925 555 0154', note: 'Asked to reschedule' },
];

interface SamplePatient {
	id: string;
	name: string;
	initials: string;
	age: number;
	gender: 'Male' | 'Female';
	phone: string;
	condition: string;
	visitType: 'offline' | 'online';
	visits: number;
	lastVisitDaysAgo: number;
}

export const SAMPLE_PATIENTS: readonly SamplePatient[] = [
	{ id: 'p1', name: 'Stacy Mitchell', initials: 'SM', age: 34, gender: 'Female', phone: '+880 1680 092067', condition: 'Type 2 diabetes', visitType: 'offline', visits: 12, lastVisitDaysAgo: 7 },
	{ id: 'p2', name: 'Amy Dunham', initials: 'AD', age: 41, gender: 'Female', phone: '+1 415 555 0177', condition: 'Preventive care', visitType: 'offline', visits: 4, lastVisitDaysAgo: 30 },
	{ id: 'p3', name: 'Robert Hayes', initials: 'RH', age: 58, gender: 'Male', phone: '+1 628 555 0119', condition: 'Hypertension', visitType: 'offline', visits: 19, lastVisitDaysAgo: 14 },
	{ id: 'p4', name: 'Susan Myers', initials: 'SM', age: 47, gender: 'Female', phone: '+1 415 555 0190', condition: 'Asthma', visitType: 'online', visits: 8, lastVisitDaysAgo: 2 },
	{ id: 'p5', name: 'Demi Joan', initials: 'DJ', age: 29, gender: 'Female', phone: '+1 650 555 0133', condition: 'Thyroid screening', visitType: 'online', visits: 3, lastVisitDaysAgo: 4 },
	{ id: 'p6', name: 'Denzel White', initials: 'DW', age: 26, gender: 'Male', phone: '+1 510 555 0121', condition: 'Seasonal flu', visitType: 'offline', visits: 2, lastVisitDaysAgo: 1 },
	{ id: 'p7', name: 'Daniel Ortiz', initials: 'DO', age: 52, gender: 'Male', phone: '+1 408 555 0108', condition: 'High cholesterol', visitType: 'online', visits: 15, lastVisitDaysAgo: 21 },
];
