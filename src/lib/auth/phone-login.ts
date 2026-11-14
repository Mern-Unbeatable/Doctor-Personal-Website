import { MOCK_OTP } from '../auth-ui/otp';
import { resolveStaff } from '../staff/access';
import type { Compounder } from '../staff/store';
import type { Role } from './session';

/**
 * Who a phone number is, for the sign-in that gives a real session. The doctor's number comes from the server
 * settings (DOCTOR_PHONE); a compounder is any active compounder in the doctor's list. The code is the demonstration
 * code until real codes are sent by SMS, so the doctor's number alone is not a lock: keep it private.
 */

export type LoginAudience = 'dashboard' | 'patient';

export interface PhoneLoginSettings {
	/** The patient number. Empty: any number may sign in as a patient (demonstration). */
	patientPhone?: string;
	/** The doctor's phone number with the country code, for example +8801680092066. Empty: the doctor cannot use a phone. */
	doctorPhone?: string;
	compounders: readonly Compounder[];
}

export type PhoneLoginResult =
	| { ok: true; role: 'patient'; email: string; phone: string }
	| { ok: true; role: 'admin'; email: string; phone: string }
	| { ok: true; role: Extract<Role, 'compounder'>; email: string; phone: string }
	| { ok: false; reason: 'code' | 'unregistered' | 'inactive' };

const digitsOf = (phone: string): string => phone.replace(/\D/g, '');

export function resolvePhoneLogin(settings: PhoneLoginSettings, phone: string, code: string, doctorEmail: string, audience: LoginAudience = 'dashboard'): PhoneLoginResult {
	if (code !== MOCK_OTP) return { ok: false, reason: 'code' };
	if (audience === 'patient') {
		const patient = digitsOf(settings.patientPhone ?? '');
		return patient === '' || patient === digitsOf(phone) ? { ok: true, role: 'patient', email: '', phone } : { ok: false, reason: 'unregistered' };
	}
	const doctor = digitsOf(settings.doctorPhone ?? '');
	if (doctor !== '' && doctor === digitsOf(phone)) return { ok: true, role: 'admin', email: doctorEmail, phone };
	const staff = resolveStaff(settings.compounders, phone);
	if (staff.state === 'unknown') return { ok: false, reason: 'unregistered' };
	if (staff.state === 'inactive') return { ok: false, reason: 'inactive' };
	return { ok: true, role: 'compounder', email: staff.compounder.email || staff.compounder.phone, phone: staff.compounder.phone };
}
