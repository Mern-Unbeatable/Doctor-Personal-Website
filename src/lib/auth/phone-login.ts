import { MOCK_OTP } from '../auth-ui/otp';
import { demoRoleOf } from './fixed-numbers';
import { resolveStaff } from '../staff/access';
import type { Compounder } from '../staff/store';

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
}

export type LoginRole = 'admin' | 'compounder' | 'patient';

export type PhoneLoginResult = { ok: true; role: LoginRole; email: string; phone: string } | { ok: false; reason: 'code' | 'unregistered' | 'inactive' };

const digitsOf = (phone: string): string => phone.replace(/\D/g, '');

/** A demonstration number stands for the real account it belongs to (see DEMO_NUMBERS); any other number stays as it is. */
function realNumberOf(settings: PhoneLoginSettings, phone: string): string {
	const role = demoRoleOf(phone);
	if (role === 'doctor') return settings.doctorPhone || phone;
	if (role === 'compounder') return settings.compounderPhone || phone;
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
	if (patient !== '' && patient === digitsOf(phone)) return { ok: true, role: 'patient', email: '', phone };
	return { ok: false, reason: 'unregistered' };
}
