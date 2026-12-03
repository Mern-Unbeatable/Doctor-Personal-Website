import { readCompounders } from '../staff/server-store';
import { FIXED_NUMBERS, orFixed } from './fixed-numbers';
import type { PhoneLoginSettings } from './phone-login';
import { readPatientAccounts } from './patient-accounts-store';

/** Who can log in with a phone number, read fresh: the server settings, the compounders and the patients who signed up. */
export async function loadLoginSettings(): Promise<PhoneLoginSettings> {
	return {
		doctorPhone: orFixed(process.env.DOCTOR_PHONE ?? import.meta.env.DOCTOR_PHONE, FIXED_NUMBERS.doctor),
		patientPhone: orFixed(process.env.PATIENT_PHONE ?? import.meta.env.PATIENT_PHONE, FIXED_NUMBERS.patient),
		compounderPhone: orFixed(process.env.COMPOUNDER_PHONE ?? import.meta.env.COMPOUNDER_PHONE, FIXED_NUMBERS.compounder),
		compounders: await readCompounders(),
		patients: await readPatientAccounts(),
	};
}
