import type { AppointmentBody, AppointmentChanges, AppointmentRecord } from '../api/backend';
import { apiStatus, clockToApiTime, formStatus, type AppointmentStatus } from './convert';

/** Keeps an older appointment's saved service label when its serviceId is null on the backend. */
export const KEEP_SERVICE_ID = '__keep__';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** The appointment form. The same boxes the dashboard already had. */
export interface AppointmentForm {
	patient: string;
	phone: string;
	email: string;
	serviceId: string;
	date: string;
	chamberId: string;
	time: string;
	status: AppointmentStatus;
	note: string;
}

export type AppointmentFormErrors = Partial<Record<'patient' | 'email' | 'service' | 'date' | 'chamber' | 'time' | 'status', string>>;

export const emptyAppointmentForm = (): AppointmentForm => ({
	patient: '',
	phone: '',
	email: '',
	serviceId: '',
	date: '',
	chamberId: '',
	time: '',
	status: 'pending',
	note: '',
});

export function formFromAppointment(record: AppointmentRecord): AppointmentForm {
	return {
		patient: record.patientName ?? '',
		phone: record.phone ?? '',
		email: record.email ?? '',
		serviceId: record.serviceId || (record.serviceLabel ? KEEP_SERVICE_ID : ''),
		date: record.appointmentDate ?? '',
		chamberId: record.chamberId || 'online',
		time: record.appointmentTime ?? '',
		status: formStatus(record.status),
		note: record.notes ?? '',
	};
}

export function validateAppointmentForm(form: AppointmentForm): AppointmentFormErrors {
	const errors: AppointmentFormErrors = {};
	if (!form.patient.trim()) errors.patient = 'Please enter the patient name.';
	if (form.email.trim() && !EMAIL.test(form.email.trim())) errors.email = 'Please enter a valid email address.';
	if (!form.serviceId) errors.service = 'Please choose a service.';
	if (!/^\d{4}-\d{2}-\d{2}$/.test(form.date)) errors.date = 'Please choose a date.';
	if (!form.status) errors.status = 'Please choose a status.';
	if (!form.chamberId) errors.chamber = 'Please choose a chamber or online video.';
	else if (!form.time) errors.time = 'Choose an appointment time.';
	return errors;
}

export function bodyFromForm(form: AppointmentForm): AppointmentBody {
	const body: AppointmentBody = {
		patientName: form.patient.trim(),
		phone: form.phone.trim(),
		email: form.email.trim(),
		serviceId: form.serviceId === KEEP_SERVICE_ID ? '' : form.serviceId,
		appointmentDate: form.date,
		appointmentTime: clockToApiTime(form.time),
		notes: form.note.trim(),
		status: apiStatus(form.status),
	};
	if (form.chamberId && form.chamberId !== 'online') body.chamberId = form.chamberId;
	return body;
}

/** Only the text that differs. The clock is compared as 24 hours, and sent as "4:00 PM". */
export function changesFromForm(record: AppointmentRecord, form: AppointmentForm): AppointmentChanges {
	const next = bodyFromForm(form);
	const changes: AppointmentChanges = {};
	if (next.patientName !== (record.patientName ?? '')) changes.patientName = next.patientName;
	if (next.phone !== (record.phone ?? '')) changes.phone = next.phone;
	if ((next.email ?? '') !== (record.email ?? '')) changes.email = next.email;
	if (form.serviceId !== KEEP_SERVICE_ID && next.serviceId !== (record.serviceId ?? '')) changes.serviceId = next.serviceId;
	if ((next.chamberId ?? '') !== (record.chamberId ?? '')) changes.chamberId = next.chamberId;
	if (next.appointmentDate !== record.appointmentDate) changes.appointmentDate = next.appointmentDate;
	if (form.time !== (record.appointmentTime ?? '')) changes.appointmentTime = next.appointmentTime;
	if ((next.notes ?? '') !== (record.notes ?? '')) changes.notes = next.notes;
	if (next.status !== (record.status ?? '').toUpperCase()) changes.status = next.status;
	return changes;
}

export function appointmentProblemText(status: number): string {
	if (status === 400) return 'That time cannot be booked. Choose one of the free times for this chamber.';
	if (status === 401) return 'Your sign-in has ended. Please sign in again.';
	if (status === 403) return 'You do not have permission to change appointments.';
	if (status === 404) return 'That appointment no longer exists.';
	if (status === 409) return 'That time is no longer free.';
	if (status === 0) return 'The appointments service could not be reached.';
	return 'Something went wrong. Please try again.';
}
