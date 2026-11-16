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
