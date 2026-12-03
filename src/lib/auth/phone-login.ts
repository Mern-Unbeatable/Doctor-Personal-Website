import { MOCK_OTP } from '../auth-ui/otp';
import { demoRoleOf, FIXED_NUMBERS } from './fixed-numbers';
import { resolveStaff } from '../staff/access';
import type { Compounder } from '../staff/store';
import { findAccount, type PatientAccount } from './patient-accounts';

/**
 * Who a phone number is. One login page serves everyone, so the number decides: the doctor's number (DOCTOR_PHONE)
 * opens the doctor dashboard, an active compounder's number opens the compounder dashboard, and the patient number
 * (PATIENT_PHONE) opens the patient dashboard. The code is the demonstration code until real codes are sent by SMS,
 * so a number alone is not a lock: keep the doctor's number private.
 */

export interface PhoneLoginSettings {
	/** The doctor's phone number with the country code, for example +8801680092066. Empty: the doctor cannot use a phone. */
	doctorPhone?: string;
	/** The patient number. Empty: nobody signs in as a patient. */
	patientPhone?: string;
	/** The first compounder's number, which the compounder demonstration number signs in as. */
	compounderPhone?: string;
	compounders: readonly Compounder[];
	/** The patients who signed up on the website. */
	patients?: readonly PatientAccount[];
}

export type LoginRole = 'admin' | 'compounder' | 'patient';

export type PhoneLoginResult = { ok: true; role: LoginRole; email: string; phone: string } | { ok: false; reason: 'code' | 'unregistered' | 'inactive' };

const digitsOf = (phone: string): string => phone.replace(/\D/g, '');

/**
 * The first fixed numbers (FIXED_NUMBERS) keep working next to the demonstration numbers, even when the server settings
 * give the doctor, compounder or patient another number.
 */
function fixedRoleOf(phone: string): 'doctor' | 'compounder' | 'patient' | null {
	const digits = digitsOf(phone);
	if (digits === digitsOf(FIXED_NUMBERS.doctor)) return 'doctor';
	if (digits === digitsOf(FIXED_NUMBERS.compounder)) return 'compounder';
	if (digits === digitsOf(FIXED_NUMBERS.patient)) return 'patient';
	return null;
}

/** A demonstration number stands for the real account it belongs to (see DEMO_NUMBERS); any other number stays as it is. */
function realNumberOf(settings: PhoneLoginSettings, phone: string): string {
	const role = demoRoleOf(phone) ?? fixedRoleOf(phone);
	if (role === 'doctor') return settings.doctorPhone || phone;
	if (role === 'compounder') {
		// The compounder of the settings when the doctor's list has that number, otherwise the first compounder the site
		// started with (or the first in the list), so the demonstration number works whatever number the list was saved with.
		const set = digitsOf(settings.compounderPhone ?? '');
		const chosen =
			settings.compounders.find((item) => set !== '' && digitsOf(item.phone) === set) ??
			settings.compounders.find((item) => item.id === 'cmp-main') ??
			settings.compounders[0];
		return chosen?.phone || settings.compounderPhone || phone;
	}
	if (role === 'patient') return settings.patientPhone || phone;
	return phone;
}

export function resolvePhoneLogin(settings: PhoneLoginSettings, typed: string, code: string, doctorEmail: string): PhoneLoginResult {
	if (code !== MOCK_OTP) return { ok: false, reason: 'code' };
	const phone = realNumberOf(settings, typed);
	const doctor = digitsOf(settings.doctorPhone ?? '');
	if (doctor !== '' && doctor === digitsOf(phone)) return { ok: true, role: 'admin', email: doctorEmail, phone };

	const staff = resolveStaff(settings.compounders, phone);
	if (staff.state === 'inactive') return { ok: false, reason: 'inactive' };
	if (staff.state === 'ok') return { ok: true, role: 'compounder', email: staff.compounder.email || staff.compounder.phone, phone: staff.compounder.phone };

	const patient = digitsOf(settings.patientPhone ?? '');
	// The patient dashboard is connected for one patient (PORTAL_PATIENT_PHONE, the fixed number), so whichever number the
	// patient signs in with, the dashboards meet on that number: what the doctor sends reaches this patient.
	if (patient !== '' && patient === digitsOf(phone)) return { ok: true, role: 'patient', email: '', phone: FIXED_NUMBERS.patient };
	// A patient who signed up on the website: their own number opens their own dashboard.
	const account = findAccount(settings.patients ?? [], phone);
	if (account) return { ok: true, role: 'patient', email: '', phone: account.phone };
	return { ok: false, reason: 'unregistered' };
}

/**
 * Does this number already belong to someone (the doctor, a compounder, the demonstration patient or a patient who signed
 * up)? Used by the sign-up page: a known number is sent to the login instead of being signed up again.
 */
export function isKnownNumber(settings: PhoneLoginSettings, typed: string): boolean {
	const phone = realNumberOf(settings, typed);
	const digits = digitsOf(phone);
	if (digits === '') return false;
	if (digits === digitsOf(settings.doctorPhone ?? '') || digits === digitsOf(settings.patientPhone ?? '')) return true;
	if (resolveStaff(settings.compounders, phone).state !== 'unknown') return true;
	return findAccount(settings.patients ?? [], phone) !== undefined;
}
