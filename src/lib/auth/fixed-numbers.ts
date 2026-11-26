/**
 * The three numbers that can sign in, fixed. The server settings (DOCTOR_PHONE, COMPOUNDER_PHONE, PATIENT_PHONE and the
 * compounder email) may change them, but a missing or empty setting never opens the door to every number: the fixed
 * number is used instead, so the live site works the same as the one on this computer.
 */
export const FIXED_NUMBERS = {
	doctor: '+8801680092066',
	compounder: '+8801771771916',
	compounderEmail: 'compounder@gmail.com',
	patient: '+8801680092067',
} as const;

/** The setting when it has something in it, otherwise the fixed value. */
export const orFixed = (setting: string | undefined, fixed: string): string => setting?.trim() || fixed;

/**
 * Easy demonstration numbers, typed without the country code: all 1s for the doctor, all 2s for the compounder and all 3s
 * for the patient, each with the demonstration code 123456. They sign in to the same accounts as the numbers above (the
 * doctor, the first compounder and the portal patient), so every page shows the same data. They work on the live site too.
 */
export const DEMO_NUMBERS = {
	doctor: '+8801111111111',
	compounder: '+8802222222222',
	patient: '+8803333333333',
} as const;

/** The ten digits a demonstration number is typed with, without the country code. */
export const DEMO_NATIONAL_NUMBERS: readonly string[] = Object.values(DEMO_NUMBERS).map((phone) => phone.slice(-10));

const digitsOf = (phone: string): string => phone.replace(/\D/g, '');

/** Which demonstration number this is, if any. */
export function demoRoleOf(phone: string): keyof typeof DEMO_NUMBERS | null {
	const digits = digitsOf(phone);
	for (const role of ['doctor', 'compounder', 'patient'] as const) if (digits === digitsOf(DEMO_NUMBERS[role])) return role;
	return null;
}
