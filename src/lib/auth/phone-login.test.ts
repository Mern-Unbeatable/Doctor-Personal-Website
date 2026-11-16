import { describe, expect, test } from 'vitest';
import { resolvePhoneLogin } from './phone-login';
import type { Compounder } from '../staff/store';

const COMPOUNDER: Compounder = { id: 'c1', name: 'Compounder', phone: '+8801771771916', email: 'compounder@gmail.com', active: true, permissions: { blog: ['view'] }, createdAt: 0 };
const SETTINGS = { doctorPhone: '+8801680092066', compounders: [COMPOUNDER, { ...COMPOUNDER, id: 'c2', phone: '+8801811000002', active: false }] };
const CODE = '123456';
const DOCTOR_EMAIL = 'admin@gmail.com';

describe('phone sign-in that gives a real session', () => {
	test('the doctor number signs in as the doctor', () => {
		expect(resolvePhoneLogin(SETTINGS, '+8801680092066', CODE, DOCTOR_EMAIL)).toMatchObject({ ok: true, role: 'admin', email: DOCTOR_EMAIL });
	});
	test('a compounder number signs in as that compounder', () => {
		expect(resolvePhoneLogin(SETTINGS, '+8801771771916', CODE, DOCTOR_EMAIL)).toMatchObject({ ok: true, role: 'compounder', email: 'compounder@gmail.com', phone: '+8801771771916' });
	});
	test('a wrong code is refused before anything else', () => {
		expect(resolvePhoneLogin(SETTINGS, '+8801680092066', '000000', DOCTOR_EMAIL)).toEqual({ ok: false, reason: 'code' });
	});
	test('a number nobody owns is refused when a patient number is set', () => {
		expect(resolvePhoneLogin({ ...SETTINGS, patientPhone: '+8801680092067' }, '+8801999999999', CODE, DOCTOR_EMAIL)).toEqual({ ok: false, reason: 'unregistered' });
	});
	test('a compounder who is switched off is refused', () => {
		expect(resolvePhoneLogin(SETTINGS, '+8801811000002', CODE, DOCTOR_EMAIL)).toEqual({ ok: false, reason: 'inactive' });
	});
	test('without a doctor number in the settings nobody becomes the doctor', () => {
		expect(resolvePhoneLogin({ ...SETTINGS, doctorPhone: '', patientPhone: '+8801680092067' }, '+8801680092066', CODE, DOCTOR_EMAIL)).toEqual({ ok: false, reason: 'unregistered' });
	});
});

describe('the patient sign-in', () => {
	const WITH_PATIENT = { ...SETTINGS, patientPhone: '+8801680092067' };
	test('the patient number is let in as a patient', () => {
		expect(resolvePhoneLogin(WITH_PATIENT, '+8801680092067', CODE, DOCTOR_EMAIL)).toMatchObject({ ok: true, role: 'patient' });
	});
	test('any other number is refused, and the doctor and compounder numbers keep their own roles', () => {
		expect(resolvePhoneLogin(WITH_PATIENT, '+8801999999999', CODE, DOCTOR_EMAIL)).toEqual({ ok: false, reason: 'unregistered' });
		expect(resolvePhoneLogin(WITH_PATIENT, '+8801680092066', CODE, DOCTOR_EMAIL)).toMatchObject({ role: 'admin' });
		expect(resolvePhoneLogin(WITH_PATIENT, '+8801771771916', CODE, DOCTOR_EMAIL)).toMatchObject({ role: 'compounder' });
	});
	test('without a patient number in the settings nobody signs in as a patient (never every number)', () => {
		expect(resolvePhoneLogin(SETTINGS, '+8801999999999', CODE, DOCTOR_EMAIL)).toEqual({ ok: false, reason: 'unregistered' });
		expect(resolvePhoneLogin({ ...SETTINGS, patientPhone: '' }, '+8801771771915', CODE, DOCTOR_EMAIL)).toEqual({ ok: false, reason: 'unregistered' });
	});
	test('a wrong code is still refused', () => {
		expect(resolvePhoneLogin(WITH_PATIENT, '+8801680092067', '111111', DOCTOR_EMAIL)).toEqual({ ok: false, reason: 'code' });
	});
});
