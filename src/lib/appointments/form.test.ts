import { describe, expect, test } from 'vitest';
import type { AppointmentRecord } from '../api/backend';
import { KEEP_SERVICE_ID, bodyFromForm, changesFromForm, emptyAppointmentForm, formFromAppointment, validateAppointmentForm } from './form';

const legacyRecord = (): AppointmentRecord => ({
	id: 'a732dee0-9694-4f80-ab2d-8387d23a7257',
	doctorId: 'doc-1',
	patientId: 'p1',
	patientName: 'Talha Mitchell',
	phone: '+8801712345678',
	email: 'patient@example.com',
	serviceId: null as unknown as string,
	homeServiceId: '',
	serviceLabel: 'Diabetes Screening & Management11',
	chamberId: null as unknown as string,
	chamberName: null as unknown as { en: string; bn: string },
	appointmentDate: '2026-12-16',
	appointmentDateText: 'Dec 16, 2026',
	appointmentTime: '16:00',
	appointmentTimeText: '4:00 PM',
	serial: 1,
	status: 'CONFIRMED',
	feeText: '',
	notes: '',
	source: 'ONLINE',
	createdAt: '2026-12-01T00:00:00Z',
	updatedAt: '2026-12-01T00:00:00Z',
});

describe('appointment form helpers', () => {
	test('preserves a legacy appointment whose serviceId is null without failing validation or sending an empty serviceId', () => {
		const record = legacyRecord();
		const form = formFromAppointment(record);

		expect(form.serviceId).toBe(KEEP_SERVICE_ID);
		expect(form.chamberId).toBe('online');
		expect(validateAppointmentForm(form)).toEqual({});

		const edited = { ...form, status: 'completed' as const };
		expect(changesFromForm(record, edited)).toEqual({ status: 'COMPLETED' });
	});

	test('sends the new serviceId when the doctor replaces a legacy service', () => {
		const record = legacyRecord();
		const form = { ...formFromAppointment(record), serviceId: 'svc-123' };

		expect(validateAppointmentForm(form)).toEqual({});
		expect(changesFromForm(record, form)).toEqual({ serviceId: 'svc-123' });
	});

	test('requires a service on a new appointment and validates optional email format', () => {
		const form = {
			...emptyAppointmentForm(),
			patient: 'Rahim Uddin',
			email: 'not-an-email',
			date: '2026-12-28',
			chamberId: 'online',
			time: '10:00',
		};

		const errors = validateAppointmentForm(form);
		expect(errors.service).toBe('Please choose a service.');
		expect(errors.email).toBe('Please enter a valid email address.');

		const valid = { ...form, email: 'rahim@example.com', serviceId: 'svc-1' };
		expect(validateAppointmentForm(valid)).toEqual({});
		expect(bodyFromForm(valid)).toMatchObject({
			patientName: 'Rahim Uddin',
			email: 'rahim@example.com',
			serviceId: 'svc-1',
			appointmentTime: '10:00 AM',
			status: 'PENDING',
		});
		expect(bodyFromForm(valid).chamberId).toBeUndefined();
	});
});
